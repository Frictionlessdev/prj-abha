/**
 * One real, paid call per model tier against the live Anthropic API - the
 * PRD §8.3 "one live smoke test per model" acceptance criterion. Never run
 * automatically; only via `pnpm --filter @abha/providers test:live`
 * (workflow_dispatch CI job, gated on ANTHROPIC_API_KEY being present).
 *
 * Deliberately unexercised in this session (no live API key available) -
 * this is evidence for the founder to run once a key exists, not a merge
 * gate (per the approved plan, §6: "This is evidence for the founder, not
 * a merge gate").
 */
import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createLlmGateway } from '../../src/gateway.js';
import { createInMemoryLedger } from '../../src/ledger.js';
import { createDefaultPiiGuard } from '../../src/pii-guard.js';
import { createInMemoryFixtureStore } from '../../src/record-replay.js';
import type { ModelTier } from '../../src/llm.js';

const API_KEY = process.env.ANTHROPIC_API_KEY;
if (!API_KEY || API_KEY.trim() === '') {
  throw new Error('ANTHROPIC_API_KEY is required for the live smoke test - run via the llm-live-smoke CI job, not locally without a key.');
}

function makeLiveGateway() {
  const ledger = createInMemoryLedger();
  const gateway = createLlmGateway({
    clientFactory: () => new Anthropic({ apiKey: API_KEY }),
    ledger,
    spendReader: ledger,
    piiGuard: createDefaultPiiGuard(),
    fixtureStore: createInMemoryFixtureStore(), // never touched in 'live' mode - fixtures are read-only in replay, write-only in record
    clock: () => new Date(),
    providerMode: 'live',
    allowOverspend: false,
    fallbacksEnabled: false,
    inferenceGeo: 'global',
  }).withContext({ schoolId: '00000000-0000-0000-0000-000000000000' });
  return { gateway, ledger };
}

describe.each<ModelTier>(['small', 'mid', 'offline'])('live smoke - %s tier', (tier) => {
  it('completes a trivial request with no system prompt (sidesteps the D2 caching block) and ledgers it', async () => {
    const { gateway, ledger } = makeLiveGateway();
    const schema = z.object({ answer: z.string() });
    const result = await gateway.complete<{ answer: string }>({
      purpose: 'synthetic.chat',
      tier,
      system: [], // no system block -> no cache_control attached -> sidesteps D2's UNCONFIRMED cache-write-multiplier block
      messages: [{ role: 'user', content: 'Reply with exactly: {"answer": "ok"}' }],
      maxTokens: 50,
      outputSchema: schema,
    });

    expect(result.ok).toBe(true);
    expect(ledger.records).toHaveLength(1);
    expect(ledger.records[0]?.ok).toBe(true);
  });
});

describe('live smoke - caching (D2 still UNCONFIRMED)', () => {
  it('a request WITH a system prompt still correctly refuses pre-flight, until the cache-write multiplier is confirmed', async () => {
    // Update this test once D2 is resolved (a real cache-write multiplier
    // supplied to packages/config/prices.ts): it should then assert
    // `ok: true` and `usage.cacheReadInputTokens > 0` on a second identical
    // call, per the PRD's actual caching acceptance criterion.
    const { gateway } = makeLiveGateway();
    const result = await gateway.complete({
      purpose: 'synthetic.chat',
      tier: 'mid',
      system: [{ type: 'text', text: 'You are a helpful assistant.' }],
      messages: [{ role: 'user', content: 'Hello' }],
      maxTokens: 20,
    });
    expect(result).toMatchObject({ ok: false, kind: 'provider_error' });
    expect(!result.ok && result.message).toMatch(/UNCONFIRMED/);
  });
});
