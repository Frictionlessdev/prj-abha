/**
 * One real, paid call per model tier against the live Anthropic API - the
 * PRD §8.3 "one live smoke test per model" acceptance criterion. Never run
 * automatically; only via `pnpm --filter @abha/providers test:live`
 * (workflow_dispatch CI job, gated on ANTHROPIC_API_KEY being present).
 *
 * Evidence for the founder to run when a key exists, not a merge gate (per
 * the approved plan, §6: "This is evidence for the founder, not a merge
 * gate") - first actually run and passing 20 Dec, including the caching
 * test, once D2 (cache-write multiplier) was confirmed.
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

describe('live smoke - caching (D2 confirmed 20 Dec)', () => {
  it('a second identical request with a system prompt hits the cache and ledgers a cache-read cost', async () => {
    const { gateway, ledger } = makeLiveGateway();
    // Caching only activates above a minimum block size (~1024+ tokens) -
    // padded well past that so this actually exercises a cache write/hit,
    // not just a cache_control attached to a block too small to cache.
    const paddedInstructions = 'You are a helpful assistant. Reply in one short sentence. '.repeat(120);
    const req = {
      purpose: 'synthetic.chat' as const,
      tier: 'mid' as const,
      system: [{ type: 'text' as const, text: paddedInstructions }],
      messages: [{ role: 'user' as const, content: 'Hello' }],
      maxTokens: 20,
    };

    const first = await gateway.complete(req);
    expect(first.ok).toBe(true);

    const second = await gateway.complete(req);
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.usage.cacheReadInputTokens).toBeGreaterThan(0);
    }

    expect(ledger.records).toHaveLength(2);
    expect(ledger.records.every((r) => r.ok)).toBe(true);
  });
});
