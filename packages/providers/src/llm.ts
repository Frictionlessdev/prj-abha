import type Anthropic from '@anthropic-ai/sdk';
import type { z } from 'zod';

/**
 * Exactly PRD §8.3's interface - not redesigned here. `SystemBlock` is the
 * SDK's own `TextBlockParam` (it already carries optional `cache_control`,
 * so stable-first-with-cache_control-on-the-last-block is just an ordering
 * convention on top of a real SDK type, not a new one).
 */
export type Purpose =
  | 'tutor.turn'
  | 'tutor.guardrail'
  | 'tutor.vision'
  | 'lesson.extract'
  | 'plan.section'
  | 'plan.greeting'
  | 'digest.parent'
  | 'heatmap.summary'
  | 'content.concepts'
  | 'content.questions'
  | 'eval.judge'
  | 'synthetic.chat';

export type ModelTier = 'small' | 'mid' | 'offline';

export type SystemBlock = Anthropic.Messages.TextBlockParam;

/**
 * T10.1/D1 (founder-approved, 20 Dec): additive tool-calling support, not
 * part of §8.3's original interface. The SDK's own tool runner
 * (`client.beta.messages.toolRunner`) would call `@anthropic-ai/sdk`
 * directly from `packages/agents`, which both violates rule 4 (the eslint
 * guard from T0.4 would reject it) and would skip budget pre-flight, the
 * cost ledger, the PII guard and replay on every loop turn - so
 * `packages/agents` drives a manual loop instead, calling `complete()`
 * once per model step with `tools` set.
 */
export interface LlmToolDef {
  /** /^[a-zA-Z0-9_-]{1,64}$/ per the API's tool name constraint. */
  name: string;
  description: string;
  /** Plain JSON Schema - this package stays zod-agnostic; packages/agents owns zod->JSON Schema conversion. */
  inputSchema: Record<string, unknown>;
}

/**
 * Only `'auto'` is representable - a forced tool choice (`any`/`tool`) is
 * rejected by the API on Sonnet 5.5 and Opus 5.5 (PRD §8.3), so there is no
 * legitimate reason for this gateway to ever send one. `request-builder.ts`
 * also enforces this at runtime, as defence in depth beyond the type.
 */
export type LlmToolChoice = { type: 'auto'; disableParallelToolUse?: boolean };

export type LlmContentBlock =
  | { type: 'text'; text: string }
  | { type: 'tool_use'; id: string; name: string; input: unknown }
  | { type: 'tool_result'; toolUseId: string; content: string; isError?: boolean };

export interface LlmRequest {
  purpose: Purpose;
  tier: ModelTier;
  system: SystemBlock[];
  messages: Anthropic.Messages.MessageParam[];
  outputSchema?: z.ZodType;
  /** Mutually exclusive with `outputSchema` - a tool loop and a single structured-output call are different request shapes. */
  tools?: LlmToolDef[];
  toolChoice?: LlmToolChoice;
  effort?: 'low' | 'medium' | 'high';
  maxTokens: number;
  pseudoId?: string;
  stream?: boolean;
}

/** Usage fields this package actually consumes (cost + the caching test's `cache_read_input_tokens > 0` assertion). */
export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
}

export type LlmFailureKind =
  | 'refusal'
  | 'max_tokens'
  | 'schema_invalid'
  | 'budget_exceeded'
  | 'pii_blocked'
  | 'replay_miss'
  | 'provider_error';

/**
 * Discriminated on `ok`. Every failure has a `kind` the caller can branch
 * on - never a thrown exception for an expected failure mode, and never
 * partially-valid data under `ok: true`.
 */
export type LlmResult<T> =
  | {
      ok: true;
      data: T;
      usage: LlmUsage;
      model: string;
      /** Plain string, not the SDK's narrow union - beta responses have extra values (e.g. 'compaction') the stable union doesn't. */
      stopReason: string | null;
      /** Student daily soft cap was crossed, but the call still proceeded (only the hard cap refuses). */
      softCapExceeded?: boolean;
      /** The structured response content - always populated. `data` stays text/schema-validated for simple callers; a tool-calling caller (packages/agents) reads `content` for `tool_use` blocks instead. */
      content?: LlmContentBlock[];
    }
  | {
      ok: false;
      kind: LlmFailureKind;
      message: string;
      /** Only set when kind is 'budget_exceeded'. */
      cap?: 'student_daily_soft' | 'student_daily_hard' | 'agent_run' | 'dev_daily' | 'monthly';
    };

export type LlmStreamEvent =
  | { type: 'text_delta'; text: string }
  | { type: 'done'; usage: LlmUsage; model: string; stopReason: string | null }
  | { type: 'error'; kind: LlmFailureKind; message: string };

export interface BatchHandle {
  batchId: string;
  customIds: string[];
  model: string;
  purpose: Purpose;
  /** Internal: lets `collectBatch` look up each item's fixture (replay) and write its own ledger row at batch pricing, without needing a second copy of the original requests. */
  itemsByCustomId?: Record<string, { tier: ModelTier; purpose: Purpose; pseudoId?: string; requestHash: string }>;
}

export interface LlmGateway {
  complete<T = unknown>(req: LlmRequest): Promise<LlmResult<T>>;
  stream(req: LlmRequest): AsyncIterable<LlmStreamEvent>;
  submitBatch(reqs: (LlmRequest & { customId: string })[]): Promise<BatchHandle>;
  collectBatch(h: BatchHandle): Promise<Map<string, LlmResult<unknown>>>;
}

/** Scoping the ledger/budget context that isn't part of the fixed §8.3 LlmRequest (D4). */
export interface LlmGatewayContext {
  schoolId: string;
  agentRunId?: string;
  agent?: 'A1' | 'A2' | 'A3' | 'A4';
}
