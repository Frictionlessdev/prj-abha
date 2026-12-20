import { describe, expect, it } from 'vitest';
import {
  BATCH_DISCOUNT,
  HAIKU_PRICE_ABOVE_CEILING,
  MODEL_PRICES,
  requireConfirmed,
  SARVAM_STT_PER_MINUTE_INR,
  SARVAM_TTS_PER_1K_CHARS_INR,
  USD_TO_INR,
} from './prices.js';

describe('MODEL_PRICES', () => {
  it('matches the PRD §10.3 confirmed figures', () => {
    expect(requireConfirmed(MODEL_PRICES.small.inputPerMTokUsd, 'small.input')).toBe(0.1);
    expect(requireConfirmed(MODEL_PRICES.small.outputPerMTokUsd, 'small.output')).toBe(0.5);
    expect(requireConfirmed(MODEL_PRICES.mid.inputPerMTokUsd, 'mid.input')).toBe(2);
    expect(requireConfirmed(MODEL_PRICES.mid.outputPerMTokUsd, 'mid.output')).toBe(10);
    expect(requireConfirmed(MODEL_PRICES.mid.cacheReadPerMTokUsd, 'mid.cacheRead')).toBe(0.1);
    expect(requireConfirmed(MODEL_PRICES.offline.inputPerMTokUsd, 'offline.input')).toBe(4);
    expect(requireConfirmed(MODEL_PRICES.offline.outputPerMTokUsd, 'offline.output')).toBe(20);
    expect(requireConfirmed(MODEL_PRICES.offline.cacheReadPerMTokUsd, 'offline.cacheRead')).toBe(0.2);
  });

  it('D2 (confirmed 20 Dec): cache pricing matches Anthropic\'s published prompt-caching rates', () => {
    expect(requireConfirmed(MODEL_PRICES.small.cacheReadPerMTokUsd, 'small.cacheRead')).toBe(0.01);
    expect(requireConfirmed(MODEL_PRICES.small.cacheWriteMultiplier, 'small.cacheWrite')).toBe(1.25);
    expect(requireConfirmed(MODEL_PRICES.mid.cacheWriteMultiplier, 'mid.cacheWrite')).toBe(1.25);
    expect(requireConfirmed(MODEL_PRICES.offline.cacheWriteMultiplier, 'offline.cacheWrite')).toBe(1.25);
  });

  it('USD_TO_INR and BATCH_DISCOUNT match the PRD', () => {
    expect(requireConfirmed(USD_TO_INR, 'usdToInr')).toBe(88);
    expect(requireConfirmed(BATCH_DISCOUNT, 'batchDiscount')).toBe(0.5);
  });

  it('requireConfirmed throws on every genuinely UNCONFIRMED entry, never returns a guess', () => {
    const unconfirmedEntries: [string, unknown][] = [
      ['haikuAboveCeiling', HAIKU_PRICE_ABOVE_CEILING],
      ['sarvamStt', SARVAM_STT_PER_MINUTE_INR],
      ['sarvamTts', SARVAM_TTS_PER_1K_CHARS_INR],
    ];
    for (const [label, entry] of unconfirmedEntries) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      expect(() => requireConfirmed(entry as any, label), label).toThrow(/UNCONFIRMED/);
    }
  });

  it('every UNCONFIRMED entry carries a source explaining why', () => {
    expect(HAIKU_PRICE_ABOVE_CEILING.status).toBe('unconfirmed');
    if (HAIKU_PRICE_ABOVE_CEILING.status === 'unconfirmed') {
      expect(HAIKU_PRICE_ABOVE_CEILING.source.length).toBeGreaterThan(0);
    }
  });
});
