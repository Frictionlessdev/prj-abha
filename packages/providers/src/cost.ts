import {
  BATCH_DISCOUNT,
  HAIKU_PRICE_ABOVE_CEILING,
  HAIKU_PRICE_TOKEN_CEILING,
  MODEL_PRICES,
  requireConfirmed,
  USD_TO_INR,
} from '@abha/config';
import type { ModelTier } from './llm.js';
import type { LlmUsage } from './llm.js';

export interface CostResult {
  costUsd: number;
  costInr: number;
}

/**
 * Runs before the network call (D2): every price this request *could* need
 * must already be confirmed, or we throw now rather than spend money we
 * can't correctly ledger. `usesCaching` is true whenever the request has any
 * system blocks - the builder always attaches `cache_control` to the last
 * one, so every such call risks a cache read *or* a cache write, and we
 * don't know which until the response comes back.
 */
export function assertPricesConfirmed(tier: ModelTier, opts: { usesCaching: boolean; estimatedInputTokens: number }): void {
  const price = MODEL_PRICES[tier];
  requireConfirmed(price.inputPerMTokUsd, `${tier}.inputPerMTokUsd`);
  requireConfirmed(price.outputPerMTokUsd, `${tier}.outputPerMTokUsd`);
  if (opts.usesCaching) {
    requireConfirmed(price.cacheReadPerMTokUsd, `${tier}.cacheReadPerMTokUsd`);
    requireConfirmed(price.cacheWriteMultiplier, `${tier}.cacheWriteMultiplier`);
  }
  if (tier === 'small' && opts.estimatedInputTokens > HAIKU_PRICE_TOKEN_CEILING) {
    requireConfirmed(HAIKU_PRICE_ABOVE_CEILING, 'small.inputPerMTokUsd (>100K tokens)');
  }
}

/** Computes real cost from actual usage, after the call. Never guesses - every lookup goes through `requireConfirmed`. */
export function computeCost(tier: ModelTier, usage: LlmUsage, opts: { isBatch: boolean } = { isBatch: false }): CostResult {
  const price = MODEL_PRICES[tier];
  const inputRate = requireConfirmed(price.inputPerMTokUsd, `${tier}.inputPerMTokUsd`);
  const outputRate = requireConfirmed(price.outputPerMTokUsd, `${tier}.outputPerMTokUsd`);

  const billedInputTokens = usage.inputTokens;
  let usd = (billedInputTokens / 1_000_000) * inputRate + (usage.outputTokens / 1_000_000) * outputRate;

  if (usage.cacheReadInputTokens > 0) {
    const cacheReadRate = requireConfirmed(price.cacheReadPerMTokUsd, `${tier}.cacheReadPerMTokUsd`);
    usd += (usage.cacheReadInputTokens / 1_000_000) * cacheReadRate;
  }
  if (usage.cacheCreationInputTokens > 0) {
    const writeMultiplier = requireConfirmed(price.cacheWriteMultiplier, `${tier}.cacheWriteMultiplier`);
    usd += (usage.cacheCreationInputTokens / 1_000_000) * inputRate * writeMultiplier;
  }

  if (opts.isBatch) {
    const discount = requireConfirmed(BATCH_DISCOUNT, 'BATCH_DISCOUNT');
    usd *= 1 - discount;
  }

  const usdToInr = requireConfirmed(USD_TO_INR, 'USD_TO_INR');
  return { costUsd: usd, costInr: usd * usdToInr };
}
