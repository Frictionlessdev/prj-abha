/**
 * All pricing in one file so the cost panel and the cost model agree (§10.3,
 * FR-ADM-01). Per-million-token prices in USD unless noted. T0.5/D3: a value
 * the PRD doesn't actually state is never invented - it's encoded as
 * UNCONFIRMED with its source and owning task, and `requireConfirmed()`
 * throws if anyone tries to use it before it's filled in.
 */

export type PriceValue =
  | { status: 'confirmed'; value: number }
  | { status: 'unconfirmed'; value: null; source: string };

function confirmed(value: number): PriceValue {
  return { status: 'confirmed', value };
}

function unconfirmed(source: string): PriceValue {
  return { status: 'unconfirmed', value: null, source };
}

/** Throws if `entry` is still UNCONFIRMED; otherwise returns its value. */
export function requireConfirmed(entry: PriceValue, label: string): number {
  if (entry.status === 'unconfirmed') {
    throw new Error(
      `@abha/config prices: "${label}" is UNCONFIRMED (${entry.source}) - do not use until confirmed.`,
    );
  }
  return entry.value;
}

export interface ModelPrice {
  inputPerMTokUsd: PriceValue;
  outputPerMTokUsd: PriceValue;
  cacheReadPerMTokUsd: PriceValue;
  /** PRD §10.3 gives no cache-write multiplier for any tier - always unconfirmed for now. */
  cacheWriteMultiplier: PriceValue;
}

const CACHE_WRITE_UNCONFIRMED = unconfirmed(
  'PRD §10.3 gives no cache-write multiplier; Anthropic prompt-caching docs suggest ' +
    '1.25x (5-min TTL) / 2x (1-hour TTL) - confirm in T0.8',
);

export const MODEL_PRICES = {
  small: {
    inputPerMTokUsd: confirmed(0.1),
    outputPerMTokUsd: confirmed(0.5),
    // PRD §10.3 gives Sonnet/Opus cache-read rates but not Haiku's.
    cacheReadPerMTokUsd: unconfirmed(
      'PRD §10.3 gives no Haiku cache-read rate; expected $0.01/MTok if the ' +
        '0.1x-of-input rule (observed for Sonnet/Opus) also holds for Haiku - confirm in T0.8',
    ),
    cacheWriteMultiplier: CACHE_WRITE_UNCONFIRMED,
  },
  mid: {
    inputPerMTokUsd: confirmed(2),
    outputPerMTokUsd: confirmed(10),
    cacheReadPerMTokUsd: confirmed(0.1),
    cacheWriteMultiplier: CACHE_WRITE_UNCONFIRMED,
  },
  offline: {
    inputPerMTokUsd: confirmed(4),
    outputPerMTokUsd: confirmed(20),
    cacheReadPerMTokUsd: confirmed(0.2),
    cacheWriteMultiplier: CACHE_WRITE_UNCONFIRMED,
  },
} as const satisfies Record<'small' | 'mid' | 'offline', ModelPrice>;

/** Haiku's list price only applies to prompts <= 100K tokens (§10.3/CLAUDE.md). */
export const HAIKU_PRICE_TOKEN_CEILING = 100_000;
export const HAIKU_PRICE_ABOVE_CEILING = unconfirmed(
  'PRD §10.3 does not state the Haiku price above 100K tokens - confirm in T0.8',
);

export const BATCH_DISCOUNT = confirmed(0.5); // Batch API is 50% off list price.
export const USD_TO_INR = confirmed(88);

/** Sarvam ASR/TTS rates (H-07) - PRD's ~₹35/h estimate differs from the vendor's published rates. */
export const SARVAM_STT_PER_MINUTE_INR = unconfirmed(
  'PRD §10.2 assumes ~₹35/h; Sarvam publishes ₹0.47-0.59/min (₹28-35/h) - confirm in T0.8 (H-07)',
);
export const SARVAM_TTS_PER_1K_CHARS_INR = unconfirmed(
  'Not in the PRD; Sarvam Bulbul V4 Flash lists ₹2/1,000 characters - confirm in T0.8 (H-07)',
);
