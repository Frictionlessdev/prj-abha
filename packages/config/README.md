# @abha/config

The single source of truth for model IDs, prices, budgets, router policy, agent
limits, and env flags (T0.5 - PRD §12.2, CLAUDE.md rule 5).

## What lives here, and the one rule that matters

**No Claude model ID string may appear anywhere else in this repo.** `src/models.ts`
is the only place `claude-haiku-5-5`/`claude-sonnet-5-5`/`claude-opus-5-5` are
written. `scripts/check-model-ids.ts` (root) enforces this in CI by scanning the
whole repo and failing if any match turns up outside `packages/config/`.

| File | Holds |
|---|---|
| `env.ts` | `loadEnv()` - validates `DEMO_MODE`/`PROVIDER_MODE` with **no default**; fails loudly (throws, names every problem) rather than guessing |
| `models.ts` | The 3 model IDs, keyed by tier (`small`/`mid`/`offline`) |
| `prices.ts` | Per-MTok USD prices. Anything the PRD doesn't actually state is `UNCONFIRMED` with its source - `requireConfirmed()` throws rather than letting a guessed number slip into the cost ledger |
| `budgets.ts` | §10.3's enforced spend caps (student daily/monthly, global, dev, per-agent-run), in paise |
| `router.ts` | `ROUTER_MAX_MID_SHARE` and the §9.2 escalation triggers |
| `agents.ts` | A1-A4's `{maxSteps, maxInrPaise, timeoutMs}` - the per-run circuit breaker from rule 11 |

## UNCONFIRMED values and their owners

These are placeholders, not guesses - `requireConfirmed()` throws if a caller tries
to use one before it's filled in:

- Haiku cache-read rate, cache-write multiplier (all tiers), Haiku price above
  100K tokens, Sarvam STT/TTS rates — **T0.8** (Day-1 provider check, H-07).

## Explicitly out of scope here

- `economics.ts` (pilot-to-scale bridge numbers) - **T8.6**, needs founder sign-off.
- Per-model rate-limit token buckets - **T0.9**, from T0.8's measured tier limits.
- §10.4 usage-assumption levers - **T8.6**.

## Deployable by design

Nothing in this package validates or connects to anything at import time - `env.ts`'s
`loadEnv()` only runs when a caller invokes it. No app imports this package yet.
