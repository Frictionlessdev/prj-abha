import { describe, expect, it } from 'vitest';
import { assertPricesConfirmed, computeCost } from './cost.js';
import type { LlmUsage } from './llm.js';

function usage(overrides: Partial<LlmUsage> = {}): LlmUsage {
  return { inputTokens: 1000, outputTokens: 500, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, ...overrides };
}

describe('computeCost', () => {
  it('computes input+output cost correctly for a confirmed tier (mid/Sonnet)', () => {
    const result = computeCost('mid', usage({ inputTokens: 1_000_000, outputTokens: 1_000_000 }));
    // $2/MTok in + $10/MTok out = $12, * 88 INR/USD = 1056
    expect(result.costUsd).toBeCloseTo(12, 5);
    expect(result.costInr).toBeCloseTo(1056, 5);
  });

  it('includes cache-read cost when cacheReadInputTokens > 0 (does not need the write multiplier)', () => {
    const result = computeCost('mid', usage({ inputTokens: 0, outputTokens: 0, cacheReadInputTokens: 1_000_000 }));
    // $0.1/MTok cache-read, confirmed for mid
    expect(result.costUsd).toBeCloseTo(0.1, 5);
  });

  it('applies the batch discount', () => {
    const full = computeCost('mid', usage({ inputTokens: 1_000_000, outputTokens: 0 }), { isBatch: false });
    const batch = computeCost('mid', usage({ inputTokens: 1_000_000, outputTokens: 0 }), { isBatch: true });
    expect(batch.costUsd).toBeCloseTo(full.costUsd * 0.5, 5);
  });

  it('includes cache-write cost when cacheCreationInputTokens > 0 (D2, confirmed: 1.25x base input)', () => {
    const result = computeCost('mid', usage({ inputTokens: 0, outputTokens: 0, cacheCreationInputTokens: 1_000_000 }));
    // $2/MTok input * 1.25 write multiplier = $2.50
    expect(result.costUsd).toBeCloseTo(2.5, 5);
  });
});

describe('assertPricesConfirmed', () => {
  it('does not throw for a confirmed tier with no caching', () => {
    expect(() => assertPricesConfirmed('mid', { usesCaching: false, estimatedInputTokens: 100 })).not.toThrow();
  });

  it('does not throw pre-flight when caching is used (D2, confirmed 20 Dec)', () => {
    expect(() => assertPricesConfirmed('mid', { usesCaching: true, estimatedInputTokens: 100 })).not.toThrow();
  });

  it('does not throw for small (Haiku) with caching (D2, confirmed 20 Dec)', () => {
    expect(() => assertPricesConfirmed('small', { usesCaching: true, estimatedInputTokens: 100 })).not.toThrow();
  });

  it('throws for small (Haiku) above the 100K-token price ceiling, which is UNCONFIRMED', () => {
    expect(() => assertPricesConfirmed('small', { usesCaching: false, estimatedInputTokens: 200_000 })).toThrow(/UNCONFIRMED/);
  });

  it('does not throw for small (Haiku) under the 100K-token ceiling with no caching', () => {
    expect(() => assertPricesConfirmed('small', { usesCaching: false, estimatedInputTokens: 500 })).not.toThrow();
  });
});
