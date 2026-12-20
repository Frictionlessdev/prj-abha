import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { MODEL_IDS } from '@abha/config';
import { createLlmGateway, type GatewayDeps } from './gateway.js';
import { createInMemoryLedger } from './ledger.js';
import { createDefaultPiiGuard, type PiiGuard } from './pii-guard.js';
import { createInMemoryFixtureStore, type RecordedComplete, type RecordedStream } from './record-replay.js';
import type { LlmGatewayContext, LlmRequest } from './llm.js';

const SCHOOL_ID = '11111111-1111-1111-1111-111111111111';
const CTX: LlmGatewayContext = { schoolId: SCHOOL_ID };

function baseRequest(overrides: Partial<LlmRequest> = {}): LlmRequest {
  return {
    purpose: 'synthetic.chat',
    tier: 'mid',
    system: [],
    messages: [{ role: 'user', content: 'Hello' }],
    maxTokens: 100,
    ...overrides,
  };
}

function usageFixture(overrides: Partial<RecordedComplete['usage']> = {}) {
  return { inputTokens: 10, outputTokens: 5, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, ...overrides };
}

function makeGateway(opts: {
  fixtures?: Record<string, RecordedComplete | RecordedStream>;
  piiGuard?: PiiGuard;
  ctx?: LlmGatewayContext;
  providerMode?: GatewayDeps['providerMode'];
} = {}) {
  const ledger = createInMemoryLedger();
  const fixtureStore = createInMemoryFixtureStore(opts.fixtures ?? {});
  const gateway = createLlmGateway({
    clientFactory: () => {
      throw new Error('replay mode must never construct a client');
    },
    ledger,
    spendReader: ledger,
    piiGuard: opts.piiGuard ?? createDefaultPiiGuard(),
    fixtureStore,
    clock: () => new Date('2026-12-20T00:00:00Z'),
    providerMode: opts.providerMode ?? 'replay',
    allowOverspend: false,
    fallbacksEnabled: false,
    inferenceGeo: 'global',
  }).withContext(opts.ctx ?? CTX);
  return { gateway, ledger, fixtureStore };
}

/** Mirrors gateway.ts's own hashRequest() so tests can seed a fixture at the exact hash the gateway will look up. */
async function hashFor(req: LlmRequest): Promise<string> {
  const { computeRequestHash } = await import('./record-replay.js');
  const { toOutputFormatSchema } = await import('@abha/contracts');
  return computeRequestHash({
    tier: req.tier,
    system: req.system,
    messages: req.messages,
    outputSchema: req.outputSchema ? toOutputFormatSchema(req.outputSchema) : undefined,
    tools: req.tools,
    toolChoice: req.toolChoice,
    effort: req.effort,
    maxTokens: req.maxTokens,
  });
}

describe('createLlmGateway - complete() in replay mode', () => {
  it('returns ok:true from a seeded fixture and writes exactly one successful ledger row', async () => {
    const req = baseRequest();
    const hash = await hashFor(req);
    const { gateway, ledger } = makeGateway({
      fixtures: { [hash]: { kind: 'complete', outputText: 'hello there', model: MODEL_IDS.mid, stopReason: 'end_turn', usage: usageFixture() } },
    });

    const result = await gateway.complete(req);
    expect(result).toMatchObject({ ok: true, data: 'hello there', model: MODEL_IDS.mid });
    expect(ledger.records).toHaveLength(1);
    expect(ledger.records[0]).toMatchObject({ ok: true, schoolId: SCHOOL_ID });
  });

  it('returns replay_miss with no fixture, and still writes a ledger row', async () => {
    const { gateway, ledger } = makeGateway();
    const result = await gateway.complete(baseRequest());
    expect(result).toMatchObject({ ok: false, kind: 'replay_miss' });
    expect(ledger.records).toHaveLength(1);
    expect(ledger.records[0]).toMatchObject({ ok: false });
  });

  it('T10.1: surfaces tool_use blocks via content, for a tool-calling caller to read', async () => {
    const req = baseRequest({ tools: [{ name: 'get_hint', description: 'Get a hint', inputSchema: { type: 'object' } }] });
    const hash = await hashFor(req);
    const { gateway } = makeGateway({
      fixtures: {
        [hash]: {
          kind: 'complete',
          outputText: '',
          model: MODEL_IDS.mid,
          stopReason: 'tool_use',
          usage: usageFixture(),
          content: [{ type: 'tool_use', id: 'toolu_1', name: 'get_hint', input: { level: 1 } }],
        },
      },
    });
    const result = await gateway.complete(req);
    expect(result).toMatchObject({
      ok: true,
      stopReason: 'tool_use',
      content: [{ type: 'tool_use', id: 'toolu_1', name: 'get_hint', input: { level: 1 } }],
    });
  });

  it('returns refusal without exposing any data, content never read', async () => {
    const req = baseRequest();
    const hash = await hashFor(req);
    const { gateway } = makeGateway({
      fixtures: { [hash]: { kind: 'complete', outputText: 'should never be seen', model: 'm', stopReason: 'refusal', usage: usageFixture() } },
    });
    const result = await gateway.complete(req);
    expect(result).toEqual({ ok: false, kind: 'refusal', message: expect.any(String) });
    expect(JSON.stringify(result)).not.toContain('should never be seen');
  });

  it('validates structured output against outputSchema and returns parsed data', async () => {
    const schema = z.object({ answer: z.number() });
    const req = baseRequest({ outputSchema: schema });
    const hash = await hashFor(req);
    const { gateway } = makeGateway({
      fixtures: { [hash]: { kind: 'complete', outputText: '{"answer": 42}', model: 'm', stopReason: 'end_turn', usage: usageFixture() } },
    });
    const result = await gateway.complete<{ answer: number }>(req);
    expect(result).toMatchObject({ ok: true, data: { answer: 42 } });
  });

  it('returns schema_invalid for output that fails validation, never under ok:true', async () => {
    const schema = z.object({ answer: z.number() });
    const req = baseRequest({ outputSchema: schema });
    const hash = await hashFor(req);
    const { gateway } = makeGateway({
      fixtures: { [hash]: { kind: 'complete', outputText: 'not json at all', model: 'm', stopReason: 'end_turn', usage: usageFixture() } },
    });
    const result = await gateway.complete(req);
    expect(result).toMatchObject({ ok: false, kind: 'schema_invalid' });
  });

  it('blocks a PII-matching request before ever looking up a fixture', async () => {
    const { gateway, fixtureStore } = makeGateway();
    const result = await gateway.complete(baseRequest({ messages: [{ role: 'user', content: 'call 9876543210' }] }));
    expect(result).toMatchObject({ ok: false, kind: 'pii_blocked' });
    // No fixture exists for this request at all - if the gateway tried to read one it would already be a replay_miss, not pii_blocked.
    expect(await fixtureStore.read(await hashFor(baseRequest({ messages: [{ role: 'user', content: 'call 9876543210' }] })))).toBeNull();
  });

  it('refuses on a budget-exceeded student and writes a ledger row recording the refusal', async () => {
    const { gateway, ledger } = makeGateway();
    // Seed enough prior spend to blow the hard cap for this pseudoId.
    ledger.records.push({
      schoolId: SCHOOL_ID,
      provider: 'anthropic',
      model: 'm',
      purpose: 'synthetic.chat',
      pseudoId: 'student-1',
      requestHash: 'seed',
      ok: true,
      costInr: 10, // well above the ~8 rupee hard stop
    });
    const result = await gateway.complete(baseRequest({ pseudoId: 'student-1' }));
    expect(result).toMatchObject({ ok: false, kind: 'budget_exceeded', cap: 'student_daily_hard' });
    expect(ledger.records.some((r) => r.ok === false && r.pseudoId === 'student-1')).toBe(true);
  });
});

describe('createLlmGateway - stream() in replay mode', () => {
  it('replays text deltas in order and writes the ledger row once, on the final event', async () => {
    const req = baseRequest();
    const hash = await hashFor(req);
    const { gateway, ledger } = makeGateway({
      fixtures: { [hash]: { kind: 'stream', textDeltas: ['Hel', 'lo', ' there'], model: 'm', stopReason: 'end_turn', usage: usageFixture() } },
    });

    const events = [];
    for await (const event of gateway.stream(req)) events.push(event);

    expect(events.slice(0, 3)).toEqual([
      { type: 'text_delta', text: 'Hel' },
      { type: 'text_delta', text: 'lo' },
      { type: 'text_delta', text: ' there' },
    ]);
    expect(events.at(-1)).toMatchObject({ type: 'done' });
    expect(ledger.records).toHaveLength(1);
  });

  it('surfaces a refusal at the end of the stream as an error event', async () => {
    const req = baseRequest();
    const hash = await hashFor(req);
    const { gateway } = makeGateway({
      fixtures: { [hash]: { kind: 'stream', textDeltas: ['partial'], model: 'm', stopReason: 'refusal', usage: usageFixture() } },
    });
    const events = [];
    for await (const event of gateway.stream(req)) events.push(event);
    expect(events.at(-1)).toMatchObject({ type: 'error', kind: 'refusal' });
  });
});

describe('createLlmGateway - submitBatch()/collectBatch() in replay mode', () => {
  it('maps out-of-order results correctly by customId', async () => {
    const reqA = baseRequest({ messages: [{ role: 'user', content: 'A' }] });
    const reqB = baseRequest({ messages: [{ role: 'user', content: 'B' }] });
    const hashA = await hashFor(reqA);
    const hashB = await hashFor(reqB);

    const { gateway } = makeGateway({
      fixtures: {
        [hashA]: { kind: 'complete', outputText: 'result A', model: 'm', stopReason: 'end_turn', usage: usageFixture() },
        [hashB]: { kind: 'complete', outputText: 'result B', model: 'm', stopReason: 'end_turn', usage: usageFixture() },
      },
    });

    const handle = await gateway.submitBatch([
      { ...reqA, customId: 'item-A' },
      { ...reqB, customId: 'item-B' },
    ]);
    const results = await gateway.collectBatch(handle);

    expect(results.get('item-A')).toMatchObject({ ok: true, data: 'result A' });
    expect(results.get('item-B')).toMatchObject({ ok: true, data: 'result B' });
  });

  it('writes one ledger row per item, at the batch-discounted price', async () => {
    const reqA = baseRequest({ messages: [{ role: 'user', content: 'A' }] });
    const reqB = baseRequest({ messages: [{ role: 'user', content: 'B' }] });
    const hashA = await hashFor(reqA);
    const hashB = await hashFor(reqB);

    const { gateway, ledger } = makeGateway({
      fixtures: {
        [hashA]: { kind: 'complete', outputText: 'A', model: 'm', stopReason: 'end_turn', usage: usageFixture({ inputTokens: 1_000_000, outputTokens: 0 }) },
        [hashB]: { kind: 'complete', outputText: 'B', model: 'm', stopReason: 'end_turn', usage: usageFixture({ inputTokens: 1_000_000, outputTokens: 0 }) },
      },
    });

    const handle = await gateway.submitBatch([
      { ...reqA, customId: 'item-A' },
      { ...reqB, customId: 'item-B' },
    ]);
    await gateway.collectBatch(handle);

    expect(ledger.records).toHaveLength(2);
    expect(ledger.records.every((r) => r.ok)).toBe(true);
    // mid tier: $2/MTok input list price, batch discount halves it to $1/MTok -> $1 for 1M input tokens.
    expect(ledger.records[0]?.costUsd).toBeCloseTo(1, 5);
  });

  it('reports a missing fixture as replay_miss for that item only, not the whole batch', async () => {
    const reqA = baseRequest({ messages: [{ role: 'user', content: 'has fixture' }] });
    const reqB = baseRequest({ messages: [{ role: 'user', content: 'no fixture' }] });
    const hashA = await hashFor(reqA);

    const { gateway } = makeGateway({
      fixtures: { [hashA]: { kind: 'complete', outputText: 'ok', model: 'm', stopReason: 'end_turn', usage: usageFixture() } },
    });

    const handle = await gateway.submitBatch([
      { ...reqA, customId: 'has-fixture' },
      { ...reqB, customId: 'no-fixture' },
    ]);
    const results = await gateway.collectBatch(handle);

    expect(results.get('has-fixture')).toMatchObject({ ok: true });
    expect(results.get('no-fixture')).toMatchObject({ ok: false, kind: 'replay_miss' });
  });
});
