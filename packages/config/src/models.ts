/**
 * The ONLY place a Claude model ID string may appear in this repo (CLAUDE.md
 * rule 5, NFR-MAINT-01, ADR-03). Enforced by scripts/check-model-ids.ts in
 * CI - never hardcode these elsewhere. No date suffix (PRD §8.3).
 */

export type ModelTier = 'small' | 'mid' | 'offline';

export const MODEL_IDS = {
  small: 'claude-haiku-5-5',
  mid: 'claude-sonnet-5-5',
  offline: 'claude-opus-5-5',
} as const satisfies Record<ModelTier, string>;

/** Opus is offline-only: never resolved for a per-student-turn call. */
export const OFFLINE_ONLY_TIERS: readonly ModelTier[] = ['offline'];

export function resolveModelId(tier: ModelTier): string {
  return MODEL_IDS[tier];
}
