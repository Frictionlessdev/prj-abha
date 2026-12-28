# Abha PoC — build status

Updated at the end of every session (per `docs/CLAUDE-v1.2.md`'s First session checklist
item 4). If a session is interrupted, read this file first to resume with full context.

## How Sprint 1 is being executed

Via the `tooling/crew_team` CrewAI engineering team (Product Manager, Engineering Lead,
Backend/Frontend/DevOps Engineers, Test Engineer). Per `docs/CLAUDE-v1.2.md` rule 14, no
task's implementation runs without explicit founder approval of the Engineering Lead's
plan first. **Mechanical note**: CrewAI's own `human_input: true` gate on `draft_plan`
blocks on a real terminal prompt, which this chat session cannot safely answer on your
behalf without becoming the approver itself. So for now the planning phase
(`product_manager` + `engineering_lead`, run directly via `agent.kickoff()`, bypassing
the Crew/Task `human_input` machinery) is driven here, the plan is relayed to you in
chat, and only once you approve in chat does the implementation phase
(`backend_engineer`/`frontend_engineer`/`devops_engineer`/`test_engineer`) run.

Each agent also calls `plane_comment` on the matching Plane task as it works, so Plane
itself is a second source of truth for progress — check there too if this file is stale.

## Sprint 1 (Plane cycle "Phase 1 - Foundations (-> G1)", due 11 Dec)

### Wave 0 — Design review (prerequisite, before any Story build)

All 13 designs already have their Decision scope/Tradeoffs/Open questions written in
Plane (done earlier this project). This wave is a **human review** of that content, not
crew work — nothing to execute, just confirm each is sound before its Story starts.

| Design | Unblocks | Status |
|---|---|---|
| D0.1 Monorepo & CI design | T0.1 | Not reviewed |
| D0.2 Data layer & contracts design | T0.2, T0.3 | Not reviewed (OQ-03 resolved: AWS RDS via Terraform) |
| D0.3 Provider gateway design | T0.4, T0.4a, T0.5 | Not reviewed (OQ-02 flagged: no India inference region) |
| D0.4 Provider capacity & rate limiting design | T0.8, T0.9 | Not reviewed |
| D0.5 App skeleton & deployment design | T0.6, T0.7 | Not reviewed (AWS + Terraform key decision recorded) |
| D1.1 NCERT ingestion & glossary design | T1.1, T1.2 | Not reviewed |
| D1.2 Concept graph & content review design | T1.3 | Not reviewed (OQ-06 deferred to H-11) |
| D1.4 Content-prep agent A5 design | T1.8 | Not reviewed |
| D2.1 Capture screen & offline queue design | T2.1, T2.8 | Not reviewed |
| D5.1 Tutor agent core & chat UI design | T5.1 | Not reviewed |
| D7.1 Auth & roles design | T7.1 | Not reviewed |
| D9.1 Eval runner framework design | T9.1 | Not reviewed |
| D10.1 Agent harness core design | T10.1 | Not reviewed |

### Wave 1

| Task | Status |
|---|---|
| T0.1 Monorepo scaffold & CI | **Done (10 Dec)** — `pnpm verify` and the real S3 round-trip both genuinely pass (see "Currently executing" below) |

### Wave 2 (after T0.1)

| Task | Status |
|---|---|
| T0.2 DB schema, migrations & RLS | **Done (13 Dec)** — committed, pushed, marked Done in Plane |
| T0.3 Contracts package | **Done (13 Dec)** — committed, pushed, marked Done in Plane |
| T0.5 packages/config | **Functionally complete (15 Dec)** — all tests pass for real; commit pending (see "Currently executing") |

### Wave 3 (after wave 2)

| Task | Status |
|---|---|
| T0.4a Mock gateway & fixture providers | Not started |
| T0.4 LLM provider gateway | **Functionally complete (20 Dec)** — 265/265 unit + 29/29 integration tests pass for real; commit pending (see "Currently executing") |
| T0.6 Apps skeleton | **Functionally complete (28 Dec)** — all 3 apps (`web`/`api`/`worker`) build and run together under a real `pnpm dev`, verified end to end by hand and by 8 Playwright e2e tests. **One half of its Done-when is outstanding and needs the founder**: the real-device PWA install check (`docs/evidence/T0.6-pwa-install.md`, Part 2). See "Currently executing" |
| T5.1 Tutor policy prompt + builder (fixture-first) | Not started |
| T1.1 NCERT PDF ingestion | Science done, Maths deferred by founder decision (see log below) |

### Wave 4 (after wave 3)

| Task | Status |
|---|---|
| T0.7 Deploy to AWS ap-south-1 (Terraform) | Not started |
| T2.1 Capture screen | Not started |
| T7.1 Auth: OTP + demo login | Not started |
| T1.2 Glossary generation & review data | Not started |
| T1.3 Concept graph generation | Not started |
| T1.8 Content-prep agent A5 | Not started |
| T0.8 Day-1 provider check | Not started — blocked on human task H-07 until 2 Dec |
| T9.1 Eval runner framework | Not started |
| T10.1 Agent harness — **critical path, hard deadline 11 Dec (passed)** | **Done (21 Dec)** — FR-AGT-01 AC1–AC3 pass for real, live-call-verified (a real multi-step tool-calling run against Anthropic, traced to Postgres); D2 cache pricing also resolved for real in the process. See "Currently executing" for the correction history - an earlier same-day "Done" was reverted after a test-design flaw was found live-testing, fixed, and re-verified. Committed (`843156d`, `e19824c`, `58aec3c`, `8e823f3`), pushed |

### Wave 5 (after T10.1)

| Task | Status |
|---|---|
| T10.2 `packages/tools`: shared scoped tools | **Done (22 Dec)** — see "Currently executing"; unit (44) + integration (8) tests pass for real against real Postgres (including T1.1's real 189-chunk NCERT data); commit pending |
| T2.8 Input level monitor | Not started |
| T0.9 Gateway rate limiter & degrade policy | Not started |

## Human tasks (H-*, PRD §appendix, also tracked as Plane items)

| Task | Status |
|---|---|
| H-02 NCERT PDFs & curriculum confirmation | **Science half done (17-19 Dec, past the 2 Dec target); Maths half deferred by founder decision (20 Dec), not just outstanding.** Science textbook in hand in **both languages**: English "Curiosity" at `content/ncert/SCI/` and Hindi "Jigyasa" at `content/ncert/SCI/hi/` (13 chapters + front matter each, gitignored), paired by chapter number in `content/ncert/manifest.json` (tracked in git, titles left `null` - extracted by ingestion, never guessed/machine-translated). Having the Hindi PDFs did **not** end up resolving `title_hi`: pdfjs-dist extracts the real "Jigyasa" PDFs as malformed Devanagari on every one of the 13 Science chapters (a legacy font encoding, confirmed real during T1.1, not a bug) - see T1.1's log below for why `chapter.title_hi` went nullable instead. **Maths PDFs and the CBSE 2026-27 curriculum doc: founder decided (20 Dec) not to pursue these now at all** - Maths subject processing is a future extension, picked up only once the rest of the solution is ready, not a task blocked on an external party. No further reminder needed on this until the founder revisits it. In Plane, stays `in_progress`. |

## Currently executing

**T0.4 — packages/providers (LLM gateway).** Next task per CLAUDE.md's prescribed
order (T0.1/T0.2/T0.3/T0.5 done) and the PRD dependency graph - flagged to the
founder that T10.1 (agent harness) depends on this and its hard deadline (11 Dec)
has already passed; T0.4 is now the most-depended-on remaining task (also
unblocks T1.2, T1.3, T9.1, T2.4, T5.2, T5.8, T7.3, T8.4, T0.9).

CrewAI PM + Engineering Lead planning run (same pattern as every prior task).
PM step had real Plane write access this time (posted its own grounding comment,
moved T0.4 to `in_progress` itself) - the "give the crew Plane access" change
from an earlier plan-mode session is live. The Lead step still ran with
`tools=[]` (the `None or empty` flakiness hit on the first attempt with full
tools, same as every previous task), so its plan was never auto-posted - bridged
it to Plane manually, same as always.

Six founder decisions resolved before approval (CLAUDE.md rule 14):
- **D1 server-side fallbacks**: default off until T0.8 confirms they work on our
  account (the task text said enable them; the PM separately flagged T0.8 as the
  actual verification step - the Lead reconciled this by making it a flag, not a
  guess).
- **D2 cache-write price multiplier**: stays UNCONFIRMED. Every cached request
  will correctly `throw` via `requireConfirmed()` until a real figure is
  supplied - this blocks live/record caching specifically, not the plan, not
  replay-mode tests. Founder chose to defer rather than supply a guessed number.
- **D3 `inference_geo`**: `'global'`, explicit in config with an `OQ-02` marker -
  no India/APAC region exists from Anthropic yet, confirmed when founder asked
  what the parameter even does before deciding.
- **D4 `schoolId`/`agentRunId`** (needed for the ledger/budget checks, not in the
  fixed §8.3 `LlmRequest`): a `.withContext()` factory wraps the gateway rather
  than touching the spec'd interface - the Lead's own engineering call, not a
  founder decision with real alternatives.
- **D5 budget scope**: stays to the 3 caps already in `budgets.ts` (student
  daily, agent-run, dev daily) - no new migration for a monthly cap or a
  `routerReason` ledger column in this task; that lands with T0.9.
- **D6 PII-guard hook**: ships with a minimal default (Indian-mobile regex +
  empty injectable roster checker) - T7.3 replaces/extends it, not built in full
  here.

`ANTHROPIC_API_KEY` for the CI live-smoke job: founder will add it later, not
blocking. Delivery in 6 small PRs (types/skeleton -> stop-reason/validate/cost
-> budget/ledger/pii-guard -> record-replay/fixtures -> stream/batch -> CI),
each green on `pnpm verify` independently - chosen specifically so T10.1 can
start coding against the stable `LlmGateway` interface after PR 1 merges,
rather than waiting for all 6.

- **Implementation written directly** (same reasoning as every prior task -
  every decision was already resolved by the approved plan + the 6 founder
  decisions): all of `packages/providers/src/` - `llm.ts` (§8.3 types,
  verbatim), `request-builder.ts`, `stop-reason.ts`, `validate.ts`,
  `cost.ts`, `budget.ts`, `ledger.ts`, `pii-guard.ts`, `record-replay.ts`,
  `gateway.ts` (the orchestrator - one file, not split into separate
  `stream.ts`/`batch.ts` as the plan's file list suggested, since
  `complete`/`stream`/`submitBatch`/`collectBatch` share too much closure
  state - `ctx`, `deps`, `writeLedgerRow`, `runPreflight` - to split
  cleanly; a file-layout call, not a scope change). Verified against the
  real `@anthropic-ai/sdk` v1.23.0 types throughout (installed it and read
  the actual `.d.ts` files for `output_config`/`cache_control`/`fallbacks`/
  batch shapes rather than guessing the API surface).
- **Real bugs found and fixed before they shipped**, each by re-reading the
  Lead's own test spec against what I'd actually built, not just running
  what I'd written: (1) `provider_call` has RLS (`FORCE ROW LEVEL
  SECURITY`) - the first `ledger.ts` draft queried it directly, which
  would have failed against real Postgres; fixed to route every
  read/write through `withTenant()`, and added `schoolId` to every
  `SpendReader` method's signature to make that possible. (2) The pipeline
  only hashed the *built* SDK request, meaning a PII-blocked or
  budget-refused call had no hash to log or replay against; refactored to
  hash the *raw* request up front (tier/system/messages/output-schema/
  effort/maxTokens, excluding `pseudoId`) so every exit path, including a
  refusal before any build step, can log and look up fixtures consistently.
  (3) `collectBatch()` never wrote a ledger row per item at all in the
  first draft, despite the test spec explicitly requiring "each item gets
  its own ledger row at batch pricing" - fixed by carrying each item's
  tier/purpose/pseudoId through `BatchHandle.itemsByCustomId` so
  `collectBatch` can cost and ledger each item independently of
  `submitBatch`'s own call.
- **Generated 2 synthetic fixtures by direct fixture-store writes**, not by
  recording a live call (no API key available this session) - hand-crafted
  tutor.turn and digest.parent scenarios with plausible token counts
  (including `cacheReadInputTokens > 0`, satisfying that specific AC
  structurally even though it's never been exercised against a real
  model). `scripts/record-llm-fixtures.ts` and the live smoke test
  (`test/live/smoke.live.test.ts`, wired into a new `llm-live-smoke` CI
  job gated on `workflow_dispatch` + the `ANTHROPIC_API_KEY` secret) are
  both written and pass an ad-hoc typecheck, but neither has ever actually
  run - flagged clearly in the package README, not silently claimed as
  tested.
- **42 unit tests + 6 integration tests, all green against real Postgres**:
  unit tests (`pnpm --filter @abha/providers test`) cover the request
  builder, stop-reason/validation, cost (including the UNCONFIRMED-price
  pre-flight throw), budget (soft/hard caps, agent-run, dev cap,
  `ALLOW_OVERSPEND` scoping), the PII guard, record/replay hashing, and
  the full gateway pipeline end to end in replay mode (including the
  batch-ledger-row fix above, with its own dedicated test). Integration
  tests (`pnpm test:db`, now runs both `@abha/db` and `@abha/providers`)
  prove the real RLS-protected `provider_call` path: exact row counts and
  field values for a success and for replay_miss/pii_blocked/refusal, the
  student-daily hard cap from real seeded spend (and that a prior day's
  spend correctly doesn't count), the agent-run cap, and that both
  committed fixtures replay successfully and contain no phone-number-shaped
  text.
- **Two real, incidental findings while verifying, both fixed**: the T0.5
  `check-model-ids` scanner correctly flagged the 2 new fixture JSON
  files' `model` field (recorded response data, not hardcoded code) -
  added a narrowly-scoped path exclusion (`packages/providers/fixtures/`,
  not a bare `fixtures` directory-name exclude, since that would have also
  silently hidden `packages/contracts/src/fixtures/`) after confirming the
  distinction with the founder first rather than just editing a DoD gate
  silently. Separately, `pnpm typecheck` had never included
  `@abha/content-ingest` or (now) `@abha/providers` in one spot -
  `@abha/providers` added to the chain.
- **DevOps slice**: an eslint `no-restricted-imports` rule forbidding
  `@anthropic-ai/sdk` outside `packages/providers` - verified for real by
  planting a deliberate violation and confirming `pnpm lint` caught it
  (same proof-the-gate-works pattern as T0.5's `check-model-ids`), then
  removing the violation. `pnpm test:db` (CI's `db-integration` job)
  automatically picks up the new provider integration tests with no CI
  file changes needed, since it already ran the shared root script.
- **Final verification, all genuinely green**: `pnpm verify` - 265/265
  tests across 40 test files, lint/typecheck (now including
  `@abha/providers`)/`check-model-ids` all clean. `pnpm test:db` - 29/29
  integration tests (23 `@abha/db` + 6 `@abha/providers`) against real
  Postgres.
- **Not yet done**: commit, Plane comment, the live smoke test's actual
  first real run (needs a founder-supplied `ANTHROPIC_API_KEY` and D2's
  cache-write multiplier for the caching half of it).

**T10.1 — packages/agents (agent harness, FR-AGT-01).** Critical path; its 11 Dec
deadline had already passed when T0.4 unblocked it. CrewAI PM + Engineering Lead
planning (PM had real Plane write access and posted its own grounding comment on
PRJAB-94 flagging that the task's literal Done-when lists only AC1–AC3, though G1
also wants AC4's full 30-probe red-team run; the Lead hit the familiar `None or
empty` flakiness on its first full-tools attempt, same `tools=[]` mitigation as
every prior task, plan bridged to Plane manually).

- **Real PRD §8.7 "Agent contracts" spec read directly, not approximated**: the
  Lead's own plan explicitly flagged it had no doc access and asked for §8.7
  to be checked before implementation. Found and corrected 3 real discrepancies:
  `AgentTool.access` is a flat 4-value enum (`'read'|'write_own_artifact'|
  'write_flag'|'calls_agent'`, not a guessed 2-value split); `AgentRunContext.
  trigger: {kind:'job'|'turn', ref}` was missing from the Lead's design
  entirely; the field is `AgentTool.input` (not `schema`), and `AgentSpec` also
  has an `output?` field. §8.7 also has two real gaps found nowhere else in the
  PRD: `AgentStreamEvent`'s shape is never defined, and `AgentSpec` has no field
  for how `input: unknown` becomes an initial prompt.
- **Seven founder decisions resolved before approval**: `maxInr` holds paise
  internally despite its name (matches every other money field in this
  codebase, documented as a minor PRD naming inconsistency, not a unit change);
  D1 `LlmRequest.tools`/`toolChoice` added additively in `packages/providers`;
  D2 ~15 synthetic injection probes prove AC4's mechanism here, the full
  30-probe red-team set against a live model is T9.5's job via this task's
  reusable probe-runner; D3 the test agent writes `agent_id='A6'` with a
  distinct test-only version, confined to the test DB; D4 `AgentRuntime.
  stream()` is declared per §8.7 but stubbed `NotImplemented` until T5.2 needs
  it for real; D5 `maxToolResultBytes` added to the existing A1–A4
  `AGENT_LIMITS` entries, no new A6 entry; D6 every stop reason maps onto
  `agent_run.status`/`fallback_reason`, no new `agent_step.kind`, no migration.
- **Manual tool-calling loop, not the SDK's own tool runner**: CLAUDE.md rule 4
  (no `@anthropic-ai/sdk` outside `packages/providers`) directly conflicts with
  §6A.5's own suggestion to use the SDK's native runner - resolved by driving
  the loop in `packages/agents` through repeated `LlmGateway.complete()` calls.
- **Two real bugs found and fixed via test-driven discovery, before anything
  shipped**: (1) UTF-8 byte-boundary truncation (`truncateToolResult`) used
  `Buffer.subarray(0,n).toString('utf-8')`, which inserts a U+FFFD replacement
  character instead of cleanly dropping a slice that lands mid-character -
  fixed by backing off up to 3 bytes until the decode contains no replacement
  character. (2) Step double-counting: tool invocations were incrementing the
  same budget counter enforced against `maxSteps`, so one logical round (model
  call + tool call) consumed 2 steps instead of 1, contradicting §6A.5's literal
  "checked before every model call" - fixed with two separate counters (a
  budget counter incremented only on model calls, a trace-index counter
  incremented on every traced action), which also moved the `'fallback'` vs
  `'error'` distinction (D6) out of the loop and into `runtime.ts`, since only
  the code that actually invokes `spec.fallback()` can tell whether it
  succeeded or threw.
- **Critical, cross-cutting RLS enforcement gap found and fixed**: the new
  tenant-isolation integration test (a different cross-tenant probe than any
  existing test - every prior test relied on WHERE-clause filtering, not an
  actual cross-tenant read) expected 0 rows visible under a different
  `schoolId`, got 4. Root-caused, not assumed: `DATABASE_URL` connects as the
  Postgres superuser, which bypasses RLS unconditionally regardless of `FORCE
  ROW LEVEL SECURITY`; `0001_roles_rls.sql`'s `school_isolation` policies are
  scoped `TO abha_app` specifically; `packages/db`'s `withTenant()` (used by
  every tenant-scoped query since T0.2, including T0.4's `ledger.ts` and this
  task's `trace.ts`) never adopted that role, only set `app.school_id` via
  `set_config`. Founder confirmed the fix scope explicitly: "Fix withTenant()
  now, as part of T10.1." Fixed by adding `set local role abha_app` as the
  first statement inside `withTenant()`'s transaction
  (`packages/db/src/client.ts`) - transaction-local, matches the existing
  `asApp()` helper pattern already correct in `db.int.test.ts`. Verified with
  no regression: the new tenant-isolation test now passes; `packages/agents`'
  full integration suite (3/3), `packages/providers`' integration suite (6/6,
  T0.4's ledger/budget tests), and `packages/db`'s own integration suite
  (23/23) all still pass; full `pnpm verify` (332/332 unit tests) and
  `pnpm test:db` (32/32 integration tests) both green.
- **56 unit tests, all green**: tool registry (including the forbidden-
  student-ID-argument detector proving AC2 statically), scoped binding,
  untrusted-input sanitization + the 15-probe injection runner (AC4's
  mechanism), limits/truncation, the manual loop, fallback mapping, and the
  runtime composition layer (AC1: max-steps and max-₹ overruns are stopped and
  their fallback runs; a refusal routes to `'fallback'` status, not
  `'stopped_budget'`; a fallback that itself throws ends the run as `'error'`
  and rethrows; `stream()` throws `NotImplemented`, not silently returning
  empty output).
- **3 integration tests against real, RLS-protected Postgres** - but see the
  correction directly below before trusting this at face value: **a**
  successful run writes exactly one `agent_run` row and correctly ordered
  model/tool `agent_step` rows; AC3 - the same trajectory, replayed from the
  same fixtures in a second independent run, produces an identical output and
  step sequence; the tenant-isolation test above.

**Correction (20 Dec, found while live-testing with a real API key, requested
separately by the founder after this task was first marked Done):** the AC3
claim above was false when first written, for a real, structural reason, not
a flaky test. `runLoop` unconditionally prepends its own untrusted-data
system preamble to every request, so every agent-harness request has a
non-empty `system` array; the gateway's pre-flight (`assertPricesConfirmed`,
T0.4's D2) treats any non-empty `system` as cache risk and threw on every
single call, because the cache-write-multiplier price was still UNCONFIRMED
for every tier. Every integration-level run - replay or live, any tier - had
therefore been failing at step 0 the entire time. The "successful run" test
masked this by discarding the actual result (`void result;`) and only
checking that an `agent_run`/`agent_step` row existed; the AC3 test masked it
by comparing two runs that both failed identically, which trivially looks
"deterministic." T0.4's own integration tests don't have this problem (they
deliberately send `system: []` to dodge D2) - this was specific to T10.1's
test design never accounting for the harness's own unconditional preamble.
Two further, independent bugs were hiding behind the same D2 block in these
same tests: a hand-written tool-schema literal that didn't match what
`toLlmToolDef` actually puts on the wire, and a `tools` hash parameter that
didn't match the spec's real (empty) tool list in two of the three tests -
both would have caused a silent `replay_miss` fallback even after D2 was
fixed, with the same "looks fine, asserts too little" symptom.

**Resolved for real, not just patched to pass**: D2 confirmed from
Anthropic's own published prompt-caching pricing (read directly, 20 Dec) -
cache writes are 1.25x base input on the default 5-minute TTL (uniform across
tiers; this codebase never requests the 1-hour TTL), Haiku 5.5's cache-hit
rate is $0.01/MTok (the standard 0.1x rate - it doesn't get the newer 0.05x
rate Sonnet/Opus 5.5 get). Supplied to `packages/config/prices.ts`, with
`packages/config/prices.test.ts` and `packages/providers/src/cost.test.ts`
updated to assert the real confirmed behaviour instead of the old UNCONFIRMED
throw. All three `packages/agents` integration tests rewritten to compute the
exact real request hashes (via the harness's own `toLlmToolDef`, never a
hand-written schema again) and assert genuine outcomes (`usedFallback:
false`, exact step sequences, real output) - rerun for real, all green.
`packages/providers`' live smoke test (`test/live/smoke.live.test.ts`) run
for the first time ever with a real `ANTHROPIC_API_KEY`: all 4 tests pass,
including a real cache hit on the caching test (padded past Anthropic's
~1024-token minimum cacheable size) now that D2 is confirmed. Beyond the
test suite: ran the test agent through a real live multi-step tool-calling
round (Haiku calls `get_fact`, gets a result, produces valid structured JSON
output) with tracing to real Postgres - `agent_run.status = 'ok'`, 3
correctly-ordered `agent_step` rows (model → tool → model), a real cache hit
on the second model call (516 cached tokens), cost ledgered at ₹0.01.
Full regression: `pnpm verify` (333/333) and `pnpm test:db` (32/32) both
green throughout.

Plane (PRJAB-94) was reverted from Done back to In Progress when this was
found, with the full correction posted as a comment, pending this fix being
committed and the task re-closed.

- **Still out of this task's scope** (unchanged, not new gaps): AC4's full
  30-probe red-team set against a live model (T9.5, per D2-of-T10.1's own
  decision list) and `stream()`'s real implementation (T5.2, per D4).
- **Committed and pushed** (`843156d`, `e19824c`, `58aec3c`), Plane re-closed
  Done with the full correction history. A fourth commit (`8e823f3`) added a
  permanent, reusable live-agent demo script
  (`pnpm --filter @abha/providers demo:live-agent [topic]`) so this same
  live-run proof can be repeated on demand, not just reconstructed ad hoc.

**T10.2 — packages/tools (shared scoped tools, FR-AGT-01/02/03/04/05's
shared parts).** Next on the PRD's explicitly protected critical path
(`T0.1 → T0.2 → T0.4 → T10.1 → T10.2 → T3.2 → ...`). CrewAI PM + Engineering
Lead planning (same `tools=[]` + continuation pattern as every prior task -
the Lead hit the familiar flakiness on its first attempt).

- **PM and Lead both independently caught the same real spec conflict**:
  `get_student_facts(pseudoId, date)` as literally named in §6A.3 breaks
  rule 12 and this task's own AC2. The Lead also flagged two real undeclared
  data dependencies (`search_glossary` needs T1.2, `get_pacing` needs T1.6)
  on top of the one I'd already found myself before planning.
- **Six founder decisions resolved, all per the Lead's own
  recommendation**: D1 `get_student_facts` deferred to T6.5 entirely, no-arg
  signature; D2 `search_glossary` ships now against a stub
  `GlossarySource`, real source swapped in by T1.2 later; D3 the
  deterministic checkers (`checkNumeric`/`checkAlgebraic`/`checkMcq`/
  `checkUnits`) are plain exported functions A3 calls directly, never
  `AgentTool`s (an `AgentTool` version would let the model supply its own
  expected answer); D4 `get_section_mastery`/`get_lesson_coverage` built now
  as typed query functions (no `CREATE VIEW` migration - a Postgres view
  would need `security_invoker` to not bypass RLS), `get_struggle_clusters`/
  `get_flags` deferred to T6.5; D5 no tool takes a `date` argument, even
  where the PRD literally shows one - date comes from `AgentRunContext`
  like tenant/section/pseudo_id; D6 real tables/real schema, synthetic
  seeded rows for tests, same precedent as T10.1.
- **Two more real gaps found and corrected during my own grounding pass**
  (direct DB queries, not assumed), beyond what the Lead's plan already
  caught: `concept` has 0 real rows today (T1.3 hasn't run) - same class of
  gap as the already-flagged pacing/transcript/mastery tables, just missed
  by the plan; `content_chunk` has no status/approval column at all, so the
  plan's "approved-only content_chunk filtering" wasn't actually
  implementable as written - fixed to read all ingested chunks instead
  (NCERT content was never put behind the same review gate AI-generated
  concepts are), keeping `list_concepts`' real `status='approved'` filter
  where that column genuinely exists. Also corrected a wrong ADR citation
  (ADR-05 is about concept-IDs-as-spine, not an approval gate - the real
  basis is FR-CUR-02 AC2).
- **A real pre-existing gap fixed in T10.1's own static check** (D5): its
  `FORBIDDEN_FIELD_PATTERN` never actually matched a `date` field, despite
  `AgentTool`'s own doc comment already promising it would. Fixed with a
  deliberately case-sensitive, word-boundary-anchored pattern
  (`packages/agents/src/registry.ts`) - a naive case-insensitive
  `/date/i` would also reject ordinary words like "update"/"validate"/
  "candidate", all of which end in the literal substring "date" too;
  confirmed empirically, not assumed.
- **Several real implementation bugs found and fixed via test-driven
  discovery**: `get_section_mastery`'s first draft returned one raw row per
  (student, concept) pair with no aggregation at all - fixed to aggregate
  by `conceptId` (avg score, student count) across the section, never a raw
  per-student row, matching A4's actual job (a class-wide insight, not a
  per-child record). `count(*)::int` cast needed - Postgres returns
  `bigint`, which `node-postgres` returns as a string, not a JS number;
  caught by the integration test asserting `toBe(2)`, not `toBe('2')`. The
  mathjs security hardening (disable `import`/`createUnit` for untrusted
  expression text) first tried disabling `parse` too, which turned out to
  break `symbolicEqual` itself (it calls `parse` internally) - confirmed by
  actually running it. `get_lesson_coverage`'s first draft joined `chapter`
  on `subjectId` alone with no unique key to `lesson`, producing a fan-out
  (every chapter of that subject per lesson) - `lesson` has no `chapterId`
  of its own at all, so this was simplified to report `lesson.status`
  (which already distinguishes not-yet-extracted from extracted/reviewed)
  rather than reaching into the still-empty `lesson_extraction.payload`.
- **44 unit tests**: every tool's input schema (strict, bounds, cross-field
  refinements where JSON Schema can't express them), `buildNcertQuery`'s
  parameterisation (a SQL-injection-shaped string is proven to only ever
  appear as a bound parameter, never in the literal SQL text sent to
  Postgres), the checkers (equivalence/non-equivalence/malformed-input for
  all four), the mathjs sandboxing (`import`/`createUnit` actually throw;
  ordinary evaluation/parsing/`symbolicEqual`/`unit` still work), and the
  static AC2 check over all 7 tools (extended from T10.1's own
  `findForbiddenArgs`).
- **8 integration tests against real, RLS-protected Postgres**: `search_ncert`
  against T1.1's real 189-chunk Science data (a real query for "density"
  finds real chapter 9 content); a cross-tenant isolation test per
  RLS-scoped tool (`get_pacing`, `get_transcript_window`,
  `get_section_mastery`, `get_lesson_coverage` - two independently-seeded
  schools, each only ever sees its own data); `list_concepts` explicitly
  proven to return the *same* global data regardless of which school's
  context calls it (correct behaviour for a table with no `school_id`, not
  a gap); an untrusted-looking transcript segment (`system: ... <script>`)
  proven to come back sanitised (FR-AGT-01 AC4).
- **Full regression, all genuinely green**: `pnpm verify` - 379/379 unit
  tests across 57 files, lint/typecheck (now including `@abha/tools`)/
  `check-model-ids` all clean. `pnpm test:db` - 40/40 integration tests
  (23 `@abha/db` + 6 `@abha/providers` + 3 `@abha/agents` + 8
  `@abha/tools`).
- **Not yet done**: commit, Plane comment. `get_student_facts`/
  `get_struggle_clusters`/`get_flags` (T6.5), the real `GlossarySource`
  (T1.2), and wiring any of these tools into an actual agent (T3.2/T5.11/
  T5.12/T6.5) are explicitly out of this task's scope per the approved
  plan, not silently skipped gaps.

**T0.6 — apps skeleton (`web`/`api`/`worker`).** Chosen over T3.2 after a
real dependency check: the PRD's own simplified critical-path string
(`... → T10.1 → T10.2 → T3.2 → ...`) skips the fact that T3.2 needs T2.4,
which needs T2.3, which needs **T0.6** - never started. T0.6 is also the
single highest-leverage unblocker left (T0.7, T1.4, T2.1/2.2/2.7, T5.3,
T7.1 all list it). CrewAI PM + Engineering Lead planning (same `tools=[]` +
continuation mitigation as every prior task).

- **PM research found real, current facts rather than assuming**: pg-boss's
  `schedule()` needs an explicit `tz` or crons run in UTC (§8.2's IST crons
  would silently be wrong); Next's App Router can generate the web manifest
  itself; `fastify-type-provider-zod` + `@fastify/swagger` is the real
  route to "OpenAPI generated from zod" (§6.3). The PM also independently
  flagged the same Done-when/task-order conflict D2 resolves.
- **Eight founder decisions resolved**: D1 auth split into a permanent
  route-guard half (signed httpOnly cookie, `requireRole`) and a
  throwaway identity half (`POST /dev/session`, DEMO_MODE-only) so T7.1
  replaces only the latter; D2 T0.6's Done-when is met against a real
  production build (automated, in CI) plus a one-time real-device check,
  with the "HTTPS from Mumbai staging" half left to G1/T0.7 (which depends
  on T0.6, so holding T0.6 open for it would deadlock); D3 a real
  `system.heartbeat` job on a real IST cron, proven by a real send→work
  round trip *and* a cross-app `/health` read; D4 OpenAPI generated from
  the real zod schemas; D5 role comes from the session cookie via `GET
  /me`, never a `?role=` param; D5a `school_admin` maps to the teacher
  layout for now; D6 i18n scope limited to the shell's own ~8 strings;
  and a hand-written service worker over next-pwa (unmaintained) or
  Serwist (more than this shell needs).
- **A real blocker found and resolved before implementation**: the Lead's
  OpenAPI library needs zod ≥4.2, but this monorepo pinned zod to exactly
  `4.0.0` in four packages. Verified directly rather than discovering it
  mid-build; founder approved a repo-wide bump to `4.6.7`, done first and
  regression-checked on its own before anything else was written.
- **Real bugs found by actually running the apps, not just testing them**:
  (1) Next's webpack can't resolve the `.js`→`.ts` extension mapping every
  `packages/*` workspace package depends on - fixed with an
  `extensionAlias` in `next.config.ts` rather than making those packages
  drop a convention they genuinely need for tsx/vitest's real Node ESM
  loader. (2) `next dev` reads a bare `PORT`, and `PORT` here belongs to
  apps/api - so `pnpm dev` started both on 3001 and the web app died with
  `EADDRINUSE`; fixed by making web's port explicit (`-p
  ${WEB_PORT:-3000}`). (3) The CDP installability field is
  `installabilityErrors`, not `errors` - caught by writing a throwaway
  probe script against real Chrome instead of trusting the field name.
  (4) Playwright's service-worker check raced its own registration
  (`activating`, not `activated`) - fixed to wait on the real
  `statechange` event.
- **Cross-suite contamination found and fixed honestly**: apps/api's
  `/health` test asserted `lastHeartbeat: null` "before any worker has
  run", but apps/worker's own suite shares the same dev Postgres and
  leaves a real completed heartbeat behind. Rather than delete or weaken
  the proof, the *shape* is asserted here and the *population* is proven
  where it actually belongs - in the worker's own cross-app test.
- **419 unit + 57 integration + 8 Playwright e2e tests, all green.** New
  this task: `@abha/contracts` app schemas (11), apps/api env/guard/
  resolver/SSE (16), apps/worker env/schedule/heartbeat (7), apps/web
  session + both switchers (6); apps/api integration (13: health, the
  full session cookie lifecycle incl. a tampered cookie, request-id echo,
  rate limiting, OpenAPI generated from real zod schemas, Swagger UI
  mounted outside production and 404 in it, SSE framing, and both
  DEMO_MODE-only routes 404-ing when it's off); apps/worker integration
  (4: tz stored as `Asia/Kolkata`, a real send→work round trip, the
  cross-app `/health` proof, graceful stop); Playwright e2e (8: en/hi
  landing, unauthenticated guard, demo role switching, D5a's
  school_admin→teacher mapping, manifest validity, service-worker
  activation, zero Chrome installability errors, offline fallback).
- **Verified by hand, not just by tests**: ran all three apps together
  under the real `pnpm dev` and walked the full path - web's same-origin
  `/api/*` rewrite → apps/api issues a session cookie → a guarded role
  page renders for the right role, redirects for the wrong one, in both
  en and hi - with the worker's live heartbeat visible through `/health`
  the whole time.
- **`pnpm dev` is a real command now**, which is exactly what T0.1/Q4's
  placeholder was waiting for; its T0.1-era test was updated to assert the
  real behaviour instead of the placeholder.
- **Still outstanding (founder)**: the real-device PWA install check -
  `docs/evidence/T0.6-pwa-install.md` Part 2 has the exact steps and a
  table to fill in. It needs a physical ₹6-10k Android phone and a
  temporary HTTPS tunnel; it cannot be automated or faked, and T0.6's
  Done-when is not fully met until it's recorded.
- **Not yet done**: commit, Plane comment.

## T1.1 — completed (archived log)

**T1.1 — NCERT PDF ingestion (Science scope, Maths deferred).** Founder narrowed
scope explicitly: "start with Science... Maths will be added later." Plan approved
after two founder decisions: (1) add a `content_chunk.section_title` column after I
recommended against it (founder overrode, fed back to the Lead agent via a plan-
update delta call) and (2) keep the detected heading duplicated as the first line
of `text` too, not just in the new column.

- **3-PR structure, all real**: PR1 (migration: `ordinal`/`section_title` columns +
  their unique constraints on `chapter`/`content_chunk`), PR2 (the `@abha/content-
  ingest` package itself: pdfjs-dist extraction, layout, title/math/table
  normalisation, chunking, UUIDv5 ids), PR3 (the DB loader + CLI that ties them
  together). Migration generated cleanly via `drizzle-kit generate` with no manual
  journal/snapshot hacking needed this time (unlike T0.2's hand-written RLS
  migration) - proactively caught and fixed T0.2's own `db.int.test.ts` insert,
  which would have broken against the new `NOT NULL ordinal` column.
- **Every layout threshold is empirically derived from the real 13 Science chapters**,
  not guessed: pdfjs-dist text items aren't always in reading order in the raw array
  (a drop-cap "T" can land separated from "extbook"), so lines are rebuilt by
  sorting Y-then-X. Body text is 12pt; headings start above 12.5pt; running
  headers/footers are ≤10pt inside a 90pt margin band; a sub/superscript glyph
  (e.g. the "3" in "cm³") renders as a separate, smaller, ~4pt-baseline-offset item,
  not a literal Unicode character.
- **Real finding that changed the heading-detection design**: NCERT reuses the same
  generic callout-box titles in every chapter ("Probe and ponder", "Think like a
  scientist", "Note") at the same font size as genuine numbered section headings.
  Left unguarded, a callout appearing later in a merged chunk silently overwrote the
  real section's title (confirmed: chapter 9's "9.5 What Is Density?" lost to "How
  do scientists define density?"). Fixed by only trusting a line that starts with
  the chapter's own dotted section numbering (`9.1`, `9.5.2`, ...) as a real section
  boundary.
- **Tables and equations are flagged, not guaranteed**: table reconstruction
  (column-detect from the data rows, which are more reliably aligned than a
  wrapped multi-line header) works cleanly on chapter 9's Table 9.2, but anything
  that doesn't fit that shape is still emitted and flagged `lowConfidence` for the
  manual pass rather than silently trusted. Same spirit for equations: a genuine 2D
  stacked fraction (e.g. "Density = Mass/Volume" as three separately-positioned text
  rows) doesn't linearise correctly - flagged as a possibly-mis-linearised line
  rather than attempting full 2D equation layout, which was judged out of scope for
  this PoC.
- **Hindi title extraction confirmed systemically broken, not a one-off**: every one
  of the 13 real "Jigyasa" PDFs (chapters 1, 3, 6, 7 spot-checked in depth, all 13
  run for real) extracts as malformed Devanagari via pdfjs-dist - a legacy font
  encoding, not a true Unicode text layer. A syntactic well-formedness checker
  (`normalise/devanagari.ts`) catches 12 of 13 outright; the 13th (chapter 6) passes
  the syntactic check but is still semantically wrong on inspection (picked up a
  trailing callout phrase) - confirms the checker's documented limit (syntactic
  only, can't catch "valid Unicode but wrong words").
- **Founder decision: `chapter.title_hi` went nullable instead of requiring an
  override up front.** Originally planned to block a chapter's upsert entirely
  without a human-entered `title_hi_override`; given the override would be needed
  for all 13 chapters with no exceptions, founder chose to relax the schema instead
  (new migration `0003_sharp_kang.sql`) so English-only ingestion isn't blocked -
  Hindi titles backfill later via the manifest override, same mechanism, just no
  longer gating the whole chapter.
- **Real end-to-end run against the real 13 Science chapters** (not synthetic
  fixtures): 189 real chunks inserted across 13 chapters, 1 real `subject` row.
  Re-running is genuinely idempotent - second run reports 0 inserted/updated, 189
  unchanged, same ids both times.
- **Known, accepted gaps** (none silently hidden): chapters 3 and 12's English
  titles fail outright (an infographic-collage opener page breaks the title-window
  heuristic that works on every other chapter); chapters 2/8/9's titles have a
  stray chapter-number digit or a watermark-interrupted gap, same root cause as
  chapter 1's "Investigative 1" label sharing a title line's x-position (later
  found to be a real word in the title, not pure decoration - see below). 42
  unit tests cover the pure-logic modules (ids, devanagari, layout, math, tables,
  chunker, manifest) against synthetic in-memory fixtures; no synthetic PDF files
  were authored for file-level integration tests, since the real 13-chapter run
  already gives stronger, real evidence for AC1/AC2/AC3 than a synthetic fixture
  would.
- **Committed**: `ff3b64f` (migration) and `e3358bc` (`@abha/content-ingest`
  package), both pushed to `main`. Plane comments posted on T1.1 and H-02.
- **Maths deferred by founder decision (20 Dec)**, not just blocked on PDFs
  arriving: Maths subject processing is a future extension, picked up only
  once the rest of the solution is ready. Same pipeline, not a new code path,
  when resumed - no standing reminder needed on this until revisited.
- **H-02's curriculum half confirmed (20 Dec)**: founder provided Manav
  Rachna's own Grade 8 Science academic planning doc (`.docx`, gitignored at
  `content/curriculum-source/SCI/`, same treatment as the NCERT PDFs). It
  contains the complete, authoritative English title for all 13 chapters -
  which directly resolved every English-title gap from the real run above,
  including chapters 3 and 12's outright extraction failures. Added
  `titleEnOverride` to the manifest schema (same pattern as `titleHiOverride`,
  always wins over extraction - confirmed the PDF's own chapter-opener layout
  isn't reliable enough to trust even when extraction "succeeds": chapter 9's
  extracted title was non-null and not flagged low-confidence, yet still
  silently dropped a whole clause). Also resolves the chapter-1 "Investigative
  1" ambiguity noted above: the real title is "Exploring the **Investigative**
  World of Science" - a real word rendered large for emphasis, not a decorative
  watermark as first assumed from the PDF alone. Re-ran the real ingest;
  `chapter.title_en` now correct for all 13 Science chapters in the dev DB,
  verified directly via `psql`. The doc also contains a month-by-chapter pacing
  table - relevant to T1.6, not modelled here. Hindi titles are untouched by
  this (English-only document).
- **Rechecked the Hindi extraction diagnosis on founder request (20 Dec),
  with actual visual confirmation**: rendered `hi/hhcu101.pdf` page 1 to an
  image (`pdftoppm`) and read it directly - genuinely correct, complete
  Hindi "Jigyasa" content, not a wrong/mismatched file. Then tested a second,
  independent extraction engine (poppler's `pdftotext`) against pdfjs-dist:
  both corrupt the same conjuncts/matras in the same pattern (doubled
  half-forms, misplaced anusvara), which rules out "just a pdfjs-dist bug" -
  it's a genuine complex-script-shaping/ToUnicode round-trip limitation in
  how the embedded Kokila font's conjunct glyphs map back to linear Unicode,
  confirmed via `pdffonts`.
- **Founder decision (20 Dec): stop pursuing `chapter.title_hi` altogether**,
  not just defer it. Manav Rachna is English-medium and all terms are taught
  in English - the bilingual chapter-title label isn't needed for this
  school's content. Explicitly scoped as narrow: this does **not** touch the
  PRD's broader Hindi requirements (FR-TUT-01 tutor Hindi/Hinglish replies,
  FR-LOOP-01 + H-09's 10-Hindi-digest teacher-approval gate, FR-CUR-03
  glossary/concept Hindi names) - those are generated by T1.2/T1.3/the
  tutor/digest jobs, not extracted from this PDF, so they're unaffected.
  Removed the Hindi extraction call from `cli.ts` entirely (was producing
  one subtly-wrong stored value - chapter 6 passed the syntactic
  well-formedness check but had picked up a trailing callout phrase) rather
  than leaving inconsistent data; `chapter.title_hi` is now NULL for all 13
  Science chapters, verified via `psql`. The `hi/` PDFs, the Devanagari
  checker, and `titleHiOverride` in the manifest schema are all kept
  working, not removed, for when Hindi tutoring/digest work resumes.

## T0.5 — completed (archived log)

**T0.5 — packages/config.** Plan approved by founder 15 Dec. Founder resolved the
agents.ts scope decision explicitly (include now vs. defer to T10.1) after asking for
the actual purpose of maxSteps/maxInr/timeoutMs first - then asked me to propose
reasoned PoC-tuned default values for the figures the PRD doesn't state (A1/A3/A4
timeoutMs, A3/A4 maxSteps), which became the approved agents.ts values. Plane T0.5
moved to `in_progress` by the Product Manager agent, comment posted with the full
approved-plan summary.

- **PM research again found real, concrete gaps**: the PRD gives no Haiku cache-read
  rate, no cache-write multiplier for any tier, and no Haiku price above 100K tokens;
  Sarvam's actual published STT rate (₹0.47-0.59/min) differs from the PRD's §10.2
  ₹35/h estimate. All encoded as `UNCONFIRMED` in `prices.ts`, never guessed.
- **CrewAI planning**: PM full-tools call succeeded first try; the Lead's first
  attempt (full tools, default settings) hit the familiar `None or empty` flakiness
  with zero tool calls - same mitigation as before (`tools=[]` + `max_tokens=8192`),
  which then succeeded cleanly with no truncation this time.
- **Lead's plan resolved a real PRD/AC conflict**: FR-DEMO-02's prose says
  `PROVIDER_MODE` "defaults to replay", but T0.5's own acceptance criteria require
  loading to fail loudly if it's missing. Resolution: no default in the schema -
  `replay` is declared explicitly in `.env.example` and every environment instead,
  so the operational default is unchanged but never silent.
- **Followed through on T0.3's own stated design constraint**: T0.3's plan said zod
  should be pinned once (in contracts) and every other package should get it through
  contracts rather than declaring a second copy. `packages/contracts/src/index.ts` had
  never actually re-exported the raw `z` namespace though - added `export { z } from
  'zod'` (one line) so `packages/config/src/env.ts` could import it from
  `@abha/contracts` instead of adding its own zod dependency.
- **Implementation written directly** (same reasoning as T0.2/T0.3 - every decision
  was already resolved by the approved plan): `env.ts` (`loadEnv()`, fails loud, no
  silent default), `models.ts` (the only file allowed to contain a model ID string),
  `prices.ts` (`requireConfirmed()` throws on any UNCONFIRMED entry rather than
  silently returning a guess), `budgets.ts` (§10.3 caps in paise), `router.ts`
  (§9.2 escalation triggers), `agents.ts` (A1-A4 limits, `maxInrPaise` always read
  from `budgets.ts`, never duplicated). Plus the DoD gate itself:
  `scripts/check-model-ids.ts`, a repo-wide scanner for model-ID literals outside
  `packages/config/`.
- **Real findings from actually running the scanner against the real repo**, not just
  its own fixture tests: it correctly flagged `tooling/crew_team`'s own
  `agents.yaml`/`AGENTS.md` (the CrewAI engineering-team's own LLM model config -
  meta-tooling that *builds* the app, not the application itself) and its own test
  file's embedded example strings (needed to test the scanner against something).
  Excluded `tooling/` from the scan entirely (same rationale T0.1's eslint config
  already used) and excluded the scanner's own test file by name. Then **deliberately
  planted a real violation outside packages/config and confirmed the scanner actually
  caught it and exited non-zero** before removing the planted file - proof the DoD
  gate works, not just that it currently passes vacuously.
- **`check:model-ids` folded into `pnpm verify` itself** (not just a separate CI
  step) - it's fast, needs no network/DB, and is literally the task's DoD gate, so
  local `pnpm verify` now catches a violation before it's ever pushed.
- **Final verification, all genuinely green**: `pnpm verify` - 167/167 tests across
  24 test files, lint/typecheck clean, `check:model-ids` clean against the real repo.
  The integration test spawns a real Node child process (not an in-process call) and
  confirms `loadEnv()` genuinely fails loud end-to-end, then genuinely succeeds with
  a valid environment.
- **Committed**: `3e3f8f7 T0.5: packages/config - models, prices, budgets, router, agent limits`.

## T0.3 — completed (archived log)

**T0.3 — Contracts package.** Plan approved by founder 13 Dec (2 decisions asked via
AskUserQuestion: proceed now with the strict-zod + lenient-JSON-Schema split rather than
wait for T0.8 to confirm Claude's exact accepted keyword list; invented CBSE-style fixture
content rather than real NCERT chapters). Plane T0.3 moved to `in_progress` by the
Product Manager agent (it has `plane_update_status`/`plane_comment` tools), comment
posted with the full approved-plan summary.

- **PM research mattered concretely this time**: found that Claude's structured-outputs
  API rejects `minimum`/`maximum`/`minLength`/`maxLength`/`multipleOf` and requires
  `additionalProperties: false` on every object - directly shaped the plan's core design
  (D2: strict zod for runtime truth, a separate lenient exporter for the API call).
  Also found zod 4 has a native `z.toJSONSchema()` - no extra library needed for the
  export itself (only `ajv`, added as a dev-only test dependency, to validate against
  the exported schema in the integration test).
- **CrewAI planning calls (PM full-tools, Lead `tools=[]` + `max_tokens=8192`) both
  succeeded first try** - no flakiness this time. The Lead's plan still got cut off
  mid-sentence by the 8192-token cap partway through D2; one continuation call
  (generic version of the T0.2 continuation script, not hardcoded to one task) finished
  it cleanly, ending at a natural stopping point.
- **Implementation written directly (not via the Backend agent)**: every design
  decision was already fully resolved by the approved plan (zod schemas copied verbatim
  from PRD §8.5-8.7, the exact keyword-strip list, source-only package structure matching
  `packages/db`), leaving no further judgment calls worth a CrewAI round-trip - same
  reasoning as T0.2's mechanical schema files, disclosed here for the same transparency.
  `packages/contracts`: 5 schema files (`context`, `extraction`, `plan`, `guardrail`,
  `agent` for the 3 agent hand-off schemas) + an `outputSchemas.ts` registry (the
  explicit, testable boundary for "these six are model outputs, `ContextPacket` never
  is"), `toOutputFormatSchema()` + `strippedKeywords.ts`, 7 fixture files (invented CBSE
  Grade-8 content, one valid + several named-invalid examples each), unit tests per
  schema file, and one integration test proving the two-tier design actually works
  (export -> treat a fixture as a model response -> validate against the lenient JSON
  Schema -> validate again against strict zod -> confirm an out-of-range value passes
  lenient but is caught by zod - the exact gap D2 relies on).
- **Real bugs caught and fixed via actual verification, not guessing**:
  1. Forgot explicit `.js` extensions on relative imports throughout the new package -
     unlike `packages/db` (deliberately overridden to bundler resolution for
     `drizzle-kit`'s sake), `packages/contracts` has no such tool and correctly inherits
     the root's NodeNext resolution, which requires them. Caught by `tsc`.
  2. `ajv`'s CJS default export doesn't type-check as constructable under NodeNext
     interop ("not constructable" from `new Ajv(...)`) - fixed with `createRequire`
     instead of a static import, which sidesteps the interop ambiguity entirely.
  3. `ajv`'s default export only understands JSON Schema draft-07; `z.toJSONSchema()`
     emits draft 2020-12 (`$schema: https://json-schema.org/draft/2020-12/schema`),
     which plain `ajv` doesn't recognise at all ("no schema with key or ref ..."). Fixed
     by requiring `ajv/dist/2020` instead - caught only by actually running the
     integration test, not by typecheck.
  4. Two unused imports (`GuardrailVerdict`, `RevisionPlan`) in the integration test,
     caught by `eslint`.
- **Added a self-referencing `exports` field** to `packages/contracts/package.json` so
  the integration test can import `@abha/contracts` by package name - as a real external
  consumer eventually will - from inside the package's own test suite, since no other
  package genuinely needs these schemas yet (no apps exist; `packages/db` has no natural
  tie to them). This is the practical reading of the DoD's "imported by at least one
  other package in a test" until T0.4/T0.4a gives it a real external consumer -
  flagged explicitly rather than silently claimed as fully literal compliance.
- **Final verification, all genuinely green**: `pnpm verify` - 132/132 tests across 16
  test files, lint and typecheck (now including `@abha/contracts`) clean.
- **Not yet done**: commit referencing T0.3 (DoD's last line) - nothing from this task
  is committed yet. T0.3 stays `in_progress` in Plane until that commit exists.

## T0.2 — completed (archived log)

**T0.2 — DB schema, migrations & RLS.** Plan approved by founder 13 Dec (2 decisions
asked via AskUserQuestion: add the 5 non-§7 columns now rather than defer; give `school`
its own self-row RLS policy rather than leave it fully open). Plane T0.2 moved to
`in_progress`, comment posted with the full approved-plan summary.

- **CrewAI flakiness recurred, much worse than T0.1**: the Engineering Lead's planning
  call hit `Invalid response from LLM call - None or empty` on the very first LLM
  response (zero tool calls) with `tools=[]` + a custom `LLM(..., max_tokens=8192)`
  object. Switching the Backend Engineer's first real implementation call back to a
  plain model-string `llm=` (no explicit `LLM(...)` object) did **not** fix it either -
  the exact same large, multi-file "write 14 files" message failed identically 5/5
  times, always on the first LLM response, never after a tool-call error. A trivial
  one-line message with the same tools succeeded immediately. Conclusion: this specific
  CrewAI 1.14.4 version appears to choke specifically on large/complex first-turn
  messages when real tools are attached, not on tool-call errors as originally
  theorized from T0.1. **Mitigation that worked**: break the Backend Engineer's work
  into much smaller sub-chunks (2-3 files per call, sometimes 1), which succeeded
  reliably every time tried.
- **Lead's plan** (`/tmp` output not used this time - saved under the session's
  scratchpad dir, not persisted beyond the session; full text relayed to the founder in
  chat and summarized in the Plane comment) - key design: `school_id` direct on every
  tenant table (no join-based RLS), composite FKs `(parent_id, school_id) REFERENCES
  parent(id, school_id)` for cross-table integrity, `abha_app` role
  `NOLOGIN NOSUPERUSER NOBYPASSRLS` with `FORCE ROW LEVEL SECURITY` everywhere (closes a
  real gap the Product Manager's web research caught: table owners/superusers silently
  bypass RLS unless forced), fails-closed policies, `consent_record` append-only via
  both revoked grants and a trigger. School-level RLS only in T0.2; role-level
  (parent-sees-only-their-child, sibling switch) deferred to T7.4.
- **Backend Engineer wrote `enums.ts` successfully** (one sub-chunk): 18 pgEnums, every
  value not given by the plan/PRD explicitly marked `INVENTED` in-file with reasoning
  (e.g. `lesson_source` adds `recorded`/`pacing_default` alongside the required
  `teacher_confirmed`; `question_type`/`difficulty`/`bloom`/`status` are new judgment
  calls since the PRD only gestures at them). Full invented-value list is in the Plane
  comment history and in `packages/db/src/schema/enums.ts`'s own comments.
- **The remaining schema files were written directly by me (Claude), not the crew**:
  purely mechanical translation of the already-fully-specified 35-table list into
  Drizzle syntax, no further judgment calls, after the agent round-trip overhead proved
  too costly per file. Disclosed here for transparency, consistent with the direct-edit
  pattern used for trivial T0.1 fixes - this was a much larger direct-write than those,
  so flagging it clearly: `tables.ts`, `schema/{tenancy,calendar,capture,content,
  learning,reporting,ops,index}.ts`, `schema/schema.test.ts`, `src/index.ts`.
- **Real bugs caught and fixed via actual verification** (not just typecheck):
  1. `drizzle-orm`'s `.generatedAlwaysAs()` takes 1 argument in the installed version,
     not 2 (I'd guessed a `{ mode: 'stored' }` second arg that doesn't exist) - caught
     by `tsc`.
  2. The classification test's `is(v, PgTable)` type predicate didn't narrow correctly
     against the schema module's actual union type - caught by `tsc`; fixed with an
     `instanceof` check + cast instead.
  3. **drizzle-kit's schema loader can't resolve NodeNext-style explicit `.js` imports
     back to sibling `.ts` files** (its loader is CJS-`require`-based, unlike
     vitest/tsx's ESM-aware resolvers, which handled the same imports fine) - caught by
     actually running `drizzle-kit generate`, not by typecheck. Fixed by overriding
     `packages/db/tsconfig.json` to `module: ESNext` / `moduleResolution: Bundler` (this
     package only) and dropping the `.js` extensions from its internal relative imports.
  4. **The `tsv` generated column was typed as plain `text`, not `tsvector`** - Postgres
     accepted the migration SQL right up until `CREATE INDEX ... USING gin (tsv)`, which
     failed with "data type text has no default operator class for access method gin".
     Caught by actually applying the generated migration to real Postgres, not by
     typecheck or `drizzle-kit generate` itself. Fixed with a `customType` tsvector
     column builder.
  5. Root `vitest.config.ts`/`tsconfig.json` never looked at `packages/*` at all (T0.1
     only wired `scripts/`/`tests/`, since no package existed yet) - the approved T0.2
     plan explicitly requires its unit tests to be "part of `pnpm verify`", so this was
     a required fix, not scope creep: added `packages/**/src/**/*.test.ts` to vitest's
     include, and `pnpm --filter @abha/db typecheck` to root `typecheck`.
- **Verified for real, end to end, inside the actual devcontainer**: `pnpm verify`
  (lint/typecheck/test) is green - 68/68 tests across the repo. `drizzle-kit generate`
  produces exactly 35 tables with the composite FKs and CHECK constraints matching the
  plan. The generated migration SQL applies cleanly to a freshly wiped real Postgres.
  Manually inserted a valid `concept.id` (accepted) and an invalid one (correctly
  rejected by the CHECK constraint). Manually inserted a `content_chunk` row and
  confirmed the generated `tsv` column populates and `@@ to_tsquery(...)` full-text
  search actually matches. Database wiped back to empty afterward (manual psql testing,
  not yet via a real `migrate.ts` runner).
- **Anthropic billing blocker recurred mid-task** (same `credit balance too low` error
  as the very start of Sprint 1) - hit on the first retry of the RLS migration call,
  zero files touched, reported to the founder, who topped up and said to retry.
- **`0001_roles_rls.sql` (Backend Engineer agent, one file, `max_tokens=16000`)**:
  needed 16000 tokens, not the 4096 default - the file is long (27 tables × grants +
  policies) and got cut off mid-tool-call at the default, which surfaced as a pydantic
  "content field required" error on `write_repo_file`, not as the `None or empty`
  bug. Once sized correctly it succeeded first try. Real design: `abha_app` role
  (`NOLOGIN NOSUPERUSER NOBYPASSRLS`), `FORCE ROW LEVEL SECURITY` + a `school_isolation`
  policy on every tenant table (looped via `DO $$ ... FOREACH ... EXECUTE format(...)`),
  a separate `self_row` policy on `school`, `consent_record` blocked at both the grant
  layer and a `BEFORE UPDATE OR DELETE` trigger. The agent flagged a real gap itself:
  the hand-written migration wasn't registered in `migrations/meta/_journal.json`, so
  `pnpm db:migrate` would have silently skipped it - fixed directly (added the journal
  entry and a matching `0001_snapshot.json`, chained via `prevId` to `0000`'s `id`).
- **`client.ts`/`migrate.ts`/`seed.ts` written directly** (mechanical, fully specified
  by the approved plan): lazy pool, `withTenant()` setting `app.school_id`/`user_id`/
  `role` via transaction-local `set_config`, rejecting a missing/non-UUID `schoolId`
  before touching the DB; `migrate.ts`/`seed.ts` both exit 1 with no connection attempt
  when `DATABASE_URL` is unset. Root `db:migrate`/`db:seed` swapped from T0.1's
  placeholders to the real commands; `placeholder.ts`'s owner map and its test updated
  to match (4 placeholders left, not 6).
- **Full unit + integration test suite written and run for real**: `migrations.test.ts`
  (text-level check that `0001` covers every tenant table), `client.test.ts`
  (`withTenant` validation, mocked), `migrate.test.ts`/`seed.test.ts` (missing-
  `DATABASE_URL` guard, no mocking needed since that branch never constructs a Pool),
  plus the full **I1-I22 integration suite** (`packages/db/test/integration/db.int.test.ts`)
  against real Postgres via a new `pnpm test:db` - needed its own
  `vitest.integration.config.ts` since the root config's `include` deliberately only
  matches `src/**/*.test.ts` (so integration tests can never run under plain
  `pnpm verify`, per Q2). **3 real bugs found and fixed by actually running it**, not
  typecheck: two tests used a `randomUUID()` placeholder for a composite-FK column
  instead of a real fixture row (correctly rejected by the FK, not by what the test
  meant to prove); one test needed a `chapter` fixture that was never seeded. All 23
  pass now, repeatably (ran 3x in a row with clean teardown each time) - the teardown
  itself needed `ALTER TABLE consent_record DISABLE TRIGGER ...` since the append-only
  trigger (correctly) also blocks the owner's cleanup `DELETE`.
- **DevOps's `db-integration` CI job added directly** (mechanical, fully specified by
  the plan): Postgres service container (`POSTGRES_HOST_AUTH_METHOD=trust`), migrate
  twice (idempotency), seed, `pnpm test:db`, then a drift check (`drizzle-kit generate`
  must produce no diff). Also fixed a stale comment in `ci.yml` left over from T0.1's
  SSO→access-key propagation (missed that file at the time - it still said "AWS SSO
  session").
- **`packages/db/README.md` written**: how to migrate locally, the full RLS model in
  prose, pointers to `tables.ts` and `0001_roles_rls.sql`.
- **Final verification, all genuinely green**: `pnpm verify` (79/79 unit tests, lint +
  typecheck clean), `pnpm test:db` (23/23 integration tests against real Postgres, run
  3x to confirm clean repeatable teardown), and `drizzle-kit generate` reports "No
  schema changes, nothing to migrate" (zero drift between the schema and the committed
  migrations).
- **Everything the approved plan asked for is done.** The only remaining Done-when item
  is "commit references T0.2" - nothing from this task has been committed yet. T0.2
  stays `in_progress` in Plane until that commit exists.

## T0.1 — completed (archived log)

**T0.1 — Monorepo scaffold & CI.** Billing resolved; planning phase actually ran.

- `product_manager` (`gather_requirement_context`) **completed successfully**: set
  T0.1 to `in_progress` in Plane, posted its findings as a Plane comment, and surfaced
  two real outside facts that affect the Done-when check (see "Founder decisions
  needed" below — D1/D2 come from this). Full output saved at
  `/tmp/t01_planning_output.txt` (lines 3592-3616) if this session is lost.
- `engineering_lead` (`draft_plan`) **ran twice, both times cut off by its iteration
  budget before finishing** (it kept re-reading the full PRD/CLAUDE.md from scratch
  instead of relying on the Product Manager's notes). The second attempt got further:
  it produced 7 explicit founder decisions (D1-D7) and a mostly-complete "DevOps
  engineer: owns all of T0.1" breakdown, but was cut off mid-sentence before writing
  the Testing section. **Not yet re-run to completion** - next session should retry
  `engineering_lead` with an explicit instruction to reuse the Product Manager's notes
  instead of re-reading the full docs (this was identified as the fix but not
  confirmed working yet). See chat for the full decision table and partial plan text,
  or `/tmp/t01_lead_retry.txt` if still present.
- **No code has been written.** `backend_engineer`/`frontend_engineer`/`devops_engineer`
  have not run. Nothing under `apps/`/`packages/`/`infra/` exists yet.
- **All 8 founder decisions on T0.1 are now RESOLVED (10 Dec)** - D1-D8, see Plane's
  T0.1 description for the full consolidated text (also mirrored into
  `docs/Abha-PRD-v1.2.md`'s §12.2 T0.1 row and `docs/CLAUDE-v1.2.md`'s v1.3 "Always
  deployable" rule, both updated to say `pnpm verify` instead of `pnpm ci`):
  - **D1**: check script renamed `verify` (`pnpm ci` is a reserved pnpm command).
  - **D2**: AWS S3 (`ap-south-1`), not MinIO, for local dev.
  - **D3**: `prepare` script wires `scripts/git-hooks/commit-msg` automatically.
  - **D4**: placeholder `db:migrate`/`db:seed`/`e2e`/`eval`/`demo:reset` scripts exit
    non-zero naming the task that actually implements them (T0.2/T8.2/T9.1).
  - **D5**: no CI secret scan in T0.1 (separate scope, NFR-SEC-01).
  - **D6**: CI provider is GitHub Actions.
  - **D7**: `docker-compose.yml` lives at the repo root.
  - **D8 (added 10 Dec)**: the system must be developable via **VS Code Dev
    Containers** - the founder runs Docker locally (confirmed: Docker 29.7.2, Docker
    Compose v5.5.0, VS Code 1.138.0 all present on this machine) and works inside the
    container, not on the bare host. Scope: `.devcontainer/devcontainer.json` plus a
    new minimal `app` service in `docker-compose.yml` (Node 22, pnpm, workspace
    mounted, same compose network as `postgres`), and a `docs/DEV_CONTAINER.md`
    documenting the setup/usage steps, written once implemented.
  - Still open, non-blocking for T0.1 itself: which AWS bucket for local dev and how
    `.env` gets credentials - that's wiring for whichever task actually writes the S3
    client code, not the monorepo scaffold.
- **Third planning pass run (10 Dec), with all 8 decisions pre-supplied.** Got much
  further than the first two attempts but **still cut off by `max_iter=15`** midway
  through the Backend engineer section, after fully completing a detailed DevOps
  section (root `package.json` scripts incl. `verify`/`prepare`/`s3:check`,
  `pnpm-workspace.yaml`, `turbo.json`, `docker-compose.yml` with `postgres` + a new
  `app` service for the dev container, `.devcontainer/devcontainer.json` +
  `Dockerfile`, `.github/workflows/ci.yml` with `verify` and `compose` jobs,
  `.env.example`, `docs/DEV_CONTAINER.md`, a minimal root `README.md`). Full output
  at `/tmp/t01_lead_final.txt`.
- **The Lead also caught 2 more stale MinIO mentions** beyond the one already fixed
  (`docs/CLAUDE-v1.2.md`'s Stack section, `docs/Abha-PRD-v1.2.md` §6.3's "Local dev"
  row) - both fixed directly (10 Dec), no need to route through an engineer for a doc
  wording fix.
- **3 new founder questions from this pass** (asked in chat, not yet answered):
  - **Q1**: dev S3 bucket name + how local dev authenticates. Lead proposes an AWS SSO
    profile mounted read-only into the dev container (`~/.aws`), no long-lived keys in
    `.env`.
  - **Q2**: should the S3 round-trip check run in CI? Lead proposes no (would need a
    new AWS secret/OIDC role, out of T0.1 scope like D5) - run locally only, CI prints
    a skip reason.
  - **Q4**: `pnpm dev` isn't one of the D4 placeholders but would quietly no-op with no
    apps yet. Lead proposes making it a loud placeholder naming T0.6 too.
- **Q1/Q2/Q4 answered (10 Dec)**: Q1 real bucket is `prj-abha-s3-dev`
  (`arn:aws:s3:::prj-abha-s3-dev`, ap-south-1), confirmed by the founder; auth via an
  AWS SSO profile mounted read-only (`~/.aws`) into the dev container - **profile name
  still a placeholder (`abha-dev`), swap for the real one when known**; Q2 no, S3 check
  stays local-only, not in CI; Q4 yes, `pnpm dev` becomes a loud placeholder too,
  naming T0.6.
- **Continuation run (10 Dec, cheap - zero tool calls, ~8 iterations) produced the
  Backend/Frontend/Testing sections.** This worked far better than re-running the whole
  plan from scratch: fed the Lead its own already-completed DevOps section plus the
  Q1/Q2/Q4 resolutions, asked only for what was missing. Backend section is detailed
  and genuinely rigorous (`scripts/placeholder.ts` and `scripts/s3-check.ts` as pure,
  unit-testable functions with the AWS SDK mocked via `aws-sdk-client-mock` - no real
  network calls in unit tests). Frontend correctly says "nothing for T0.1" (no
  `apps/web` yet). Full output at `/tmp/t01_lead_continuation.txt`.
- **One real gap caught and closed directly (not re-run)**: every row in the Testing
  table came back labeled "Unit" - none "Integration", even though the v1.3 rule
  requires both and the DevOps section's own CI design already describes an
  integration surface (the `compose` job: bring Postgres up for real, verify it, tear
  down). Added one explicit "Integration" row pointing at that CI job rather than
  spending a 5th LLM call chasing the last sentence of an already-complete answer.
- **Founder approved (10 Dec) - implementation is underway.** Real files are now being
  written to the repo (first actual code of the project).
  - **`devops_engineer` COMPLETE**: 15 files (`package.json` skeleton, `pnpm-workspace.yaml`,
    `turbo.json`, `.nvmrc`, `apps/.gitkeep`, `packages/.gitkeep`, `docker-compose.yml`
    [`postgres` + `app` dev-container service, no MinIO], `.devcontainer/devcontainer.json`
    + `Dockerfile`, `.github/workflows/ci.yml` [`verify` + `compose` jobs],
    `.env.example`, `docs/DEV_CONTAINER.md`, `README.md`). Plane comment posted. Flagged
    (correctly) that it couldn't verify `pnpm`/lockfile/Terraform since those need
    Backend's files or are out of scope.
  - **`backend_engineer` COMPLETE** on the 3rd attempt (see "CrewAI flakiness" note
    below): `tsconfig.base.json`, `tsconfig.json`, `eslint.config.js`, `.prettierrc`,
    `.prettierignore`, `vitest.config.ts`, `scripts/placeholder.ts`,
    `scripts/s3-check.ts`. Both scripts export pure, testable functions with the AWS
    SDK isolated behind them. Correctly deferred the test files to Test Engineer. It
    caught a real bug itself: `eslint.config.js`/`vitest.config.ts` use ESM syntax,
    needing `"type": "module"` in `package.json` - **I added that directly** (package.json
    is otherwise untouched from DevOps's version plus the devDependency merge below).
  - **`package.json`'s `packageManager`/`devDependencies` merge was done directly by me**,
    not by an agent: pinned `pnpm@12.28.0` (the real latest, correcting DevOps's blind
    guess of `10.11.0`) and added the 12 devDependencies Backend's plan called for. This
    was a trivial mechanical JSON merge with zero engineering judgment, done to save a
    costly agent call after repeated CrewAI failures on this exact step (see below) -
    disclosed here for full transparency.
  - **`frontend_engineer` COMPLETE**, clean no-op as expected: "nothing for this task -
    apps/web does not exist yet", Plane comment posted, no files touched.
  - **CrewAI 1.14.4 flakiness encountered repeatedly**: `Invalid response from LLM call -
    None or empty` hit 3 times during this session (once on the Engineering Lead's first
    planning attempt, twice on Backend's first two implementation attempts) - sometimes
    right after a tool-call error, sometimes with zero errors at all. Looks like a genuine
    bug in this CrewAI version's native-Anthropic multi-tool-call handling, not something
    traceable to my prompts or tools. Mitigation that worked: retry with a smaller,
    more deterministic scope per call (fewer parallel tool calls, less exploration,
    pre-supplied context instead of re-derivation).
  - **Real environment facts discovered**: this host has **no `pnpm` installed at all**
    and the active `node` is v24 (not the pinned `>=22 <23`) - expected and fine, since
    verification is meant to happen inside the `node:22-bookworm` devcontainer image, not
    on the bare host.
- **`test_engineer` (`test_and_verify`) COMPLETE**: wrote `scripts/placeholder.test.ts`,
  `scripts/s3-check.test.ts`, `tests/repo-config.test.ts`, then actually ran things inside
  the real `node:22-bookworm` devcontainer (not mocked). Found **2 genuine failures**,
  correctly left T0.1 `in_progress` rather than marking it done:
  1. `docker compose run --rm app pnpm i` failed with `ERR_PNPM_IGNORED_BUILDS` (pnpm
     blocking `esbuild`'s install script).
  2. `docker compose run --rm app pnpm verify` failed at the `lint` step: `eslint.config.js`'s
     `ignores` didn't exclude `tooling/**`/`**/.venv/**`, so ESLint scanned a bundled
     Python-venv JS file under `tooling/crew_team/.venv`.
  Postgres compose integration check passed.
- **AWS auth reversed from SSO profile to access keys (10 Dec) - founder's own direct edit**,
  overriding the Q1/D8 plan above. The founder edited `docker-compose.yml` themselves
  (outside any agent or tool) to drop the `~/.aws:ro` mount and `AWS_PROFILE` env var in
  favour of `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` passthrough from `.env`, specifically
  to get real AWS connectivity working. I propagated this consistently by hand (no agent
  call needed - mechanical, low-risk edits) across every file that assumed SSO:
  - `.env.example` - `AWS_PROFILE=abha-dev` → empty `AWS_ACCESS_KEY_ID=`/`AWS_SECRET_ACCESS_KEY=`
    placeholders.
  - `scripts/s3-check.ts` - dropped `profile` from `S3CheckConfig`/`readConfig`; now requires
    `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`; `describeAwsError`'s SSO-expiry branch replaced
    with an invalid-access-key branch (`InvalidAccessKeyId`/`SignatureDoesNotMatch`/etc.); fixed
    `createS3Client` comment and the success message.
  - `scripts/s3-check.test.ts` - `GOOD_ENV`/`CONFIG`/missing-var cases updated; SSO-expiry test
    cases converted to invalid-access-key cases.
  - `tests/repo-config.test.ts` - `.env.example` shape assertion updated; the test
    `'app service authenticates via the mounted SSO profile...'` rewritten as
    `'...via long-lived AWS access keys from the environment (Q1, revised)'`, asserting the
    opposite of before (keys passed through, no `.aws:ro` mount, no `AWS_PROFILE`).
  - `docs/DEV_CONTAINER.md` - Prerequisites and Troubleshooting rewritten for access-key setup,
    no more SSO-login steps.
- **Both real Test Engineer failures fixed and re-verified (10 Dec)**:
  1. `pnpm-workspace.yaml` needed `allowBuilds: { esbuild: true }` - **note**: pnpm
     12.28.0 silently ignores a `pnpm.onlyBuiltDependencies` key in `package.json` *and*
     an `onlyBuiltDependencies` key in `pnpm-workspace.yaml` (that was my first, wrong,
     fix); the actual current setting name is `allowBuilds`, discovered by running
     `pnpm approve-builds esbuild` once and letting pnpm itself rewrite the config file.
  2. `eslint.config.js`'s `ignores` extended with `**/.venv/**` and `tooling/**`.
  - Also found and fixed in the same pass: a false-positive test
    (`tests/repo-config.test.ts`'s "no MinIO" check matched the word "MinIO" inside
    `docker-compose.yml`'s own explanatory D2 comment, not an actual service) - narrowed
    to `/image:\s*minio/i`; and one stale `eslint-disable-next-line no-console` in
    `scripts/s3-check.ts` that ESLint flagged as unused (the rule isn't even enabled) -
    removed.
- **Full verification, genuinely green, inside the real devcontainer (10 Dec)**:
  - `docker compose run --rm app pnpm i` - clean.
  - `docker compose run --rm app pnpm verify` (lint → typecheck → test) - 0 errors,
    0 warnings, 50/50 tests passing.
  - `docker compose run --rm app psql ... -c "select 1"` against the `postgres` service -
    passes (integration check).
  - `docker compose run --rm app pnpm s3:check` **against the real `prj-abha-s3-dev`
    bucket, with the founder's real access keys already in their gitignored `.env`** -
    passes: real put/get/delete round trip in `ap-south-1`.
  - **T0.1's Done-when check is now genuinely satisfied.** Marked `done` in Plane.
- **Next**: start Wave 2 (T0.2 DB schema/migrations/RLS, T0.3 contracts package, T0.5
  packages/config) via the same plan-then-approve-then-build-then-verify pattern, one
  task at a time.

## Risk register rows owned by CC (PRD §15.2)

None tracked yet — add here as they come up during Sprint 1 execution.
