# @abha/providers

The LLM gateway (T0.4, PRD §8.3) - the **only** place in the monorepo allowed
to import `@anthropic-ai/sdk` (CLAUDE.md rule 4, enforced by an eslint
`no-restricted-imports` rule). Every model call in the app goes through
`createLlmGateway(...).withContext(...)`.

## Usage

```ts
import { createLlmGateway, createDrizzleLedgerWriter, createDrizzleSpendReader, createDefaultPiiGuard, createFileFixtureStore } from '@abha/providers';
import { createClient } from '@abha/db';
import { LLM_FALLBACKS_ENABLED, INFERENCE_GEO } from '@abha/config';
import Anthropic from '@anthropic-ai/sdk';

const db = createClient();
const gateway = createLlmGateway({
  clientFactory: () => new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
  ledger: createDrizzleLedgerWriter(db),
  spendReader: createDrizzleSpendReader(db),
  piiGuard: createDefaultPiiGuard(/* real roster names, from T7.3 */),
  fixtureStore: createFileFixtureStore(),
  clock: () => new Date(),
  providerMode: process.env.PROVIDER_MODE as 'live' | 'record' | 'replay',
  allowOverspend: process.env.ALLOW_OVERSPEND === '1',
  fallbacksEnabled: LLM_FALLBACKS_ENABLED,
  inferenceGeo: INFERENCE_GEO,
}).withContext({ schoolId, agentRunId, agent: 'A1' });

const result = await gateway.complete({ purpose: 'tutor.turn', tier: 'small', system: [...], messages: [...], maxTokens: 500 });
```

### Demo scripts (need a real `ANTHROPIC_API_KEY` + `DATABASE_URL`)

- `pnpm --filter @abha/providers demo:live-agent [topic]` - runs the T10.1
  test agent (`packages/agents`) through one real round trip against the
  live API, with tracing to real Postgres, and prints a PASS/FAIL summary.
  The same check used to verify FR-AGT-01 AC1-AC3 live on 20-21 Dec.
- `pnpm --filter @abha/providers record-fixtures` - regenerates the
  committed fixtures in `fixtures/llm/`.

## How it works

- `llm.ts` - the PRD §8.3 interface, verbatim (`Purpose`, `LlmRequest`,
  `LlmGateway`), not redesigned. `LlmResult<T>` is a discriminated union on
  `ok` - every failure has a typed `kind`, never a thrown exception for an
  expected failure mode, and partially-valid data never appears under
  `ok: true`.
- `request-builder.ts` - converts an `LlmRequest` into the real SDK request:
  resolves the model id via `@abha/config` (never a literal), puts
  `cache_control` on the last system block, builds `output_config` from a
  zod schema via `@abha/contracts`'s `toOutputFormatSchema`, rejects
  assistant prefill, never sets a forced `tool_choice`.
- `stop-reason.ts` / `validate.ts` - checked, in order, before any content is
  trusted: `stop_reason` first (content is never read on `refusal` or
  `max_tokens`), then structured-output validation against the caller's zod
  schema.
- `cost.ts` - `assertPricesConfirmed()` runs pre-flight, before any network
  call, so an UNCONFIRMED price in `@abha/config/prices.ts` blocks the call
  outright rather than silently guessing a cost. `computeCost()` computes
  the real cost afterward from actual usage.
- `budget.ts` - pre-flight spend check (student daily, agent-run, dev daily
  caps from `@abha/config/budgets.ts`) against an offline, character-based
  token estimate - no network `countTokens` call, so replay mode stays
  fully offline. Refuses before any network call; never throws.
- `ledger.ts` - writes/reads `provider_call` (T0.2's cost-ledger table,
  RLS-protected) via `withTenant()`, same pattern as every other
  tenant-scoped table in this codebase. An in-memory implementation backs
  unit tests.
- `pii-guard.ts` - a minimal hook point (Indian-mobile-number regex +
  injectable roster-name list, empty by default), not the full guard - T7.3
  builds the real pseudonymisation/scrubber and extends or replaces this.
- `record-replay.ts` - `PROVIDER_MODE=live|record|replay`. The request hash
  covers tier/system/messages/output-schema/effort/maxTokens (never
  `pseudoId` or a timestamp), computed from the *raw* request before any
  build/PII/budget step runs - so every exit path, including a PII or budget
  refusal, can use the same hash for its ledger row.
- `gateway.ts` - ties it all together: PII guard -> build -> price check ->
  budget check -> replay lookup or live/record call -> stop-reason check ->
  schema validation -> ledger write, for `complete()`, `stream()`, and
  `submitBatch()`/`collectBatch()` (each batch item gets its own ledger row
  at the batch-discounted price).

## Founder decisions baked into this implementation (20 Dec)

- **D1** server-side fallbacks (`fallbacks: 'default'` on Sonnet/Opus):
  default OFF (`LLM_FALLBACKS_ENABLED` in `@abha/config`) until T0.8
  confirms they work on our account.
- **D2** the cache pricing is now confirmed (21 Dec, from Anthropic's
  published prompt-caching docs) - 1.25x base input for a cache write on the
  default 5-minute TTL, $0.01/MTok for Haiku 5.5 cache hits. This was
  UNCONFIRMED when first built, which meant **every** live/record call that
  used caching (any non-empty system block) threw pre-flight - including
  every `packages/agents` harness run, since its loop always sends a
  non-empty system block. See `assertPricesConfirmed` / `prices.ts`.
- **D3** `inference_geo` is `'global'` (`INFERENCE_GEO` in `@abha/config`) -
  no India/APAC option exists from Anthropic yet (OQ-02, still open).
- **D4** `schoolId`/`agentRunId` (needed for the ledger/budget checks, not
  in the fixed §8.3 `LlmRequest`) are threaded in via `.withContext(...)`
  rather than widening the spec'd interface.
- **D5** budget scope stays to the 3 caps already in `budgets.ts` (student
  daily, agent-run, dev daily) - no monthly-cap enforcement here (exists in
  config but its "demo tenant exempt" carve-out isn't buildable yet); lands
  with T0.9.
- **D6** the PII guard ships minimal by design - T7.3 owns the real one.

## Known limitations (accepted for this PoC, not silently hidden)

- **The live smoke test (`test/live/`) ran for real on 21 Dec** once a key
  was available - all 4 tests pass, including a genuine cache hit on the
  caching test. It's also wired into CI (`llm-live-smoke`,
  `workflow_dispatch` only).
- **`scripts/record-llm-fixtures.ts` is still unexercised** - the 2
  committed fixtures in `fixtures/llm/` were generated by directly calling
  `createFileFixtureStore().write()` with hand-crafted, synthetic (never
  real) response data, not by actually recording a live call.
- **Streaming's `message_delta` usage mapping** uses the SDK's
  `MessageDeltaUsage` type (cumulative, nullable `input_tokens`), not the
  final `Usage` type - `mapUsage()` is written to accept either shape
  defensively, but this specific path (a real streamed response's final
  usage numbers) is only exercised by replay fixtures in tests, not a real
  stream.
- **The dev-daily spend cap is scoped per-school under RLS** (`provider_call`
  has `FORCE ROW LEVEL SECURITY`), not truly account-wide across multiple
  schools - an acceptable simplification for this PoC's single-school demo
  tenant.
