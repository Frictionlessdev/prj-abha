import type Anthropic from '@anthropic-ai/sdk';
import { assertPricesConfirmed, computeCost } from './cost.js';
import { checkBudget, estimateInputTokens, type SpendReader } from './budget.js';
import { buildMessageParams } from './request-builder.js';
import { checkStopReason } from './stop-reason.js';
import { validateOutput } from './validate.js';
import { toOutputFormatSchema } from '@abha/contracts';
import { computeRequestHash, type FixtureStore, type RecordedComplete } from './record-replay.js';
import type { LedgerWriter } from './ledger.js';
import type { PiiGuard } from './pii-guard.js';
import type { BatchHandle, LlmContentBlock, LlmGateway, LlmGatewayContext, LlmRequest, LlmResult, LlmUsage } from './llm.js';

export interface GatewayDeps {
  clientFactory: () => Anthropic;
  ledger: LedgerWriter;
  spendReader: SpendReader;
  piiGuard: PiiGuard;
  fixtureStore: FixtureStore;
  clock: () => Date;
  providerMode: 'live' | 'record' | 'replay';
  allowOverspend: boolean;
  fallbacksEnabled: boolean;
  inferenceGeo: string;
}

/** The subset of `Message`/`BetaMessage` this gateway actually reads - sidesteps their structurally-incompatible `content` unions (tool-use block variants differ between stable and beta). */
interface MinimalMessageResponse {
  content: Array<{ type: string; text?: string; id?: string; name?: string; input?: unknown }>;
  model: string;
  stop_reason: string | null;
  usage: Anthropic.Messages.Usage;
}

/** Narrows a raw response's content blocks to this package's own `LlmContentBlock` union - text and tool_use only, since those are the only block types this gateway's requests can ever produce back (no server tools are configured). */
function toLlmContentBlocks(content: MinimalMessageResponse['content']): LlmContentBlock[] {
  const blocks: LlmContentBlock[] = [];
  for (const b of content) {
    if (b.type === 'text' && typeof b.text === 'string') {
      blocks.push({ type: 'text', text: b.text });
    } else if (b.type === 'tool_use' && typeof b.id === 'string' && typeof b.name === 'string') {
      blocks.push({ type: 'tool_use', id: b.id, name: b.name, input: b.input });
    }
  }
  return blocks;
}

/**
 * Accepts both the final `Usage` (required `input_tokens`) and a streamed
 * `message_delta`'s `MessageDeltaUsage` (`input_tokens: number | null`) -
 * defensive against the nullable field rather than trusting a cast.
 */
function mapUsage(usage: { input_tokens: number | null; output_tokens: number; cache_read_input_tokens: number | null; cache_creation_input_tokens: number | null }): LlmUsage {
  return {
    inputTokens: usage.input_tokens ?? 0,
    outputTokens: usage.output_tokens,
    cacheReadInputTokens: usage.cache_read_input_tokens ?? 0,
    cacheCreationInputTokens: usage.cache_creation_input_tokens ?? 0,
  };
}

/** `purpose:agentRunId` so ledger.ts's agentRunSpendPaise can sum a run's spend without a FK (provider_call isn't linked to agent_run - different grain, see ops.ts). */
function ledgerPurpose(req: Pick<LlmRequest, 'purpose'>, ctx: LlmGatewayContext): string {
  return ctx.agentRunId ? `${req.purpose}:${ctx.agentRunId}` : req.purpose;
}

/**
 * Hashes the raw request (tier, system, messages, output schema, effort,
 * maxTokens) rather than the built SDK params, so a hash is available
 * before any build/PII/budget step runs - every exit path, including a PII
 * or budget refusal, can use the same hash for its ledger row and (for
 * replay) its fixture lookup. `purpose` and `pseudoId` are excluded on
 * purpose: `purpose` never reaches the wire request at all, and two
 * requests with byte-identical wire content get the same real response
 * from Claude regardless of which internal purpose they're logically for.
 */
function hashRequest(req: LlmRequest): string {
  return computeRequestHash({
    tier: req.tier,
    system: req.system,
    messages: req.messages,
    outputSchema: req.outputSchema ? toOutputFormatSchema(req.outputSchema) : undefined,
    // Both undefined on every pre-T10.1 request, and canonicalize() drops
    // undefined fields - so an old request still hashes byte-identically
    // and every existing recording still replays (T10.1/D1 requirement).
    tools: req.tools,
    toolChoice: req.toolChoice,
    effort: req.effort,
    maxTokens: req.maxTokens,
  });
}

export function createLlmGateway(deps: GatewayDeps): { withContext(ctx: LlmGatewayContext): LlmGateway } {
  return {
    withContext(ctx: LlmGatewayContext): LlmGateway {
      async function writeLedgerRow(
        req: Pick<LlmRequest, 'tier' | 'purpose' | 'pseudoId'>,
        outcome: { ok: boolean; error?: string; usage?: LlmUsage; model?: string; latencyMs?: number; requestHash: string; isBatch?: boolean },
      ): Promise<void> {
        const cost = outcome.usage ? computeCost(req.tier, outcome.usage, { isBatch: Boolean(outcome.isBatch) }) : undefined;
        await deps.ledger.write({
          schoolId: ctx.schoolId,
          provider: 'anthropic',
          model: outcome.model ?? req.tier,
          purpose: ledgerPurpose(req, ctx),
          pseudoId: req.pseudoId,
          requestHash: outcome.requestHash,
          tokensIn: outcome.usage?.inputTokens,
          tokensCached: outcome.usage?.cacheReadInputTokens,
          tokensOut: outcome.usage?.outputTokens,
          latencyMs: outcome.latencyMs,
          costUsd: cost?.costUsd,
          costInr: cost?.costInr,
          ok: outcome.ok,
          error: outcome.error,
        });
      }

      async function runPreflight(
        req: LlmRequest,
        requestHash: string,
      ): Promise<
        | { ok: true; params: Anthropic.Messages.MessageCreateParamsNonStreaming & { fallbacks?: unknown }; betas: string[]; softCapExceeded: boolean }
        | { ok: false; result: LlmResult<never> }
      > {
        const pii = deps.piiGuard.check(req.messages);
        if (!pii.ok) {
          const result: LlmResult<never> = { ok: false, kind: 'pii_blocked', message: pii.reason };
          await writeLedgerRow(req, { ok: false, error: pii.reason, requestHash });
          return { ok: false, result };
        }

        const built = buildMessageParams(req, { fallbacksEnabled: deps.fallbacksEnabled, inferenceGeo: deps.inferenceGeo });
        if (!built.ok) {
          await writeLedgerRow(req, { ok: false, error: built.message, requestHash });
          return { ok: false, result: { ok: false, kind: 'provider_error', message: built.message } };
        }

        try {
          assertPricesConfirmed(req.tier, {
            usesCaching: req.system.length > 0,
            estimatedInputTokens: estimateInputTokens(req),
          });
        } catch (err) {
          const message = (err as Error).message;
          await writeLedgerRow(req, { ok: false, error: message, requestHash });
          return { ok: false, result: { ok: false, kind: 'provider_error', message } };
        }

        const budget = await checkBudget(req, ctx, {
          reader: deps.spendReader,
          providerMode: deps.providerMode,
          allowOverspend: deps.allowOverspend,
          today: deps.clock,
        });
        if (!budget.proceed) {
          const message = budget.result.ok === false ? budget.result.message : 'budget exceeded';
          await writeLedgerRow(req, { ok: false, error: message, requestHash });
          return { ok: false, result: budget.result };
        }

        return { ok: true, params: built.request.params, betas: built.request.betas, softCapExceeded: budget.softCapExceeded };
      }

      async function complete<T = unknown>(req: LlmRequest): Promise<LlmResult<T>> {
        const requestHash = hashRequest(req);
        const preflight = await runPreflight(req, requestHash);
        if (!preflight.ok) return preflight.result as LlmResult<T>;

        let outcome: RecordedComplete;

        if (deps.providerMode === 'replay') {
          const fixture = await deps.fixtureStore.read(requestHash);
          if (!fixture || fixture.kind !== 'complete') {
            const result: LlmResult<T> = {
              ok: false,
              kind: 'replay_miss',
              message: `no recorded fixture for hash ${requestHash} (purpose=${req.purpose})`,
            };
            await writeLedgerRow(req, { ok: false, error: result.message, requestHash });
            return result;
          }
          outcome = fixture;
        } else {
          const t0 = Date.now();
          // Beta and stable responses have structurally-incompatible content-block
          // unions (tool-use variants differ) even though both carry the plain
          // text blocks this gateway actually reads - narrowed to the minimal
          // shape used below rather than fighting the full SDK union.
          let message: MinimalMessageResponse;
          try {
            if (preflight.betas.length > 0) {
              message = await deps.clientFactory().beta.messages.create(
                { ...preflight.params, betas: preflight.betas } as Anthropic.Beta.Messages.MessageCreateParamsNonStreaming,
              );
            } else {
              message = await deps.clientFactory().messages.create(preflight.params);
            }
          } catch (err) {
            const result: LlmResult<T> = { ok: false, kind: 'provider_error', message: (err as Error).message };
            await writeLedgerRow(req, { ok: false, error: result.message, requestHash });
            return result;
          }
          const latencyMs = Date.now() - t0;
          const contentBlocks = toLlmContentBlocks(message.content);
          const outputText = contentBlocks
            .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
            .map((b) => b.text)
            .join('');
          outcome = {
            kind: 'complete',
            outputText,
            model: message.model,
            stopReason: message.stop_reason,
            usage: mapUsage(message.usage),
            content: contentBlocks,
          };
          if (deps.providerMode === 'record') {
            await deps.fixtureStore.write(requestHash, outcome);
          }
          Object.assign(outcome, { latencyMs });
        }

        const stopFailure = checkStopReason(outcome.stopReason);
        if (stopFailure) {
          await writeLedgerRow(req, { ok: false, error: stopFailure.ok === false ? stopFailure.message : '', usage: outcome.usage, model: outcome.model, requestHash });
          return stopFailure as LlmResult<T>;
        }

        let data: unknown = outcome.outputText;
        if (req.outputSchema) {
          const validated = validateOutput(outcome.outputText, req.outputSchema);
          if (!validated.ok) {
            await writeLedgerRow(req, { ok: false, error: validated.message, usage: outcome.usage, model: outcome.model, requestHash });
            return { ok: false, kind: 'schema_invalid', message: validated.message };
          }
          data = validated.data;
        }

        await writeLedgerRow(req, { ok: true, usage: outcome.usage, model: outcome.model, requestHash });

        return {
          ok: true,
          data: data as T,
          usage: outcome.usage,
          model: outcome.model,
          stopReason: outcome.stopReason,
          content: outcome.content,
          ...(preflight.softCapExceeded ? { softCapExceeded: true } : {}),
        };
      }

      async function* stream(req: LlmRequest) {
        const requestHash = hashRequest(req);
        const preflight = await runPreflight(req, requestHash);
        if (!preflight.ok) {
          yield { type: 'error' as const, kind: preflight.result.ok === false ? preflight.result.kind : 'provider_error', message: preflight.result.ok === false ? preflight.result.message : '' };
          return;
        }

        if (deps.providerMode === 'replay') {
          const fixture = await deps.fixtureStore.read(requestHash);
          if (!fixture || fixture.kind !== 'stream') {
            const message = `no recorded stream fixture for hash ${requestHash} (purpose=${req.purpose})`;
            await writeLedgerRow(req, { ok: false, error: message, requestHash });
            yield { type: 'error' as const, kind: 'replay_miss' as const, message };
            return;
          }
          for (const text of fixture.textDeltas) {
            yield { type: 'text_delta' as const, text };
          }
          const stopFailure = checkStopReason(fixture.stopReason);
          if (stopFailure) {
            await writeLedgerRow(req, { ok: false, error: stopFailure.ok === false ? stopFailure.message : '', usage: fixture.usage, model: fixture.model, requestHash });
            yield { type: 'error' as const, kind: stopFailure.ok === false ? stopFailure.kind : 'provider_error', message: stopFailure.ok === false ? stopFailure.message : '' };
            return;
          }
          await writeLedgerRow(req, { ok: true, usage: fixture.usage, model: fixture.model, requestHash });
          yield { type: 'done' as const, usage: fixture.usage, model: fixture.model, stopReason: fixture.stopReason };
          return;
        }

        const t0 = Date.now();
        const textDeltas: string[] = [];
        let finalUsage: LlmUsage | undefined;
        let finalModel = '';
        let finalStopReason: Anthropic.Messages.StopReason | null = null;
        try {
          const sdkStream = deps.clientFactory().messages.stream(preflight.params);
          for await (const event of sdkStream) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              textDeltas.push(event.delta.text);
              yield { type: 'text_delta' as const, text: event.delta.text };
            }
            if (event.type === 'message_delta') {
              finalUsage = mapUsage(event.usage);
              finalStopReason = event.delta.stop_reason ?? null;
            }
            if (event.type === 'message_start') {
              finalModel = event.message.model;
            }
          }
        } catch (err) {
          const message = (err as Error).message;
          await writeLedgerRow(req, { ok: false, error: message, requestHash });
          yield { type: 'error' as const, kind: 'provider_error' as const, message };
          return;
        }

        const usage: LlmUsage = finalUsage ?? { inputTokens: 0, outputTokens: 0, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 };
        if (deps.providerMode === 'record') {
          await deps.fixtureStore.write(requestHash, { kind: 'stream', textDeltas, model: finalModel, stopReason: finalStopReason, usage });
        }

        const stopFailure = checkStopReason(finalStopReason);
        if (stopFailure) {
          await writeLedgerRow(req, { ok: false, error: stopFailure.ok === false ? stopFailure.message : '', usage, model: finalModel, latencyMs: Date.now() - t0, requestHash });
          yield { type: 'error' as const, kind: stopFailure.ok === false ? stopFailure.kind : 'provider_error', message: stopFailure.ok === false ? stopFailure.message : '' };
          return;
        }

        await writeLedgerRow(req, { ok: true, usage, model: finalModel, latencyMs: Date.now() - t0, requestHash });
        yield { type: 'done' as const, usage, model: finalModel, stopReason: finalStopReason };
      }

      async function submitBatch(reqs: (LlmRequest & { customId: string })[]): Promise<BatchHandle> {
        const built: { customId: string; req: LlmRequest; params: Anthropic.Messages.MessageCreateParamsNonStreaming; hash: string }[] = [];
        for (const req of reqs) {
          const hash = hashRequest(req);
          const preflight = await runPreflight(req, hash);
          if (!preflight.ok) {
            throw new Error(`submitBatch: request ${req.customId} failed pre-flight: ${preflight.result.ok === false ? preflight.result.message : 'unknown'}`);
          }
          built.push({ customId: req.customId, req, params: preflight.params, hash });
        }
        // Keyed by customId so collectBatch can look up each item's fixture
        // (replay) and write its own ledger row at batch pricing, without a
        // second copy of the original requests living anywhere else.
        const itemsByCustomId = Object.fromEntries(
          built.map((b) => [b.customId, { tier: b.req.tier, purpose: b.req.purpose, pseudoId: b.req.pseudoId, requestHash: b.hash }]),
        );

        if (deps.providerMode === 'replay') {
          return {
            batchId: `replay:${reqs.map((r) => r.customId).join(',')}`,
            customIds: reqs.map((r) => r.customId),
            model: built[0]?.params.model ?? '',
            purpose: reqs[0]?.purpose ?? 'synthetic.chat',
            itemsByCustomId,
          };
        }

        const client = deps.clientFactory();
        const batch = await client.messages.batches.create({
          requests: built.map((b) => ({ custom_id: b.customId, params: b.params })),
        });
        return {
          batchId: batch.id,
          customIds: reqs.map((r) => r.customId),
          model: built[0]?.params.model ?? '',
          purpose: reqs[0]?.purpose ?? 'synthetic.chat',
          itemsByCustomId,
        };
      }

      async function collectBatch(handle: BatchHandle): Promise<Map<string, LlmResult<unknown>>> {
        const results = new Map<string, LlmResult<unknown>>();

        if (deps.providerMode === 'replay') {
          for (const customId of handle.customIds) {
            const item = handle.itemsByCustomId?.[customId];
            const fixture = item ? await deps.fixtureStore.read(item.requestHash) : null;
            if (!item || !fixture || fixture.kind !== 'complete') {
              const message = `no recorded fixture for batch item ${customId}`;
              if (item) await writeLedgerRow(item, { ok: false, error: message, requestHash: item.requestHash, isBatch: true });
              results.set(customId, { ok: false, kind: 'replay_miss', message });
              continue;
            }
            const stopFailure = checkStopReason(fixture.stopReason);
            if (stopFailure) {
              await writeLedgerRow(item, {
                ok: false,
                error: stopFailure.ok === false ? stopFailure.message : '',
                usage: fixture.usage,
                model: fixture.model,
                requestHash: item.requestHash,
                isBatch: true,
              });
              results.set(customId, stopFailure);
              continue;
            }
            await writeLedgerRow(item, { ok: true, usage: fixture.usage, model: fixture.model, requestHash: item.requestHash, isBatch: true });
            results.set(customId, { ok: true, data: fixture.outputText, usage: fixture.usage, model: fixture.model, stopReason: fixture.stopReason });
          }
          return results;
        }

        const client = deps.clientFactory();
        const page = await client.messages.batches.results(handle.batchId);
        for await (const resultItem of page) {
          const item = handle.itemsByCustomId?.[resultItem.custom_id];
          const requestHash = item?.requestHash ?? `unknown:${resultItem.custom_id}`;

          if (resultItem.result.type === 'succeeded') {
            const message = resultItem.result.message;
            const outputText = message.content
              .filter((b): b is Anthropic.Messages.TextBlock => b.type === 'text')
              .map((b) => b.text)
              .join('');
            const usage = mapUsage(message.usage);
            const stopFailure = checkStopReason(message.stop_reason);
            if (item) {
              await writeLedgerRow(item, {
                ok: !stopFailure,
                error: stopFailure && stopFailure.ok === false ? stopFailure.message : undefined,
                usage,
                model: message.model,
                requestHash,
                isBatch: true,
              });
            }
            if (stopFailure) {
              results.set(resultItem.custom_id, stopFailure);
            } else {
              results.set(resultItem.custom_id, { ok: true, data: outputText, usage, model: message.model, stopReason: message.stop_reason });
            }
          } else if (resultItem.result.type === 'errored') {
            const message = JSON.stringify(resultItem.result.error);
            if (item) await writeLedgerRow(item, { ok: false, error: message, requestHash, isBatch: true });
            results.set(resultItem.custom_id, { ok: false, kind: 'provider_error', message });
          } else {
            // 'canceled' | 'expired'
            const message = `batch item ${resultItem.result.type}`;
            if (item) await writeLedgerRow(item, { ok: false, error: message, requestHash, isBatch: true });
            results.set(resultItem.custom_id, { ok: false, kind: 'provider_error', message });
          }
        }
        return results;
      }

      return { complete, stream, submitBatch, collectBatch };
    },
  };
}
