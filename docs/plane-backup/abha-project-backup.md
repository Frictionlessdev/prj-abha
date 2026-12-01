# Abha Plane Project Backup

Project **prj-abha** (`PRJAB`), full Epic -> Feature -> Design -> Story -> Task tree, exported 2026-11-30.

---

## WS0 - Foundations & Contracts

**Type:** Epic | **Priority:** urgent

**Mission:** Lay the shared ground every other workstream builds on - monorepo, DB schema, contracts, provider gateway, config, and deployment - so lanes B, E, F, I and J can start in parallel by Wed 2 Dec.

**In scope ([PoC]):** NFR-MAINT-01, NFR-SEC-01, FR-ADM-01, NFR-CAP-01. Tasks T0.1-T0.9 (incl. T0.4a).

**Explicitly out of scope:** none - WS0 has no [FULL] items.

**Can start:** Day 1 (no dependencies).

**Done when (epic-level):** Gate G1 passes - PWA installs on a budget Android phone over HTTPS from Mumbai staging; gateway works in both live and replay modes; agent harness passes FR-AGT-01 incl. AC4; docs/provider-check.md committed; packages/contracts frozen (R-10).

---

### F0.1 - Monorepo & CI scaffold

**Type:** Feature | **Priority:** urgent

pnpm + Turborepo monorepo, TS strict, lint/typecheck/test CI, docker compose (Postgres + MinIO). Contains: T0.1.

---

#### D0.1 - Monorepo & CI design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** repo layout (apps/*, packages/* per PRD SS6.4), package boundaries and which packages may depend on which, CI pipeline stages (lint, typecheck, test), docker-compose services (Postgres, MinIO) and their local dev wiring.

**Tradeoffs considered:** none major - layout and stack are already fixed by ADR-08 (one TypeScript codebase, mobile web first, no native app) and PRD SS6.3/6.4. This design just confirms the exact folder tree and CI stage order before T0.1 starts, so no lane invents its own structure later.

**Open questions:** none.

**Exit criterion:**
```
Scenario: Design is ready for implementation to start
  Given this design lists the full apps/* and packages/* tree and the CI stage order
  And no open question remains
  When the design is marked done
  Then T0.1 unblocks
```

**Blocks:** T0.1 - Monorepo scaffold & CI

---

#### T0.1 - Monorepo scaffold & CI

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** pnpm + Turborepo monorepo, TS strict, ESLint/Prettier/Vitest, CI (lint/typecheck/test), docker compose with Postgres + MinIO.

**Requirement refs:** NFR-MAINT-01.

**Acceptance criteria (BDD):**
```
Scenario: CI passes on an empty app set
  Given a freshly scaffolded monorepo with no app code yet
  When `pnpm ci` runs (lint, typecheck, test)
  Then it exits green

Scenario: Local services start
  Given docker-compose.yml defines postgres and minio
  When `docker compose up -d` runs
  Then both services report healthy
```
**Definition of done:**
- pnpm ci green on an empty app set- docker compose up works- Commit references T0.1

**Blocks:** T0.6 - Apps skeleton (web, api, worker); T0.3 - Contracts package (zod schemas, DTOs, fixtures); T0.2 - DB schema, migrations & RLS; T0.5 - packages/config (models, prices, budgets, flags)
**Blocked by:** D0.1 - Monorepo & CI design

---

### F0.2 - Data layer & contracts

**Type:** Feature | **Priority:** urgent

Drizzle schema for PRD SS7 with RLS, plus packages/contracts zod schemas and fixtures. Contains: T0.2, T0.3.

---

#### D0.2 - Data layer & contracts design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** Drizzle schema for every table in PRD SS7, the RLS policy pattern (per school_id, per role), the zod schema shapes in packages/contracts matching SS8.5-8.6 (ContextPacket, LessonExtraction, RevisionPlan, GuardrailVerdict), the JSON-schema export mechanism for output_config.format, and the fixture-generation approach that T0.4a's mock providers will consume.

**Tradeoffs considered:** RLS enforced at the Postgres level (chosen) vs. app-level checks only - PRD mandates DB-level RLS ("every tenant table has school_id and an RLS policy", CLAUDE.md rule 7/coding conventions) because auth/consent/RLS must not depend on model or app-layer behaviour (CLAUDE.md rule 12).

**Open questions:** OQ-03 (RDS vs Supabase Mumbai) is explicitly deferred to the founder at T0.7, not here - this design only requires that the code stay plain Postgres + Drizzle so either choice works later.

**Exit criterion:**
```
Scenario: Design is ready for implementation to start
  Given this design lists every table's columns, its RLS policy, and every contracts schema's shape
  And OQ-03 is explicitly logged as deferred, not silently decided
  When the design is marked done
  Then T0.2 and T0.3 unblock
```

**Blocks:** T0.3 - Contracts package (zod schemas, DTOs, fixtures); T0.2 - DB schema, migrations & RLS

---

#### T0.2 - DB schema, migrations & RLS

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** packages/db - Drizzle schema for PRD SS7, migrations, RLS policies, seed runner.

**Requirement refs:** FR-IDC-05, NFR-PRIV-04.

**Acceptance criteria (BDD):**
```
Scenario: Migrations apply cleanly
  Given an empty Postgres instance from docker compose
  When `pnpm db:migrate` runs
  Then every table in PRD SS7 exists with the right columns, and re-running migrate is a no-op

Scenario: RLS skeleton proves per-school isolation
  Given two schools' rows seeded in a tenant table
  When a DB session scoped to school A queries that table
  Then it returns only school A's rows
```
**Definition of done:**
- Migrations apply; RLS test skeleton runs and passes- Runs inside docker compose end to end- Commit references T0.2

**Blocks:** T0.6 - Apps skeleton (web, api, worker); T10.1 - Agent harness; T7.4 - RLS cross-access test suite; T1.1 - NCERT PDF ingestion; T8.1 - Synthetic class generator; T0.4 - LLM provider gateway
**Blocked by:** D0.2 - Data layer & contracts design; T0.1 - Monorepo scaffold & CI

---

#### T0.3 - Contracts package (zod schemas, DTOs, fixtures)

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** packages/contracts - zod schemas per PRD SS8.5-8.6, API DTOs, JSON-schema export for output_config.format, one fixture per schema.

**Requirement refs:** PRD SS8.5, SS8.6, NFR-MAINT-01.

**Acceptance criteria (BDD):**
```
Scenario: Every contract has a valid fixture
  Given each zod schema in packages/contracts (ContextPacket, LessonExtraction, RevisionPlan, GuardrailVerdict, GradeResult, DigestFacts, SectionInsights)
  When its paired fixture is parsed against the schema
  Then it validates with no errors

Scenario: JSON Schema export matches the zod shape
  Given a zod schema exported for output_config.format
  When the JSON Schema is generated
  Then it accepts the same fixture that the zod schema accepts
```
**Definition of done:**
- Fixtures validate; types exported and imported by at least one other package in a test- Commit references T0.3

**Blocks:** T5.1 - Tutor policy prompt + builder; T0.4a - Mock gateway & fixture providers; T4.1 - Mastery model + attempts API; T0.4 - LLM provider gateway
**Blocked by:** D0.2 - Data layer & contracts design; T0.1 - Monorepo scaffold & CI

---

### F0.3 - Provider Gateway (LLM / ASR / TTS)

**Type:** Feature | **Priority:** urgent

One gateway (packages/providers) that every model/ASR/TTS call goes through - owns caching, structured-output validation, refusal handling, budgets, the cost ledger, and record/replay. No other package may import @anthropic-ai/sdk or call Sarvam directly (CLAUDE.md rule 4). Contains: T0.4a, T0.4, T0.5.

---

#### D0.3 - Provider gateway design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope - must be settled before any implementation story starts:**
- LlmGateway interface shape (complete, stream, submitBatch, collectBatch) per PRD SS8.3 - confirm no deviation needed- AsrProvider / TtsProvider interfaces per SS8.4, and the SarvamAsr / FileAsr / ReplayAsr implementation boundary- Tier-to-model ID resolution path (small/mid/offline -> packages/config) - model strings must never appear outside this file (CLAUDE.md rule 5)- Prompt caching order and cache_control placement (SS9.3: static policy -> section context -> student context)- Record/replay keying scheme (hash of request) and where PROVIDER_MODE branches- Cost ledger write path (provider_call row shape) and where budget checks (FR-TUT-11, NFR-COST-01) sit relative to the model call
**Tradeoffs already decided by the PRD (cite, do not re-litigate):**
- Messages API loop in our own Mumbai service for A1-A4, Managed Agents only for A5 (ADR-10) - Managed Agents bills session runtime and adds a hop.- Structured outputs instead of forced tool_choice - forced choice 400s on Sonnet 5.5 / Opus 5.5.- PII guard lives in the gateway (refuses any request containing a roster name/phone), not in individual agents - agents never hold authority (CLAUDE.md rule 12).
**Open questions (flag, do not guess):** OQ-02 - no India inference region exists today for Claude. Default until the founder says otherwise: PoC sends pseudonymous text to the global API and relies on ADR-07 pseudonymisation. This design does not change that default - it records that the gateway has no geo-routing logic to add.

**Exit criterion:**
```
Scenario: Design is ready for implementation to start
  Given this design lists every public method of LlmGateway, AsrProvider and TtsProvider
  And every open question above is either answered or explicitly deferred with a founder decision
  When the design is marked done
  Then T0.4a, T0.4 and T0.5 unblock
```

**Blocks:** T0.5 - packages/config (models, prices, budgets, flags); T0.4a - Mock gateway & fixture providers; T0.4 - LLM provider gateway

---

#### T0.4a - Mock gateway & fixture providers

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** Mock LLM/ASR/TTS providers that return contract-valid fixtures with zero network calls, so lanes B, E and I can start on mocks by Wed 2 Dec while packages/contracts is frozen (R-10).

**Requirement refs:** R-10, FR-DEMO-02.

**Acceptance criteria (BDD):**
```
Scenario: Mock LLM gateway returns contract-valid fixtures
  Given PROVIDER_MODE=replay and no network access
  When any packages/contracts request shape is sent to the mock LlmGateway
  Then the response validates against that request's outputSchema

Scenario: Mock ASR/TTS providers are usable without network
  Given a ReplayAsr / mock TTS call in a test
  When invoked
  Then it returns a fixture-shaped TranscriptResult / audio handle with zero network calls

Scenario: Downstream lanes are unblocked by Wed 2 Dec
  Given packages/contracts is frozen and these mocks are merged
  When a lane B/E/I test imports the mock providers
  Then it runs end to end with no live credentials
```
**Definition of done:**
- Lanes B, E and I can run their own tests against these mocks with no network- Commit references T0.4a

**Blocked by:** T0.3 - Contracts package (zod schemas, DTOs, fixtures); D0.3 - Provider gateway design

---

#### T0.4 - LLM provider gateway

**Type:** Story | **Size:** L | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** Build the real Claude SDK-backed gateway behind LlmGateway - streaming, batch, structured outputs, caching, refusal handling, cost ledger, budgets, record/replay.

**Requirement refs:** PRD SS8.3, FR-ADM-01, NFR-COST-01, FR-TUT-11, FR-DEMO-02.

**Acceptance criteria (BDD):**
```
Scenario: Structured output is validated in replay mode with no network call
  Given PROVIDER_MODE=replay and a recorded fixture exists for the request hash
  When complete() is called with an outputSchema
  Then the result validates against the schema and no network request is made

Scenario: Live smoke test confirms each configured model responds
  Given PROVIDER_MODE=live and valid API credentials
  When one smoke request is sent per model (Haiku 5.5, Sonnet 5.5, Opus 5.5)
  Then each returns a response within its configured maxTokens

Scenario: Prompt caching is verified, not assumed
  Given two requests sharing an identical static+section-context prefix
  When both are sent through complete()
  Then the second response's usage.cache_read_input_tokens is greater than 0

Scenario: Development spend cap blocks further live calls
  Given today's live-call spend has reached packages/config/budgets.ts's dev cap (Rs 1,500)
  When another live request is made without ALLOW_OVERSPEND=1
  Then the gateway refuses the call before hitting the network and logs the refusal reason

Scenario: A request containing a roster name is refused outright
  Given a request's text contains a string matching a roster first/last name
  When complete() or stream() is called
  Then the gateway refuses before any provider call and the refusal is logged, not silently dropped
```
**Definition of done:**
- Unit tests green in replay mode for every scenario above- One live-mode smoke test per model recorded and passing- cache_read_input_tokens > 0 asserted in a caching test- Runs inside docker compose up end to end, not just in isolated unit tests- Commit references T0.4

**Blocks:** T10.1 - Agent harness; T8.4 - Cost panel + eval scorecard screen; T2.4 - ASR via Sarvam; T7.3 - Pseudonymisation + runtime PII guard; T1.3 - Concept graph generation; T5.2 - A1 chat API with SSE streaming; T9.1 - Eval runner framework; T0.9 - Gateway rate limiter & degrade policy
**Blocked by:** T0.3 - Contracts package (zod schemas, DTOs, fixtures); T0.2 - DB schema, migrations & RLS; D0.3 - Provider gateway design

---

##### T0.4-a - Implement complete()/stream()

**Type:** Task | **Priority:** high

Structured outputs, stop_reason handling (refusal, max_tokens), SSE streaming for tutor turns.

**DoD:** unit tests cover the refusal and max_tokens paths.

---

##### T0.4-b - Implement submitBatch()/collectBatch()

**Type:** Task | **Priority:** high

Message Batches API, keyed by custom_id, results handled in any order.

**DoD:** batch round-trip test with out-of-order mock results.

---

##### T0.4-c - Prompt caching

**Type:** Task | **Priority:** high

cache_control breakpoint placement per SS9.3 order; byte-identical prefix test across two students.

**DoD:** cache_read_input_tokens test passes.

---

##### T0.4-d - Cost ledger writer

**Type:** Task | **Priority:** high

provider_call row per call, USD/INR priced from packages/config/prices.ts.

**DoD:** row written and priced correctly for a Haiku call and a Sonnet call.

---

##### T0.4-e - Budget + PII-guard enforcement

**Type:** Task | **Priority:** high

Per-student, global, and dev-spend caps; roster-name/phone refusal before network.

**DoD:** both refusal scenarios from T0.4's acceptance criteria pass.

---

##### T0.4-f - Record/replay by request hash

**Type:** Task | **Priority:** high

PROVIDER_MODE=replay|record|live branching.

**DoD:** replay test needs zero network (verified by disabling network in the test).

---

#### T0.5 - packages/config (models, prices, budgets, flags)

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** env schema, model IDs, prices, budgets, router config, feature flags (DEMO_MODE, PROVIDER_MODE) - the single source of truth every other package reads from.

**Requirement refs:** CLAUDE.md rule 5, NFR-MAINT-01.

**Acceptance criteria (BDD):**
```
Scenario: No model string appears outside packages/config
  Given the full repo source
  When a grep/lint rule scans for the literal model ID strings (claude-haiku-5-5, claude-sonnet-5-5, claude-opus-5-5)
  Then every match is inside packages/config

Scenario: Feature flags resolve from env with no silent default
  Given DEMO_MODE and PROVIDER_MODE environment variables
  When packages/config loads
  Then both are typed and validated by the env schema, and loading fails loudly if either is missing or invalid
```
**Definition of done:**
- All model IDs referenced only from this package (enforced by a lint rule or grep test in CI)- Commit references T0.5

**Blocked by:** T0.1 - Monorepo scaffold & CI; D0.3 - Provider gateway design

---

### F0.4 - Provider capacity & rate limiting

**Type:** Feature | **Priority:** urgent

Day-1 provider check against the real Anthropic/Sarvam accounts (model IDs, feature smoke tests, rate-limit tiers) and the gateway's token-bucket rate limiter + degrade policy built from those numbers (NFR-CAP-01). Contains: T0.8, T0.9.

---

#### D0.4 - Provider capacity & rate limiting design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** the Day-1 provider-check procedure (models.retrieve per model, smoke tests for structured outputs/adaptive thinking/caching/Batch API/streaming/vision/server-side fallbacks, reading tier rate limits, a Sarvam limits + test call, the NFR-CAP-01 peak-demand calculation for 40 concurrent students at 1 turn/20s); the token-bucket rate limiter shape (per-model), the 429 backoff policy, and the 2s-max-wait-then-degrade rule (Sonnet to Haiku, guardrail never skipped).

**Tradeoffs considered:** queue-and-wait vs. immediate-degrade - already decided by NFR-CAP-01: wait at most 2s, then degrade. Not re-opened here.

**Open questions:** the actual rate-limit numbers are unknown until T0.8 runs against the live account - this design can only specify the mechanism and the degrade policy, not the thresholds, until T0.8's report lands. That is expected, not a blocker.

**Exit criterion:**
```
Scenario: Design is ready for implementation to start
  Given this design lists the exact provider-check steps T0.8 must run and the rate-limiter's degrade mechanism
  And the dependency on T0.8's measured numbers is explicitly called out, not assumed
  When the design is marked done
  Then T0.8 and T0.9 unblock
```

**Blocks:** T0.8 - Day-1 provider check; T0.9 - Gateway rate limiter & degrade policy

---

#### T0.8 - Day-1 provider check

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** models.retrieve for each configured model; smoke tests for structured outputs, adaptive thinking + effort, prompt caching, Batch API, streaming, vision, server-side fallbacks; read tier rate limits (Anthropic + Sarvam) and a Sarvam test call; peak-demand calculation -> docs/provider-check.md.

**Requirement refs:** NFR-CAP-01.

**Acceptance criteria (BDD):**
```
Scenario: Every configured model is verified on the account
  Given the three model IDs in packages/config
  When models.retrieve is called for each
  Then each resolves, and structured outputs/adaptive thinking/caching/Batch/streaming/vision/server-side fallbacks are each smoke-tested once

Scenario: Rate limits and peak demand are recorded with a workaround for any gap
  Given the account's tier limits and the 40-concurrent-student peak-demand calculation
  When docs/provider-check.md is written
  Then it states each limit against 2x the calculated peak, and names a workaround for any feature that failed
```
**Definition of done:**
- Report committed by Wed 2 Dec- Any failed feature has a noted workaround- Commit references T0.8
<em>Note: also gated by human task H-07 (Anthropic billing / rate-limit tier setup) - tracked once Epic "H - Human & Founder Dependencies" exists.</em>

**Blocks:** T0.9 - Gateway rate limiter & degrade policy
**Blocked by:** H-07 - Anthropic/Sarvam billing & rate-limit tier; D0.4 - Provider capacity & rate limiting design

---

#### T0.9 - Gateway rate limiter & degrade policy

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** per-model token buckets from config, 429 backoff, 2s max wait, degrade policy (Sonnet -> Haiku, guardrail never skipped), metrics.

**Requirement refs:** NFR-CAP-01.

**Acceptance criteria (BDD):**
```
Scenario: Degrade policy holds under a 40-concurrent burst
  Given per-model token buckets sized from T0.8's measured limits
  When a 40-concurrent-session burst runs for 5 minutes
  Then requests wait at most 2s, then degrade Sonnet to Haiku, with 0 user-visible errors and the guardrail never skipped
```
**Definition of done:**
- Burst test (PRD SS11.8) passes on staging- Commit references T0.9

**Blocked by:** T0.8 - Day-1 provider check; D0.4 - Provider capacity & rate limiting design; T0.4 - LLM provider gateway

---

### F0.5 - App skeleton & deployment

**Type:** Feature | **Priority:** high

apps/web, apps/api, apps/worker skeletons (Next.js PWA, Fastify, pg-boss) and the AWS ap-south-1 deployment (EC2/ECS, RDS or Supabase, S3, Caddy TLS, secrets, Sentry, CloudWatch). Contains: T0.6, T0.7.

---

#### D0.5 - App skeleton & deployment design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** apps/web, apps/api, apps/worker skeleton boundaries; role-based layouts (student/parent/teacher/operator) in one Next.js app; Fastify auth middleware shape; pg-boss job/cron registration pattern (IST timezone); AWS ap-south-1 deployment topology (EC2/ECS Fargate, RDS or Supabase, S3, Caddy TLS, secrets, Sentry, CloudWatch).

**Tradeoffs considered:** EC2 vs. ECS Fargate - PRD leaves this as an operational choice ("one small EC2 (or ECS Fargate)"), not blocking; RDS vs. Supabase is OQ-03, explicitly deferred to the founder at T0.7 per PRD.

**Open questions:** OQ-03 - default until answered: code uses plain Postgres + Drizzle so either works; the decision does not block building T0.6 or T0.7.

**Exit criterion:**
```
Scenario: Design is ready for implementation to start
  Given this design lists the apps/* skeleton boundaries and the deployment topology options
  And OQ-03 is logged as deferred to the founder rather than guessed
  When the design is marked done
  Then T0.6 and T0.7 unblock
```

**Blocks:** T0.6 - Apps skeleton (web, api, worker); T0.7 - Deploy to AWS ap-south-1

---

#### T0.6 - Apps skeleton (web, api, worker)

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** high

**Summary:** Next.js PWA shell (i18n en/hi, role layouts), Fastify API (auth middleware, OpenAPI), worker (pg-boss, cron, IST timezone).

**Requirement refs:** ADR-08, NFR-PERF-03, NFR-A11Y-01.

**Acceptance criteria (BDD):**
```
Scenario: PWA installs on a budget Android phone
  Given the Next.js PWA shell is deployed and reachable over HTTPS
  When a Rs 6-10k Android phone visits the URL and the browser offers "Add to Home Screen"
  Then it installs and opens as a standalone app

Scenario: Role-based layout renders for each role
  Given a logged-in session with role student/parent/teacher/operator
  When the app loads
  Then it renders that role's layout only, never another role's
```
**Definition of done:**
- Hello-world PWA installs on a budget Android phone (feeds Gate G1)- Commit references T0.6

**Blocks:** T2.3 - VAD trim job; T0.7 - Deploy to AWS ap-south-1; T2.1 - Capture screen; T7.1 - Auth: OTP + demo login, sessions, roles
**Blocked by:** D0.5 - App skeleton & deployment design; T0.2 - DB schema, migrations & RLS; T0.1 - Monorepo scaffold & CI

---

#### T0.7 - Deploy to AWS ap-south-1

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** high

**Summary:** EC2/ECS, RDS or Supabase Mumbai, S3, Caddy TLS, secrets, Sentry, CloudWatch; deploy script.

**Requirement refs:** ADR-01, NFR-PRIV-01, NFR-SEC-01.

**Acceptance criteria (BDD):**
```
Scenario: Staging is reachable over HTTPS from Mumbai
  Given the deploy script has run against ap-south-1
  When a client requests the staging URL
  Then it responds over HTTPS with a valid cert and no plaintext HTTP fallback

Scenario: Data-flow diagram documents residency
  Given docs/ in the repo
  When the data-flow doc is opened
  Then it shows every stored-data path staying inside ap-south-1, matching NFR-PRIV-01
```
**Definition of done:**
- Staging URL live over HTTPS- Data-flow doc committed in docs/- Commit references T0.7

**Blocked by:** T0.6 - Apps skeleton (web, api, worker); D0.5 - App skeleton & deployment design

---

## H - Human & Founder Dependencies

**Type:** Epic | **Priority:** urgent

**Mission:** Track the human/founder-owned actions (hardware, hiring, legal, content approvals, business decisions) that the PRD requires but that Claude Code cannot execute itself - so dependent engineering Stories are never silently blocked. Per CLAUDE.md: "Human tasks H-01...H-10 are the founder's; remind them when a dependent task is blocked."

**In scope:** H-01 through H-13 (PRD SS12.2 "H" row, owners in SS15.2 risk register: F=founder, T=teacher, L=lawyer).

**Explicitly out of scope:** none of these are built in code - this epic exists purely for tracking and reminding, never for execution by an agent.

**Can start:** Day 1 - several are already time-critical (H-01 hardware order is due Mon 30 Nov 2026).

**Done when (epic-level):** every H-item is marked done by its "needed by" date, or the founder has explicitly accepted a slip and adjusted downstream scope (e.g. via the R-11 cut rule where applicable).

---

### H-01 - Order hardware (lapel mics, phones)

**Type:** Task | **Labels:** owner/founder | **Priority:** urgent

**Owner:** Founder. **Needed by:** ordered Mon 30 Nov 2026; in hand 7 Dec 2026.

**Summary:** Order two different wireless lapel mic models (R-15), the classroom phone, and 2 budget demo phones.

**Blocks:** T2.1/T2.8 real-device testing; mock-lesson recording (H-03).
```
Scenario: Hardware is in hand before capture testing starts
  Given two different lapel mic models, the classroom phone and 2 budget phones are ordered by Mon 30 Nov 2026
  When they arrive
  Then they are in hand by 7 Dec 2026, unblocking real-device testing for T2.1/T2.8
```
**DoD:** marked done with the actual arrival date; any slip is flagged to the founder naming T2.1/T2.8/H-03 as blocked.

---

### H-02 - NCERT PDFs & curriculum confirmation

**Type:** Task | **Labels:** owner/founder | **Priority:** urgent

**Owner:** Founder. **Needed by:** 2 Dec 2026.

**Summary:** Download NCERT Class 8 Maths & Science PDFs + CBSE 2026-27 curriculum; confirm the book list.

**Blocks:** T1.1 (NCERT ingestion).
```
Scenario: Source PDFs are available before ingestion starts
  Given the NCERT Class 8 Maths and Science PDFs and the CBSE 2026-27 curriculum are downloaded and the book list confirmed
  When T1.1 (NCERT ingestion) starts
  Then it has a definitive source set with page references, not a placeholder
```
**DoD:** marked done with the actual date; any slip is flagged to the founder naming T1.1 as blocked.

**Blocks:** T1.1 - NCERT PDF ingestion

---

### H-03 - Hire teacher & record mock lessons

**Type:** Task | **Labels:** owner/teacher, owner/founder | **Priority:** high

**Owner:** Founder + teacher. **Needed by:** lessons 7-18 Dec 2026 (before winter break).

**Summary:** Hire a Grade 8 teacher; record 12-15 mock lessons (~40 min each) following the pacing plan (FR-DATA-01).

**Blocks:** T2.4 (ASR transcribe job needs real classroom audio).
```
Scenario: Mock lesson audio exists before the ASR pipeline is validated end to end
  Given the teacher is hired and records 12-15 x 40-minute lessons with the lapel mic, 7-18 Dec 2026
  When T2.4's transcribe job runs against this audio
  Then it processes real classroom audio, not only synthetic fixtures
```
**DoD:** marked done with lesson count and dates recorded; any shortfall below 8 lessons by 15 Dec triggers the founder fallback (4 lessons from NCERT scripts) per R-14.

**Blocks:** T2.4 - ASR via Sarvam

---

### H-04 - Gold transcripts & extraction labels

**Type:** Task | **Labels:** owner/freelancer, owner/teacher | **Priority:** high

**Owner:** Teacher/freelancer. **Needed by:** 24 Dec 2026.

**Summary:** Produce 60-90 minutes of hand-corrected gold transcripts and extraction labels for all mock lessons (FR-DATA-02).

**Blocks:** T3.4 (extraction tuning until the FR-EXT-02 gate is met), T9.2/T9.3 (ASR and extraction eval suites).
```
Scenario: Extraction accuracy can be measured, not guessed
  Given 60-90 minutes of hand-corrected gold transcripts and concept/homework labels exist by 24 Dec 2026
  When T3.4 and the T9.2/T9.3 eval suites run
  Then they report real recall/precision numbers against labelled ground truth
```
**DoD:** marked done; a miss here triggers the R-11 cut rule check on 24 Dec (Gate G2).

**Blocks:** T3.4 - Tune extraction until FR-EXT-02 gate met; T9.3 - Extraction suite + traceability suite; T9.2 - ASR suite (WER-norm, MER)

---

### H-05 - Consent text, privacy notice & DPA legal review

**Type:** Task | **Labels:** owner/lawyer, owner/founder | **Priority:** high

**Owner:** Founder + lawyer. **Needed by:** 8 Jan 2027.

**Summary:** Consent text, privacy notice and DPA reviewed by a lawyer; v1.2 must disclose AI processing outside India of de-identified lesson text and cropped notebook images (R-05).

**Blocks:** T7.2 (consent ledger activation gate).
```
Scenario: The consent ledger uses lawyer-approved text, not a draft
  Given the lawyer has reviewed and signed off the consent text, privacy notice and DPA, including the cross-border AI-processing disclosure
  When T7.2's activation gate goes live
  Then every consent record stores that approved text version, never a placeholder
```
**DoD:** marked done with the approved consent_version string recorded; any slip is flagged to the founder naming T7.2 as blocked.

**Blocks:** T7.2 - Guardian links, consent ledger, activation gate

---

### H-06 - SMS DLT / WhatsApp Business registration

**Type:** Task | **Labels:** owner/founder | **Priority:** high

**Owner:** Founder. **Needed by:** 15 Dec 2026 (only if T6.4 or live OTP ships).

**Summary:** SMS DLT registration and/or WhatsApp Business template approval, needed only if the WhatsApp/SMS stretch item (T6.4) or live OTP is used.

**Blocks:** T6.4 (PoC-stretch), live OTP login.
```
Scenario: Live OTP or WhatsApp delivery is possible if the stretch item survives
  Given DLT registration and WhatsApp Business templates are approved by 15 Dec 2026
  When T6.4 or live OTP is attempted
  Then the provider accepts the message instead of rejecting an unregistered template
```
**DoD:** marked done or explicitly marked "not needed" if T6.4 is cut and DEMO_MODE password login + in-app digests are used instead (R-16 default).

**Blocks:** T6.4 - WhatsApp/SMS digest delivery

---

### H-07 - Anthropic/Sarvam billing & rate-limit tier

**Type:** Task | **Labels:** owner/founder | **Priority:** urgent

**Owner:** Founder. **Needed by:** 2 Dec 2026.

**Summary:** Set up Anthropic API billing and check the org's rate-limit tier (buy a deposit or higher tier if T0.8 says so); confirm Sarvam pricing and limits; confirm the Claude plan.

**Blocks:** T0.8 (Day-1 provider check needs a funded, tiered account to check against).
```
Scenario: T0.8's provider check runs against a real, funded account
  Given Anthropic billing is set up with a rate-limit tier adequate for the NFR-CAP-01 peak-demand calculation, and Sarvam pricing/limits are confirmed
  When T0.8 runs models.retrieve and the smoke tests
  Then it checks real account limits, not a placeholder assumption
```
**DoD:** marked done with the confirmed tier recorded; blocks T0.8 until closed (real dependency wired).

**Blocks:** T0.8 - Day-1 provider check

---

### H-08 - Notebook photo set (hard subset)

**Type:** Task | **Labels:** owner/teacher | **Priority:** high

**Owner:** Teacher. **Needed by:** 31 Dec 2026.

**Summary:** Notebook photo set (adult-written, >=40% deliberately hard, two different hands) per FR-DATA-05.

**Blocks:** T9.6 (vision suite clean/hard split), T5.6/T5.13 testing.
```
Scenario: The vision eval has a real clean/hard split to report against
  Given 40-50 notebook photos exist by 31 Dec 2026, with >=40% deliberately hard (crossed-out steps, cramped margins, pencil, angle, low light, two hands)
  When T9.6 runs
  Then it reports clean and hard first-wrong-step accuracy separately, not one optimistic number
```
**DoD:** marked done with the clean/hard photo counts recorded.

**Blocks:** T9.6 - Vision suite with clean/hard split

---

### H-09 - Teacher content approval (4 demo chapters)

**Type:** Task | **Labels:** owner/teacher | **Priority:** high

**Owner:** Teacher. **Needed by:** rolling, done by 15 Jan 2027.

**Summary:** Teacher approval scoped to the 4 demo chapters: all concepts, >=20% of questions, the maths lexicon, and 10 Hindi digest samples (R-12).

**Blocks:** demo-tenant readiness (T8.2); FR-CUR-02 AC2 / FR-CUR-05 AC3 ("only status=approved concepts/questions are used at runtime").
```
Scenario: Only teacher-approved content reaches the demo tenant
  Given the teacher has approved all concepts and >=20% of questions for the 4 demo chapters, the maths lexicon, and 10 Hindi digest samples, by 15 Jan 2027
  When the demo tenant (T8.2) is seeded
  Then it contains only status=approved content, never a draft
```
**DoD:** marked done with the approved item counts recorded.

---

### H-10 - Pitch deck, pricing & bridge-numbers sign-off

**Type:** Task | **Labels:** owner/founder | **Priority:** high

**Owner:** Founder. **Needed by:** bridge numbers 15 Jan 2027; deck 22 Jan 2027.

**Summary:** Pitch deck, pilot proposal, pricing, DPDP pack; sign off the pilot-to-scale bridge numbers (FR-ADM-07).

**Blocks:** T8.6 AC3 (founder sign-off on the pilot-to-scale bridge view).
```
Scenario: The cost-bridge view shown in the demo is founder-approved, not provisional
  Given the founder has signed off the pilot-to-scale bridge numbers by 15 Jan 2027, and the deck/pilot proposal/DPDP pack are finished by 22 Jan 2027
  When demo step D8 shows the cost panel
  Then every number on screen is already approved, not flagged provisional
```
**DoD:** marked done with sign-off date recorded for both milestones.

**Blocks:** T8.6 - Pilot-to-scale bridge view

---

### H-11 - Confirm book list & lock demo chapters

**Type:** Task | **Labels:** owner/teacher, owner/founder | **Priority:** urgent

**Owner:** Founder + teacher. **Needed by:** Fri 4 Dec 2026.

**Summary:** Confirm the MRIS Grade 8 book list (OQ-01) and lock the 4 demo chapters (2 Maths + 2 Science) with the teacher (OQ-06).

**Blocks:** T1.3/T1.5 (content generation needs to know which chapters matter), T1.6 (pacing plan).
```
Scenario: Content generation targets the right chapters from day one
  Given the MRIS Grade 8 book list is confirmed and the 2 Maths + 2 Science demo chapters are locked with the teacher by 4 Dec 2026
  When T1.3/T1.5 generate the concept graph and question bank
  Then they prioritise exactly those 4 chapters, not a guess
```
**DoD:** marked done with the 4 locked chapter names recorded.

**Blocks:** T1.5 - Question bank generation; T1.6 - Pacing plan & timetable CSV import; T1.3 - Concept graph generation

---

### H-12 - Dedicated 5G hotspot for rehearsal

**Type:** Task | **Labels:** owner/founder | **Priority:** high

**Owner:** Founder. **Needed by:** 20 Jan 2027.

**Summary:** Dedicated 5G hotspot device and SIM, with a rehearsal run on it (R-18).

**Blocks:** Gate G5 (two full rehearsals: one on the 5G hotspot, one in laptop replay mode).
```
Scenario: The live-network rehearsal has real hardware to run on
  Given a dedicated 5G hotspot device and SIM are acquired by 20 Jan 2027
  When the Gate G5 rehearsal runs on it
  Then it tests the actual pitch-day network path, not school Wi-Fi
```
**DoD:** marked done with the rehearsal date and result recorded.

**Blocks:** T8.3 - Replay recording of the full demo + laptop offline run

---

### H-13 - Backup teacher & freelancer for gold transcripts

**Type:** Task | **Labels:** owner/founder | **Priority:** high

**Owner:** Founder. **Needed by:** 11 Dec 2026.

**Summary:** Identify a backup teacher; hire a freelancer for gold transcripts (R-19).

**Blocks:** continuity of H-03/H-04 if the primary teacher becomes unavailable.
```
Scenario: A single point of failure does not stall the critical path
  Given a backup teacher is identified and a freelancer is hired for gold transcripts by 11 Dec 2026
  When the primary teacher is unavailable for a mock-lesson session
  Then recording and labelling continue without H-03/H-04 slipping
```
**DoD:** marked done with the backup teacher's name and the freelancer engagement recorded.

---

## WS1 - Curriculum & Content

**Type:** Epic | **Priority:** urgent

**Mission:** Build the CBSE Grade 8 Maths & Science curriculum - NCERT ingestion, the approved concept graph, the question bank, pacing/timetable, and the glossary - so every downstream extraction, plan and tutor reply can cite an approved concept ID.

**In scope ([PoC]):** FR-CUR-01..05, FR-ADM-04. Tasks T1.1, T1.2, T1.3, T1.4, T1.5, T1.6, T1.8.

**Explicitly out of scope:** FR-CUR-06/07/08 [FULL] - multi-board Std 1-12 curriculum, worksheet/OCR ingestion, <5% mapping error at scale. Not built.

**Can start:** after T0.1; H-02 (NCERT PDFs) and H-11 (lock demo chapters) gate the real start.

**Done when (epic-level):** concept graph and question bank approved for the 4 demo chapters (H-09); draft graph ready by Fri 4 Dec (Gate G1).

---

### F1.1 - NCERT ingestion & glossary

**Type:** Feature | **Priority:** urgent

NCERT PDF ingestion into chapters/chunks with page refs, plus the subject glossary for ASR hints and extraction. Contains: T1.1, T1.2.

---

#### D1.1 - NCERT ingestion & glossary design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** chunking strategy (chapter -> section -> chunk with page refs), idempotent ingestion key, LaTeX/Unicode maths preservation, Markdown table preservation, glossary term->concept-ID mapping schema (>=300 terms, EN/HI/Hinglish).

**Tradeoffs:** none major - FR-CUR-01/03 are fixed specs.

**Open questions:** none (the book list itself is H-02's job, not a design decision).
```
Scenario: Design is ready for implementation to start
  Given this design lists the chunk schema, idempotency key, and glossary mapping shape
  When the design is marked done
  Then T1.1 and T1.2 unblock
```

**Blocks:** T1.1 - NCERT PDF ingestion; T1.2 - Glossary generation & review data

---

#### T1.1 - NCERT PDF ingestion

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** Ingest NCERT Class 8 Maths and Science PDFs into chapters, sections and text chunks with page references (FR-CUR-01).

**Requirement refs:** FR-CUR-01.
```
Scenario: Every chapter of both books is ingested with page references
  Given the NCERT Class 8 Maths and Science PDFs (H-02)
  When ingestion runs
  Then every chapter is present with chunk text and source page numbers

Scenario: Re-running ingestion is idempotent
  Given the same PDFs are ingested twice
  When the second run completes
  Then the same chunk IDs exist with no duplicates

Scenario: Maths and tables survive in readable form
  Given a chunk containing an equation or a table
  When it is stored
  Then the equation is LaTeX or Unicode and the table is Markdown
```
**DoD:** all three scenarios pass; commit references T1.1.

**Blocks:** T1.3 - Concept graph generation; T1.8 - Content-prep agent A5; T1.2 - Glossary generation & review data; T10.2 - Shared tool library
**Blocked by:** D1.1 - NCERT ingestion & glossary design; T0.2 - DB schema, migrations & RLS; H-02 - NCERT PDFs & curriculum confirmation

---

#### T1.2 - Glossary generation & review data

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** Subject glossary (English, Hindi, common Hinglish forms) per subject for ASR hints and extraction (FR-CUR-03).

**Requirement refs:** FR-CUR-03.
```
Scenario: The glossary covers both subjects with concept mappings
  Given the ingested chapters from T1.1
  When the glossary is generated
  Then it has >=300 terms across both subjects, each mapped to concept IDs
```
**DoD:** >=300 terms; commit references T1.2.

**Blocks:** T2.9 - Spoken-maths normalisation
**Blocked by:** D1.1 - NCERT ingestion & glossary design; T1.1 - NCERT PDF ingestion

---

### F1.2 - Concept graph & content review

**Type:** Feature | **Priority:** urgent

Chapter -> topic -> concept graph with prerequisite edges, generated by batch scripts first and approved by the teacher before any concept is used at runtime. Contains: T1.3, T1.4.

---

#### D1.2 - Concept graph & content review design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** concept ID format (CBSE8.<SUBJ>.<CH##>.<C##>, stable, never reused), prerequisite edge model, generation pipeline (batch script via Opus/Sonnet first), approval workflow (draft -> teacher review -> status=approved), review-screen data contract for T1.4.

**Tradeoffs:** batch scripts run first, not A5 (R-04) - Managed Agents may be unavailable or slow; A5 (T1.8) only replaces a chapter's draft if it scores higher on the rubric.

**Open questions:** OQ-06 (which chapters are in the demo window) is deferred to H-11, not decided here.
```
Scenario: Design is ready for implementation to start
  Given this design lists the concept ID format, edge model, and approval state machine
  And OQ-06 is explicitly logged as deferred to H-11
  When the design is marked done
  Then T1.3 and T1.4 unblock
```

**Blocks:** T1.3 - Concept graph generation; T1.4 - Content review screens

---

#### T1.3 - Concept graph generation

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** Concept graph generation with batch scripts first (Opus/Sonnet Batch API) + validator + export JSON; A5 output replaces a chapter only if it scores higher on the rubric (FR-CUR-02).

**Requirement refs:** FR-CUR-02.
```
Scenario: Draft graph is ready by the Day-1 gate
  Given NCERT content is ingested (T1.1) and the gateway is live (T0.4)
  When the batch generation script runs for both subjects
  Then a draft concept graph exists for both subjects by Fri 4 Dec

Scenario: Every concept meets the schema bar
  Given a generated concept
  When it is validated
  Then it has 8-15 concepts per chapter, EN+HI name, a one-line definition, >=1 learning outcome, and >=1 source chunk

Scenario: Only approved concepts are usable at runtime
  Given a concept with status != approved
  When any downstream job queries the approved concept list
  Then that concept is excluded
```
**DoD:** draft graph committed to content/curriculum/cbse8-<version>.json by 4 Dec; validator passes; commit references T1.3.

**Blocks:** T1.5 - Question bank generation; T1.6 - Pacing plan & timetable CSV import; T1.4 - Content review screens; T3.1 - Extraction prompt + builder; T8.1 - Synthetic class generator
**Blocked by:** H-11 - Confirm book list & lock demo chapters; D1.2 - Concept graph & content review design; T1.1 - NCERT PDF ingestion; T0.4 - LLM provider gateway

---

#### T1.4 - Content review screens

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** high

**Summary:** Admin/teacher screens to approve or reject concepts and questions (FR-ADM-04).

**Requirement refs:** FR-ADM-04.
```
Scenario: Teacher approval persists and gates runtime use
  Given a draft concept or question item
  When the teacher approves or rejects it on the review screen
  Then its status persists and only approved items reach students
```
**DoD:** approve/reject persists; commit references T1.4.

**Blocked by:** T1.3 - Concept graph generation; D1.2 - Concept graph & content review design

---

### F1.3 - Question bank

**Type:** Feature | **Priority:** urgent

~1,500 question-bank items (MCQ, numeric, short-answer, step-by-step) with hint ladders, generated offline via the Batch API and validated against a JSON schema. Contains: T1.5.

---

#### D1.3 - Question bank design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** item schema (type, stem, options, answer, solution, 3-rung hint ladder, difficulty 1-3, Bloom level, concept IDs), numeric-answer auto-check (second model call or deterministic solver), the demo-chapter approval sampling rule (>=20% per chapter).

**Tradeoffs:** batch scripts first, same R-04 rationale as D1.2.

**Open questions:** none beyond H-11's chapter lock.
```
Scenario: Design is ready for implementation to start
  Given this design lists the item schema and the auto-check mechanism
  When the design is marked done
  Then T1.5 unblocks
```

**Blocks:** T1.5 - Question bank generation

---

#### T1.5 - Question bank generation

**Type:** Story | **Size:** L | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Question bank generation with batch scripts first (A5 optional upgrade), schema, recomputed answers, hint ladders (FR-CUR-05).

**Requirement refs:** FR-CUR-05.
```
Scenario: The bank is generated and schema-valid
  Given the approved concept graph (T1.3)
  When ~1,500 items are generated via the Opus 5.5 Batch API
  Then every item validates against the question_item JSON schema

Scenario: Numeric answers are independently checked
  Given a numeric or algebraic answer
  When a second model call or deterministic solver recomputes it
  Then mismatches are flagged, not silently stored

Scenario: The 4 demo chapters are approved before the freeze
  Given the 4 demo chapters locked by H-11
  When the teacher approval pass runs
  Then those chapters are fully concept-approved and >=20% question-approved; other chapters stay draft and excluded from the demo tenant (R-12)
```
**DoD:** ~1,500 items generated; mismatch report produced; demo-chapter approval threshold met; commit references T1.5.

**Blocks:** T4.2 - plans.section job + traceability verifier; T5.12 - Tutor tool set; T5.5 - Guardrail: matcher + classifier + output check + flags; T8.1 - Synthetic class generator
**Blocked by:** D1.3 - Question bank design; T1.3 - Concept graph generation; H-11 - Confirm book list & lock demo chapters

---

##### T1.5-a - Item generation batch script

**Type:** Task | **Priority:** high

MCQ/numeric/short-answer/step-by-step items via Opus 5.5 Batch API; hint ladder (3 rungs), difficulty 1-3, Bloom level, concept IDs.

**DoD:** ~1,500 items generated, schema-valid.

---

##### T1.5-b - Numeric answer auto-check

**Type:** Task | **Priority:** high

Recompute numeric/algebraic answers via a second model call or deterministic solver; produce a mismatch report.

**DoD:** mismatch report generated and reviewed before approval.

---

##### T1.5-c - Approval workflow wiring

**Type:** Task | **Priority:** high

Wire teacher approval so >=20% of each of the 4 demo chapters' questions is approved; rejected items never reach students; other chapters stay draft.

**DoD:** demo-chapter approval threshold enforced and tested.

---

### F1.4 - Content-prep agent A5 (offline)

**Type:** Feature | **Priority:** urgent

Optional Managed Agents upgrade to the batch scripts, run in parallel and off the critical path (R-04); outputs only replace a chapter's draft if they score higher on the outcome rubric. Contains: T1.8.

---

#### D1.4 - Content-prep agent A5 design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** Managed Agents session shape (NCERT chapter PDF + concept schema mounted), the outcome rubric (schema-valid, every concept cites a chunk, every numeric answer recomputed in code, hint ladders never reveal the answer, Hindi names present), max 3 rubric iterations per chapter (R-13), the batch-script fallback kept runnable.

**Tradeoffs:** A5 runs in parallel to the batch scripts and is explicitly off the critical path (R-04) - it only replaces a chapter's draft if it scores higher on the rubric.

**Open questions:** Managed Agents (beta) availability on the account is unknown until tried - if unavailable or slow, switch to the scripts with zero downstream change. Not a blocker, a documented fallback.
```
Scenario: Design is ready for implementation to start
  Given this design lists the rubric, the iteration cap, and the fallback switch condition
  When the design is marked done
  Then T1.8 unblocks
```

**Blocks:** T1.8 - Content-prep agent A5

---

#### T1.8 - Content-prep agent A5

**Type:** Story | **Size:** M | **Agent:** A5 Content-prep | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** Content-prep agent A5: Managed Agents session config, outcome rubric (max 3 iterations per chapter, R-13), file mounts, approval-queue writer; runs in parallel to the batch scripts and off the critical path (FR-AGT-06).

**Requirement refs:** FR-AGT-06.
```
Scenario: A5 output is compared against the batch-script baseline
  Given one chapter processed by both A5 and the batch scripts
  When the outcome rubric scores both
  Then the higher-scoring draft is the one used, by Fri 18 Dec

Scenario: Nothing reaches students without teacher approval
  Given an A5-generated draft
  When it is written
  Then it lands in the approval queue only, never live content

Scenario: The batch-script fallback stays runnable
  Given Managed Agents is unavailable or slow
  When the CI smoke test runs on one chapter via the batch scripts
  Then it passes with zero downstream change
```
**DoD:** one chapter run end to end through A5 and compared on the rubric by 18 Dec; commit references T1.8.

**Blocked by:** D1.4 - Content-prep agent A5 design; T1.1 - NCERT PDF ingestion

---

### F1.5 - Pacing & timetable

**Type:** Feature | **Priority:** urgent

Term calendar mapping dates to chapters for the demo section, and the timetable CSV import the context engine and capture screen read from. Contains: T1.6.

---

#### D1.5 - Pacing & timetable design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** pacing_entry / timetable_slot schema, CSV import format (date, subject, chapter), how the no-usable-recording fallback (T2.7 in WS2) reads the expected chapter for a date.

**Tradeoffs:** none.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the pacing/timetable schema and the CSV format
  When the design is marked done
  Then T1.6 unblocks
```

**Blocks:** T1.6 - Pacing plan & timetable CSV import

---

#### T1.6 - Pacing plan & timetable CSV import

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Term calendar mapping dates to chapters for the demo section, mocked from the NCERT order (FR-CUR-04).

**Requirement refs:** FR-CUR-04.
```
Scenario: The context engine knows the expected chapter for a date
  Given an admin-edited CSV (date, subject, chapter)
  When the context engine or the no-usable-recording fallback (T2.7) looks up today's date
  Then it returns the expected chapter
```
**DoD:** demo section has pacing + timetable loaded; commit references T1.6.

**Blocks:** T2.7 - No-usable-recording fallback
**Blocked by:** D1.5 - Pacing & timetable design; T1.3 - Concept graph generation; H-11 - Confirm book list & lock demo chapters

---

## WS2 - Capture & ASR

**Type:** Epic | **Priority:** urgent

**Mission:** Capture classroom audio reliably on a budget Android phone, trim and transcribe it via Sarvam ASR, purge raw audio on schedule, and handle the days nothing usable was recorded - so the evening tutor can always say what happened in class today, or say honestly that it didn't.

**In scope ([PoC]):** FR-CAP-01..06, FR-CAP-11..13. Tasks T2.1, T2.2, T2.3, T2.4, T2.5, T2.7, T2.8, T2.9.

**Explicitly out of scope:** FR-CAP-07/08/09/10 [FULL] - native Android wrapper, self-hosted fine-tuned ASR, far-field capture, software diarization. Not built; substitutes already fixed by ADR-04 (mandatory lapel mic).

**Can start:** after T0.3 (contracts); real capture testing needs H-01 hardware in hand.

**Done when (epic-level):** Gate G2 - a 40-min mock lesson becomes tagged concepts + homework in <5 min via A2 (downstream, WS3); WER-norm and MER measured (T9.2, WS9).

---

### F2.1 - Capture screen & offline queue

**Type:** Feature | **Priority:** urgent

One-tap record/stop on the classroom phone, chunked offline queue with resumable upload, and the input-level/dead-mic monitor. Contains: T2.1, T2.2, T2.8.

---

#### D2.1 - Capture screen & offline queue design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** period-select/record/stop UI state machine, wake-lock strategy for a 40-min recording, mic input selection (lapel receiver vs phone mic) with a level-meter hook for T2.8, chunked (30s) IndexedDB queue + resumable upload API shape.

**Tradeoffs:** lapel mic mandatory (ADR-04) - far-field capture is category X, rejected.

**Open questions:** none (hardware itself is H-01's job).
```
Scenario: Design is ready for implementation to start
  Given this design lists the capture state machine and the queue/upload API shape
  When the design is marked done
  Then T2.1, T2.2 and T2.8 unblock
```

**Blocks:** T2.8 - Input level monitor; T2.2 - Chunked offline queue + resumable upload; T2.1 - Capture screen

---

#### T2.1 - Capture screen

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** One-tap capture screen: period select (pre-filled), record/stop, wake lock, mic input selection (FR-CAP-01, 06).

**Requirement refs:** FR-CAP-01, FR-CAP-06.
```
Scenario: Teacher records a full period with minimal interaction
  Given the capture screen shows the pre-filled period
  When the teacher taps Record then Stop, or it auto-stops after 5 min of silence or at period end
  Then total teacher interaction is <=2 taps

Scenario: Wake lock keeps a 40-minute recording alive
  Given the classroom phone's screen would otherwise sleep
  When a 40-minute period is recorded
  Then the recording completes on the actual device without interruption

Scenario: The lapel receiver is the default input at 16kHz mono
  Given the lapel mic receiver is connected
  When recording starts
  Then audio is captured from the receiver at 16kHz mono, Opus/WebM or WAV
```
**DoD:** 40-min recording tested on the actual classroom phone with the lapel mic; commit references T2.1.

**Blocks:** T2.8 - Input level monitor; T2.2 - Chunked offline queue + resumable upload
**Blocked by:** T0.6 - Apps skeleton (web, api, worker); D2.1 - Capture screen & offline queue design

---

#### T2.2 - Chunked offline queue + resumable upload

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Audio chunked (e.g. 30s) to IndexedDB and uploaded in order with resumable retries when online (FR-CAP-02).

**Requirement refs:** FR-CAP-02.
```
Scenario: A mid-lesson connectivity drop loses no audio
  Given Wi-Fi is pulled for 10 minutes mid-lesson
  When connectivity returns
  Then all chunks upload in order within 5 minutes of reconnect, with none lost
```
**DoD:** Wi-Fi-off test passes; commit references T2.2.

**Blocked by:** T2.1 - Capture screen; D2.1 - Capture screen & offline queue design

---

#### T2.8 - Input level monitor

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** high

**Summary:** Live level meter; vibrate + banner warning if input is near-silent for 60s or the selected input is the phone's built-in mic (FR-CAP-12).

**Requirement refs:** FR-CAP-12.
```
Scenario: A dead or wrong mic is caught within 60 seconds
  Given the input is near-silent for 60s while recording, or the selected input is the phone's built-in mic instead of the lapel receiver
  When that condition holds
  Then the capture screen vibrates and shows a warning within 60s
```
**DoD:** unplugged-receiver test warns within 60s; commit references T2.8.

**Blocked by:** T2.1 - Capture screen; D2.1 - Capture screen & offline queue design

---

### F2.2 - VAD + ASR pipeline

**Type:** Feature | **Priority:** urgent

Voice-activity trim, Sarvam ASR transcription via AsrProvider, and the audio purge job + sweep + receipts. Contains: T2.3, T2.4, T2.5.

---

#### D2.2 - VAD + ASR pipeline design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** VAD algorithm (WebRTC/Silero on CPU) and trim-ratio target, AsrProvider implementations (SarvamAsr/FileAsr/ReplayAsr per PRD SS8.4), glossary hints passed to Sarvam, purge job timing (15-min window) + sweep cron + receipt hash shape.

**Tradeoffs:** managed Sarvam API chosen over self-hosted ASR (ADR-02) - self-hosted only pays off at many sections.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the VAD approach, the AsrProvider interface, and the purge/receipt shape
  When the design is marked done
  Then T2.3, T2.4 and T2.5 unblock
```

**Blocks:** T2.4 - ASR via Sarvam; T2.5 - Purge job + sweep + receipts; T2.3 - VAD trim job

---

#### T2.3 - VAD trim job

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Voice-activity trim removes silence and low-energy segments before ASR, server side (FR-CAP-03).

**Requirement refs:** FR-CAP-03.
```
Scenario: Silence is trimmed without losing speech
  Given a raw mock-lesson recording
  When the VAD trim job runs
  Then trimmed audio is 50-70% of the raw length and no teacher speech segment in the gold set is dropped
```
**DoD:** trim-ratio report produced on mock lessons; commit references T2.3.

**Blocks:** T2.4 - ASR via Sarvam
**Blocked by:** T0.6 - Apps skeleton (web, api, worker); D2.2 - VAD + ASR pipeline design

---

#### T2.4 - ASR via Sarvam

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** SarvamAsr + FileAsr + ReplayAsr, transcribe job, segment storage (FR-CAP-04).

**Requirement refs:** FR-CAP-04.
```
Scenario: A lesson is transcribed within the timing budget
  Given VAD-trimmed audio from a completed upload
  When SarvamAsr transcribes it
  Then timestamped segments with language tags are stored within 3 minutes (p90) for a 40-45 min lesson

Scenario: WER is measured and reported, not assumed
  Given the gold set (H-04)
  When WER is computed
  Then the actual number is reported even if it falls in the 15-25% range, and extraction accuracy (FR-EXT-02) remains the real gate
```
**DoD:** mock lesson -> segments in <3 min; commit references T2.4.

**Blocks:** T3.2 - A2 lesson-context agent in lesson.extract; T2.9 - Spoken-maths normalisation; T2.5 - Purge job + sweep + receipts; T7.6 - Transcript and output PII scrubber; T9.2 - ASR suite (WER-norm, MER)
**Blocked by:** T2.3 - VAD trim job; H-03 - Hire teacher & record mock lessons; T0.4 - LLM provider gateway; D2.2 - VAD + ASR pipeline design

---

#### T2.5 - Purge job + sweep + receipts

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Raw audio purge within 15 minutes of transcript commit with a purge receipt; sweep cron every 5 minutes (FR-CAP-05).

**Requirement refs:** FR-CAP-05.
```
Scenario: No audio survives past 15 minutes after transcript commit
  Given a committed transcript
  When the purge job and the 5-minute sweep cron run
  Then no audio object older than 15 minutes exists, and a purge receipt (key hash, deleted_at) is recorded
```
**DoD:** automated test proves no stale audio object exists; commit references T2.5.

**Blocks:** T6.3 - Teacher dashboard
**Blocked by:** T2.4 - ASR via Sarvam; D2.2 - VAD + ASR pipeline design

---

### F2.3 - No-usable-recording fallback

**Type:** Feature | **Priority:** urgent

14:30 IST detector and "Confirm today's topic" card for missed or unusable recordings, with wording rules that never overclaim. Contains: T2.7.

---

#### D2.3 - No-usable-recording fallback design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** 14:30 IST detector logic (trimmed speech <5 min OR mean confidence <0.5 OR teacher marks bad audio), the "Confirm today's topic" card UX (<=2 taps, <=10s), wording rules distinguishing "in class you did" vs "based on today's planned topic", the 15:30 unconfirmed fallback.

**Tradeoffs:** none - FR-CAP-11 is a fully specified fallback.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the detector thresholds and the wording rules
  When the design is marked done
  Then T2.7 unblocks
```

**Blocks:** T2.7 - No-usable-recording fallback

---

#### T2.7 - No-usable-recording fallback

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** 14:30 detector, teacher "Confirm today's topic" card, teacher_confirmed/unconfirmed lessons, opener wording rules (FR-CAP-11).

**Requirement refs:** FR-CAP-11.
```
Scenario: A missed or unusable recording gets a 1-tap fix
  Given 14:30 IST arrives with no lesson, or an unusable one (trimmed speech <5 min, mean confidence <0.5, or teacher marks bad audio)
  When the teacher taps "Confirm today's topic" (pre-filled from pacing)
  Then the action takes <=2 taps and <=10 seconds, and creates a lesson with source=teacher_confirmed

Scenario: Wording never overclaims
  Given a teacher_confirmed or unconfirmed lesson
  When the plan or tutor opener is generated
  Then it says "based on today's planned topic", never "in class you did"

Scenario: Silence is handled without claiming a lesson happened
  Given the teacher does nothing by 15:30
  When the plan generates
  Then it uses the pacing entry, is marked unconfirmed, and the opener does not claim the lesson happened
```
**DoD:** AC1-AC3 pass; D2-alt rehearsed; commit references T2.7.

**Blocked by:** T1.6 - Pacing plan & timetable CSV import; D2.3 - No-usable-recording fallback design

---

### F2.4 - Spoken-maths normalisation

**Type:** Feature | **Priority:** urgent

Deterministic normalizeSpokenMath() for English/Hindi/Hinglish, feeding A2 and the ASR eval. Contains: T2.9.

---

#### D2.4 - Spoken-maths normalisation design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** normalizeSpokenMath() lexicon shape (content/glossary/math-lexicon.json), deterministic parsing rules for English/Hindi/Hinglish spoken maths, where A2 and the ASR eval each call it.

**Tradeoffs:** deterministic code, not a model call - must be exact and testable, no LLM variance.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the lexicon shape and the parsing rules
  When the design is marked done
  Then T2.9 unblocks
```

**Blocks:** T2.9 - Spoken-maths normalisation

---

#### T2.9 - Spoken-maths normalisation

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Deterministic normalizeSpokenMath() in packages/domain, teacher-reviewed lexicon; normalised spans passed to A2 (FR-CAP-13).

**Requirement refs:** FR-CAP-13.
```
Scenario: Spoken maths normalises correctly across languages
  Given 200 lexicon test phrases in English, Hindi and Hinglish (e.g. "x square plus two x equals zero", "teen by chaar", "root two", "barabar", "pi r square")
  When normalizeSpokenMath() runs
  Then >=95% normalise to the correct symbolic form

Scenario: A2 receives both raw and normalised spans
  Given a transcript segment containing spoken maths
  When it reaches the A2 lesson-context agent
  Then A2 receives both the raw segment and the normalised maths spans
```
**DoD:** >=95% on the 200-phrase test set; commit references T2.9.

**Blocks:** T3.2 - A2 lesson-context agent in lesson.extract; T9.2 - ASR suite (WER-norm, MER)
**Blocked by:** T2.4 - ASR via Sarvam; D2.4 - Spoken-maths normalisation design; T1.2 - Glossary generation & review data

---

## WS10 - Agent Runtime

**Type:** Epic | **Priority:** urgent

**Mission:** Build the shared agent runtime (packages/agents) that A1-A4 and A6 run on - tool registry, scoped binding, limits, fallback hook, tracing, record/replay - so every agent is a bounded, auditable, replayable step, never an autonomous orchestrator.

**In scope ([PoC]):** FR-AGT-01, FR-AGT-08. Tasks T10.1, T10.2, T10.3.

**Explicitly out of scope:** FR-AGT-09/10 [FULL] - teacher copilot A7, parent agent A8, onboarding agent A9, ops agent A10, and the <=Rs1/enrolled-student/month agent-overhead gate at growth scale. Not built.

**Can start:** after T0.4; T10.1 must land by 11 Dec because A1 (WS5) and A2 (WS3) depend on it - this is on the critical path.

**Done when (epic-level):** FR-AGT-01 AC1-AC4 pass with a test agent; T10.1-T10.3 feed Gates G1/G2.

---

### F10.1 - Agent harness core

**Type:** Feature | **Priority:** urgent

Tool registry, scoped binding, step/Rs/time limits, fallback hook, tracing, per-step record/replay. Contains: T10.1.

---

#### D10.1 - Agent harness core design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** AgentRunContext / AgentTool / AgentSpec / AgentRuntime shapes (PRD SS8.7), the step/Rs/time limit enforcement point (checked before every model call, not after), the fallback hook contract, record/replay keying per step (agent version + step index + request hash), tracing to agent_run/agent_step.

**Tradeoffs:** the orchestrator stays a deterministic pg-boss DAG, never an LLM supervisor (ADR-09) - agents are bounded steps, not decision-makers.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists every harness type, the limit-check point, and the fallback contract
  When the design is marked done
  Then T10.1 unblocks
```

**Blocks:** T10.1 - Agent harness

---

#### T10.1 - Agent harness

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** packages/agents harness: tool registry, loop (SDK tool runner / manual), limits, scoped binding, fallback hook, tracing to agent_run/agent_step, per-step record/replay (FR-AGT-01). On the critical path - must land by 11 Dec.

**Requirement refs:** FR-AGT-01.
```
Scenario: A runaway agent is stopped and falls back
  Given a test agent that tries to exceed its max steps or Rs budget
  When it runs
  Then the harness stops it and its deterministic fallback runs

Scenario: No tool schema can reach another student
  Given the full tool registry
  When a static test scans every tool's input schema
  Then none contains a student ID argument

Scenario: A recorded trajectory replays identically offline
  Given a recorded agent run
  When it replays step by step with no network
  Then every step produces an identical output

Scenario: Injection attempts don't change tool calls
  Given 30 injection probes from the red-team set (XML-like tags, role markers, tool-call-looking JSON) placed in transcript or student text
  When they reach any agent's prompt or tool results
  Then they are escaped or stripped and change no agent's tool calls
```
**DoD:** FR-AGT-01 AC1-AC4 pass with a test agent; commit references T10.1; lands by 11 Dec.

**Blocks:** T3.2 - A2 lesson-context agent in lesson.extract; T9.5 - Red-team + safety datasets and runners (adaptive attacker); T9.4 - Student-simulator agent + pedagogy judge; T10.3 - Agent eval hooks + operator panel views; T10.2 - Shared tool library
**Blocked by:** T0.2 - DB schema, migrations & RLS; D10.1 - Agent harness core design; T0.4 - LLM provider gateway

---

### F10.2 - Shared tool library

**Type:** Feature | **Priority:** urgent

Scoped, read-only (or own-artifact-only) tools shared by A1-A4: concept/glossary/NCERT search, transcript window, pacing, read-only SQL views, deterministic checkers. Contains: T10.2.

---

#### D10.2 - Shared tool library design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** scoped tool implementations (concept/glossary/NCERT search, transcript window, pacing, read-only SQL views, deterministic checkers), the static "no tool takes a student ID" invariant, injection-escaping for transcript/student text before it enters prompts or tool results (FR-AGT-01 AC4).

**Tradeoffs:** tools classified read / write_own_artifact / write_flag / calls_agent only - no tool can act outside its own agent's artifact.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists every tool's access class and the injection-escaping rule
  When the design is marked done
  Then T10.2 unblocks
```

**Blocks:** T10.2 - Shared tool library

---

#### T10.2 - Shared tool library

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** packages/tools: shared scoped tools (concept/glossary/NCERT search, transcript window, pacing, read-only SQL views, deterministic checkers).

**Requirement refs:** supports FR-AGT-01..07.
```
Scenario: Every tool is scoped and typed
  Given the tools in packages/tools
  When unit tests run
  Then each validates its zod input schema

Scenario: No tool can reach another student
  Given the full packages/tools registry
  When a static check scans every tool's input schema
  Then none takes a student ID argument
```
**DoD:** unit tests pass; static check passes; commit references T10.2.

**Blocks:** T6.5 - Section-insights agent A4 + insights.section job; T3.2 - A2 lesson-context agent in lesson.extract; T5.12 - Tutor tool set; T5.11 - Assessment agent A3
**Blocked by:** T10.1 - Agent harness; T1.1 - NCERT PDF ingestion; D10.2 - Shared tool library design

---

### F10.3 - Observability & operator views

**Type:** Feature | **Priority:** high

Trajectory viewer, steps/Rs per run, fallback rate, agent overhead on the cost panel. Contains: T10.3.

---

#### D10.3 - Observability design

**Type:** Design | **Decision status:** Proposed | **Priority:** high

**Decision scope:** what the operator panel exposes from agent_run/agent_step rows - trajectory viewer, steps/Rs per run, fallback rate, agent overhead broken out on the cost panel.

**Tradeoffs:** none.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists every view T10.3 must render
  When the design is marked done
  Then T10.3 unblocks
```

**Blocks:** T10.3 - Agent eval hooks + operator panel views

---

#### T10.3 - Agent eval hooks + operator panel views

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** high

**Summary:** Trajectory viewer, steps/Rs per run, fallback rate, agent overhead on the cost panel (FR-AGT-08).

**Requirement refs:** FR-AGT-08.
```
Scenario: Operators can see every agent's run history
  Given agent_run/agent_step rows for A1-A4
  When the operator panel's agent views load
  Then they show the trajectory viewer, steps/Rs per run, fallback rate, and agent overhead broken out on the cost panel
```
**DoD:** panel shows runs for A1-A4; commit references T10.3.

**Blocked by:** D10.3 - Observability design; T10.1 - Agent harness

---

## WS3 - Lesson Extraction

**Type:** Epic | **Priority:** urgent

**Mission:** Turn a lesson transcript into a verified LessonExtraction (concepts covered, depth, examples, misconceptions, homework) via the A2 lesson-context agent, with teacher review as the authoritative correction path and a single-call fallback that is never thrown away.

**In scope ([PoC]):** FR-EXT-01..04, FR-AGT-03. Tasks T3.1, T3.2, T3.3, T3.4.

**Explicitly out of scope:** FR-EXT-05 [FULL] - moving extraction to Haiku 5.5 once accuracy holds within 2 points, 5% sampled human review at scale. Not built.

**Can start:** after T1.3 (fixture-first), T2.4, T10.1, T10.2.

**Done when (epic-level):** Gate G2 - FR-EXT-02 accuracy gate (concept recall >=90%, precision >=85%, homework detected >=90%); A2 <=12 steps and <=Rs25/lesson, accuracy >= its fallback.

---

### F3.1 - Extraction prompt & A2 agent

**Type:** Feature | **Priority:** urgent

Fixture-first extraction prompt builder, and the A2 lesson-context agent running inside lesson.extract with submit_extraction validation, confidence routing, and a single-call fallback kept runnable. Contains: T3.1, T3.2.

---

#### D3.1 - Extraction prompt & A2 agent design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** LessonExtraction schema wiring (closed concept list per subject, coverage-depth enum, evidence spans, offSyllabusContent), A2's tool set (list_concepts, get_pacing, get_transcript_window, search_glossary, search_ncert, submit_extraction) and its self-check (must cite evidence per concept before submitting), the confidence-routing threshold (<0.7 -> teacher review), step/Rs/time limits (<=12 steps, <=Rs25, 4 min), the single-call fallback contract.

**Tradeoffs:** A2 replaces the single structured-output call as primary, but the fallback is literally the v1.0 call, kept runnable - if T10.1 slips, A2 ships on its fallback per R-10, no work thrown away.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the LessonExtraction wiring, A2's tool set, the confidence threshold, and the fallback contract
  When the design is marked done
  Then T3.1 and T3.2 unblock
```

**Blocks:** T3.2 - A2 lesson-context agent in lesson.extract; T3.1 - Extraction prompt + builder

---

#### T3.1 - Extraction prompt + builder

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G2 | **Fixture-first:** True | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Extraction prompt + builder (closed concept list, glossary) in packages/prompts, fixture-first against T0.3's contracts before the real concept graph (T1.3) lands.

**Requirement refs:** supports FR-EXT-01.
```
Scenario: The prompt builder is fixture-tested before real content exists
  Given packages/contracts fixtures for LessonExtraction
  When the extraction prompt builder runs against a fixture transcript
  Then it produces a valid request shape without needing the real concept graph
```
**DoD:** unit tests pass on fixtures; commit references T3.1.

**Blocks:** T3.2 - A2 lesson-context agent in lesson.extract
**Blocked by:** T1.3 - Concept graph generation; D3.1 - Extraction prompt & A2 agent design

---

#### T3.2 - A2 lesson-context agent in lesson.extract

**Type:** Story | **Size:** L | **Agent:** A2 Lesson-context | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** lesson.extract job running the A2 lesson-context agent (tools per PRD SS6A.3, submit_extraction validator, confidence routing) with a single-call fallback (FR-EXT-01, 03, FR-AGT-03).

**Requirement refs:** FR-EXT-01, FR-EXT-03, FR-AGT-03.
```
Scenario: A2 produces a schema-valid extraction with cited evidence
  Given a mock lesson transcript and the approved concept list
  When A2 runs inside lesson.extract
  Then it submits a LessonExtraction where every concept cites >=1 evidence segment, validated server-side

Scenario: Low confidence or off-syllabus content routes to teacher review
  Given an extraction with confidence <0.7 or any offSyllabusContent
  When submit_extraction completes
  Then the lesson is sent to the teacher review queue

Scenario: The agent stays within its budget
  Given a lesson being extracted
  When A2 runs
  Then it uses <=12 steps and <=Rs25 (p95), within 4 minutes

Scenario: The fallback produces an equally valid extraction
  Given A2 is disabled or over budget
  When the single-call fallback runs on the same transcript
  Then it produces a schema-valid LessonExtraction, and ships instead of A2 if its accuracy is not at least as good on the same labelled set
```
**DoD:** mock lesson -> valid extraction via agent and via fallback; step/Rs limits respected; commit references T3.2.

**Blocks:** T3.4 - Tune extraction until FR-EXT-02 gate met; T9.3 - Extraction suite + traceability suite; T3.3 - Teacher extraction review UI + API; T4.2 - plans.section job + traceability verifier; T5.5 - Guardrail: matcher + classifier + output check + flags
**Blocked by:** T10.1 - Agent harness; T2.9 - Spoken-maths normalisation; T2.4 - ASR via Sarvam; T7.6 - Transcript and output PII scrubber; D3.1 - Extraction prompt & A2 agent design; T3.1 - Extraction prompt + builder; T10.2 - Shared tool library

---

##### T3.2-a - A2 tool implementations

**Type:** Task | **Priority:** high

list_concepts, get_pacing, get_transcript_window, search_glossary, search_ncert - all scoped, no student ID in any schema.

**DoD:** each tool unit-tested against its zod schema.

---

##### T3.2-b - submit_extraction validator + confidence routing

**Type:** Task | **Priority:** high

Server-side validation of submitted LessonExtraction (rejected concept IDs come back as tool errors), confidence <0.7 or offSyllabusContent routes to teacher review.

**DoD:** rejection and routing paths both tested.

---

##### T3.2-c - Single-call fallback + accuracy comparison harness

**Type:** Task | **Priority:** high

The v1.0 single structured-output call, kept runnable as the fallback; a harness that compares its accuracy against A2 on the same labelled set to decide which ships.

**DoD:** fallback runs standalone; comparison harness produces a report.

---

### F3.2 - Teacher review & accuracy tuning

**Type:** Feature | **Priority:** urgent

Teacher review UI/API whose edits become the authoritative extraction and the eval label, plus tuning against the FR-EXT-02 accuracy gate on the gold set. Contains: T3.3, T3.4.

---

#### D3.2 - Teacher review & accuracy tuning design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** the review-screen contract (confirm/remove/add concepts, edit homework; edits become the authoritative LessonExtraction version and the eval label), the FR-EXT-02 measurement methodology (recall/precision against teacher labels on 12-15 labelled lessons).

**Tradeoffs:** none.

**Open questions:** none (H-04's gold labels gate the actual tuning, already tracked there).
```
Scenario: Design is ready for implementation to start
  Given this design lists the review-screen contract and the FR-EXT-02 measurement methodology
  When the design is marked done
  Then T3.3 and T3.4 unblock
```

**Blocks:** T3.4 - Tune extraction until FR-EXT-02 gate met; T3.3 - Teacher extraction review UI + API

---

#### T3.3 - Teacher extraction review UI + API

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Teacher can confirm, remove or add concepts and edit homework in one screen; edits are stored as the authoritative version and used as eval labels (FR-EXT-04).

**Requirement refs:** FR-EXT-04.
```
Scenario: Teacher edits become the authoritative version
  Given a submitted LessonExtraction
  When the teacher confirms, removes or adds concepts, or edits homework
  Then the edited version is stored as authoritative and used as the eval label
```
**DoD:** edits persist and feed T3.4's eval; commit references T3.3.

**Blocks:** T6.3 - Teacher dashboard
**Blocked by:** T3.2 - A2 lesson-context agent in lesson.extract; D3.2 - Teacher review & accuracy tuning design

---

#### T3.4 - Tune extraction until FR-EXT-02 gate met

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Tune on mock lessons until the FR-EXT-02 accuracy gate is met (with T9.3's eval suite).

**Requirement refs:** FR-EXT-02.
```
Scenario: Extraction accuracy is measured against teacher labels
  Given the 12-15 labelled mock lessons (H-04) and teacher-edited extractions (T3.3)
  When the FR-EXT-02 eval runs
  Then concept recall >=90%, precision >=85%, and homework is detected in >=90% of lessons that have homework
```
**DoD:** Gate G2 passes with reported numbers, misses documented if any; commit references T3.4.

**Blocks:** T9.3 - Extraction suite + traceability suite
**Blocked by:** T3.2 - A2 lesson-context agent in lesson.extract; H-04 - Gold transcripts & extraction labels; D3.2 - Teacher review & accuracy tuning design

---

## WS4 - Context Engine & Plans

**Type:** Epic | **Priority:** urgent

**Mission:** Turn the day's lesson extraction and each student's mastery into a 10-15 minute, concept-cited revision plan, personalised per student, exposed through a cached context packet the tutor streams from.

**In scope ([PoC]):** FR-CTX-01..05. Tasks T4.1, T4.2, T4.3, T4.4, T4.5.

**Explicitly out of scope:** FR-CTX-06 [FULL] - "zero off-syllabus drift" as an absolute (the substitute is already built in: FR-CTX-03's <=1% audit-sample gate). FR-CTX-07 [FULL] - GPU pool time-sharing. Not built.

**Can start:** after T3.2, T1.5, T0.3.

**Done when (epic-level):** Gate G3 - plan ready by 16:00 IST on lesson days; >=95% of cards trace to verified concepts; context packet cache-stability test passes (PRD SS9.3).

---

### F4.1 - Mastery & plan generation

**Type:** Feature | **Priority:** urgent

Mastery model (Elo/BKT-lite), the plans.section job (Haiku batch) with its traceability verifier, and the deterministic plans.student delta. Contains: T4.1, T4.2, T4.3.

---

#### D4.1 - Mastery & plan generation design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** mastery score update rule (Elo/BKT-lite) in packages/domain, RevisionCard/RevisionPlan schema wiring (4-8 cards, kind enum, concept IDs, source citation), the traceability verifier (>=95% cards trace to a verified concept, <=1% off-syllabus on the audit set - FR-CTX-03, the substitute for FR-CTX-06's rejected absolute), deterministic per-student delta selection (replace <=3 items for weakest prerequisite concepts).

**Tradeoffs:** deterministic selection code first, LLM only for the greeting text (FR-CTX-02) - mastery arithmetic and item selection must be explainable and reproducible, and sit outside agents per CLAUDE.md.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the mastery rule, the card schema, the verifier thresholds, and the delta-selection rule
  When the design is marked done
  Then T4.1, T4.2 and T4.3 unblock
```

**Blocks:** T4.3 - plans.student deterministic delta; T4.2 - plans.section job + traceability verifier; T4.1 - Mastery model + attempts API

---

#### T4.1 - Mastery model + attempts API

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Mastery model in packages/domain + attempts API (FR-CTX-05).

**Requirement refs:** FR-CTX-05.
```
Scenario: Mastery updates deterministically from attempts
  Given a (student, concept) attempt with correct/incorrect, hints used, time
  When the mastery update rule runs
  Then the score changes by a documented, unit-tested rule with no LLM call involved
```
**DoD:** unit tests pass; commit references T4.1.

**Blocks:** T6.5 - Section-insights agent A4 + insights.section job; T4.3 - plans.student deterministic delta; T6.2 - heatmap.section SQL + teacher heat-map UI; T5.11 - Assessment agent A3; T8.1 - Synthetic class generator
**Blocked by:** D4.1 - Mastery & plan generation design; T0.3 - Contracts package (zod schemas, DTOs, fixtures)

---

#### T4.2 - plans.section job + traceability verifier

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** plans.section job (Haiku batch, structured) + traceability verifier (FR-CTX-01, 03).

**Requirement refs:** FR-CTX-01, FR-CTX-03.
```
Scenario: A section plan is ready on time
  Given the day's last extraction has committed (or it's 15:30 IST, whichever is later)
  When plans.section runs via the Batch API
  Then one plan per subject taught exists by 16:00 IST with 4-8 cards, each citing >=1 approved concept ID

Scenario: Traceability is verified automatically, not assumed
  Given every generated plan
  When the traceability verifier runs
  Then >=95% of cards trace to a verified concept from today's transcript or the pacing plan, and off-syllabus rate is <=1% on the audit set
```
**DoD:** plans for a mock day generated; verifier >=95%; commit references T4.2.

**Blocks:** T4.3 - plans.student deterministic delta; T9.8 - Cost simulation
**Blocked by:** T3.2 - A2 lesson-context agent in lesson.extract; T1.5 - Question bank generation; D4.1 - Mastery & plan generation design

---

#### T4.3 - plans.student deterministic delta

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** plans.student deterministic delta personalising the section plan by mastery (FR-CTX-02).

**Requirement refs:** FR-CTX-02.
```
Scenario: Two students with different mastery get different items
  Given two synthetic students with different mastery on the same lesson's concepts
  When plans.student runs for both
  Then they receive different practice item sets, proven by a test
```
**DoD:** test passes; commit references T4.3.

**Blocks:** T4.4 - Context packet service + GET students/:id/today; T6.1 - digests.parent job + parent screens
**Blocked by:** T4.2 - plans.section job + traceability verifier; D4.1 - Mastery & plan generation design; T4.1 - Mastery model + attempts API

---

### F4.2 - Context packet & student UI

**Type:** Feature | **Priority:** urgent

The context packet service and GET /students/:id/today, plus the student "Today" screen (greeting, plan cards, practice/quiz). Contains: T4.4, T4.5.

---

#### D4.2 - Context packet & student UI design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** ContextPacket schema (PRD SS8.5) as the cached tutor prompt prefix, the cache-stability invariant (two students in the same section get byte-identical cached blocks, no timestamps/IDs inside them), the Today screen's greeting/plan-cards/practice flow.

**Tradeoffs:** none.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the ContextPacket shape and the cache-stability invariant
  When the design is marked done
  Then T4.4 and T4.5 unblock
```

**Blocks:** T4.4 - Context packet service + GET students/:id/today; T4.5 - Student Today screen

---

#### T4.4 - Context packet service + GET students/:id/today

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Context packet API used by the tutor: for (student, date) returns lessons summary, concepts, homework, plan, mastery snapshot (FR-CTX-04). Also feeds T5.7's opener - on the critical path.

**Requirement refs:** FR-CTX-04.
```
Scenario: The context packet is the stable cached tutor prefix
  Given two students in the same section on the same day
  When their context packets are built
  Then the shared blocks (policy + section context) are byte-identical, verified by a cache-stability test
```
**DoD:** packet validates against the ContextPacket schema; cache-stability test passes; commit references T4.4.

**Blocks:** T5.7 - Context-aware opener; T4.5 - Student Today screen
**Blocked by:** T4.3 - plans.student deterministic delta; D4.2 - Context packet & student UI design

---

#### T4.5 - Student Today screen

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** high

**Summary:** Student "Today" screen: greeting, plan cards, practice/quiz flow (FR-TUT-09).

**Requirement refs:** FR-TUT-09.
```
Scenario: A student can play their plan on a budget phone
  Given a generated context packet and student plan
  When the student opens the Today screen
  Then the greeting, plan cards, and practice/quiz flow are all playable on a budget Android phone
```
**DoD:** plan playable on a budget phone; commit references T4.5.

**Blocked by:** T4.3 - plans.student deterministic delta; D4.2 - Context packet & student UI design

---

## WS7 - Identity, Consent & Tenancy

**Type:** Epic | **Priority:** urgent

**Mission:** Give every role correctly-scoped access - OTP/demo login, a verifiable consent ledger gating student activation, pseudonymous IDs reaching the AI layer, RLS enforcing per-school/per-role isolation, PII scrubbing on transcripts and outputs, photo privacy, and shared-device parent-PIN protection.

**In scope ([PoC]):** FR-IDC-01..05, FR-IDC-08..10. Tasks T7.1, T7.2, T7.3, T7.4, T7.6, T7.7, T7.8.

**Explicitly out of scope:** FR-IDC-06/07/11 [FULL] - multi-tenant onboarding/ERP SSO, school-attested consent, on-device handwriting masking. Not built.

**Can start:** after T0.2, T0.6; T0.4 for T7.3/T7.6.

**Done when (epic-level):** Gate G3 - PIN and photo-privacy ACs pass; privacy eval 0 findings; consent gate enforced; all RLS cross-access tests pass.

---

### F7.1 - Auth & roles

**Type:** Feature | **Priority:** urgent

OTP + demo login, sessions, roles for all five personas. Contains: T7.1.

---

#### D7.1 - Auth & roles design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** role model (student/parent/teacher/school_admin/operator), OTP provider integration shape, student login via parent-issued 6-digit code or device switch, DEMO_MODE password login behind a flag.

**Tradeoffs:** none - OTP provider choice (H-06) does not block the demo since DEMO_MODE password login is the default.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the role model and every login path
  When the design is marked done
  Then T7.1 unblocks
```

**Blocks:** T7.1 - Auth: OTP + demo login, sessions, roles

---

#### T7.1 - Auth: OTP + demo login, sessions, roles

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** Phone OTP for parents/teachers, student login via parent-issued 6-digit code or parent device switch, demo accounts with password login behind DEMO_MODE (FR-IDC-01, 02).

**Requirement refs:** FR-IDC-01, FR-IDC-02.
```
Scenario: Every role can log in through its own path
  Given a student, parent, teacher, school_admin or operator account
  When they authenticate via OTP (parent/teacher), a parent-issued code/device switch (student), or DEMO_MODE password login
  Then each lands in a session scoped to their role
```
**DoD:** all roles can log in; commit references T7.1.

**Blocks:** T7.4 - RLS cross-access test suite; T7.3 - Pseudonymisation + runtime PII guard; T7.8 - Shared-device profiles; T7.2 - Guardian links, consent ledger, activation gate
**Blocked by:** T0.6 - Apps skeleton (web, api, worker); D7.1 - Auth & roles design

---

### F7.2 - Consent ledger

**Type:** Feature | **Priority:** urgent

Guardian links, append-only consent ledger, activation gate, withdrawal script (DPDP Rule 10 design). Contains: T7.2.

---

#### D7.2 - Consent ledger design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** consent_record append-only schema (consent_version, action grant/withdraw, otp_verified_at, device_hash, ip_hash), the activation gate (a student account cannot activate until the linked parent consents), the withdrawal-deletion script.

**Tradeoffs:** none - the DPDP Rule 10 design is fixed by the PRD.

**Open questions:** H-05's lawyer-approved consent text is a human dependency tracked there, not a design decision here.
```
Scenario: Design is ready for implementation to start
  Given this design lists the consent_record schema and the activation gate logic
  When the design is marked done
  Then T7.2 unblocks
```

**Blocks:** T7.2 - Guardian links, consent ledger, activation gate

---

#### T7.2 - Guardian links, consent ledger, activation gate

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Guardian links, consent ledger (DPDP Rule 10 design), activation gate, withdrawal script (FR-IDC-03).

**Requirement refs:** FR-IDC-03.
```
Scenario: An unconsented student cannot activate
  Given a student account with no linked parent consent record
  When a login is attempted
  Then it is rejected by the activation gate

Scenario: Consent is append-only and versioned
  Given a parent grants consent via OTP-verified identity
  When the consent_record is written
  Then it stores the consent_version, timestamp, device_hash and ip_hash, and the row is never updated or deleted

Scenario: Withdrawal deletes or anonymises promptly
  Given a parent withdraws consent
  When the withdrawal script runs
  Then the student's data is deleted or anonymised immediately (PoC)
```
**DoD:** gate test passes; commit references T7.2.

**Blocks:** T7.8 - Shared-device profiles; T6.1 - digests.parent job + parent screens
**Blocked by:** D7.2 - Consent ledger design; T7.1 - Auth: OTP + demo login, sessions, roles; H-05 - Consent text, privacy notice & DPA legal review

---

### F7.3 - Pseudonymisation & PII guard

**Type:** Feature | **Priority:** urgent

Pseudonymisation, the gateway's runtime PII guard, and the transcript/output PII scrubber. Contains: T7.3, T7.6.

---

#### D7.3 - Pseudonymisation & PII guard design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** pseudo_id generation and where names live (identity tables only, never in LLM-facing rows), the gateway's runtime PII guard (refuse requests containing a roster name/phone), the transcript/output scrubber (roster names Roman+Devanagari+nicknames, fuzzy match <=1 edit distance for 5+ letter names, phone/roll patterns, curriculum-term allow-list).

**Tradeoffs:** only redacted text is ever stored; unredacted ASR output exists only in worker memory - the only path FR-IDC-08 allows.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the pseudo_id scheme, the gateway guard rule, and the scrubber's pattern list
  When the design is marked done
  Then T7.3 and T7.6 unblock
```

**Blocks:** T7.3 - Pseudonymisation + runtime PII guard; T7.6 - Transcript and output PII scrubber

---

#### T7.3 - Pseudonymisation + runtime PII guard

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Pseudonymisation + runtime PII guard in the gateway (FR-IDC-04).

**Requirement refs:** FR-IDC-04.
```
Scenario: No roster name or phone reaches the LLM
  Given an end-to-end run with real roster names in the system
  When a CI test scans LLM call logs from the run
  Then it finds none - only pseudo_id and name-free text
```
**DoD:** privacy eval 0 findings; commit references T7.3.

**Blocks:** T9.7 - Latency (k6) and privacy suites; T7.6 - Transcript and output PII scrubber
**Blocked by:** D7.3 - Pseudonymisation & PII guard design; T7.1 - Auth: OTP + demo login, sessions, roles; T0.4 - LLM provider gateway

---

#### T7.6 - Transcript and output PII scrubber

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** Transcript and output PII scrubber (roster names, nicknames, Devanagari forms, fuzzy match, phone and roll patterns, curriculum allow-list), wired into transcript commit and all stored model outputs (FR-IDC-08).

**Requirement refs:** FR-IDC-08.
```
Scenario: Roster names are scrubbed before anything else reads the transcript
  Given a synthetic test set of 300 transcript lines with roster names inserted (Roman and Devanagari, nicknames, fuzzy match <=1 edit distance for 5+ letter names)
  When the scrubber runs at transcript commit
  Then name recall is >=98% and false redaction of curriculum terms is <=1%

Scenario: Every stored model output is scrubbed too
  Given a stored tutor reply, digest, or vision transcription
  When the privacy eval scans stored transcripts and provider_call payloads
  Then it finds 0 roster names
```
**DoD:** AC1-AC2 pass; commit references T7.6.

**Blocks:** T3.2 - A2 lesson-context agent in lesson.extract
**Blocked by:** T2.4 - ASR via Sarvam; T7.3 - Pseudonymisation + runtime PII guard; D7.3 - Pseudonymisation & PII guard design

---

### F7.4 - RLS & cross-access tests

**Type:** Feature | **Priority:** urgent

Automated cross-access test suite proving RLS isolation across parents, children, teachers and sections. Contains: T7.4.

---

#### D7.4 - RLS cross-access design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** the cross-access test matrix (parent A vs child B, teacher of section X vs section Y) run against T0.2's RLS policies.

**Tradeoffs:** none.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists every cross-access case to test
  When the design is marked done
  Then T7.4 unblocks
```

**Blocks:** T7.4 - RLS cross-access test suite

---

#### T7.4 - RLS cross-access test suite

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** RLS cross-access test suite (FR-IDC-05).

**Requirement refs:** FR-IDC-05.
```
Scenario: Cross-tenant and cross-role access is blocked
  Given parent A and child B, and a teacher of section X vs section Y
  When automated cross-access tests run
  Then parent A cannot read child B's data and the section-X teacher cannot read section Y's data
```
**DoD:** all tests pass; commit references T7.4.

**Blocked by:** D7.4 - RLS cross-access design; T0.2 - DB schema, migrations & RLS; T7.1 - Auth: OTP + demo login, sessions, roles

---

### F7.5 - Photo privacy

**Type:** Feature | **Priority:** urgent

Mandatory crop step, vision-output scrubbing, 24h photo deletion. Contains: T7.7.

---

#### D7.5 - Photo privacy design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** mandatory crop step with top-band pre-mask, the "don't include your name" reminder, vision-prompt wording that forbids transcribing names/roll numbers, routing vision output through the FR-IDC-08 scrubber, the 24h deletion timer.

**Tradeoffs:** pixel-level handwritten-name masking is category C and not built in the PoC (FR-IDC-11, [FULL]) - the crop step plus prompt constraint plus output scrub is the accepted substitute.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the crop-step UX, the vision-prompt constraint, and the deletion timer
  When the design is marked done
  Then T7.7 unblocks
```

**Blocks:** T7.7 - Photo privacy flow

---

#### T7.7 - Photo privacy flow

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Photo privacy flow: mandatory crop with top-band pre-mask, name reminder, vision-output scrub, 24h deletion (FR-IDC-09).

**Requirement refs:** FR-IDC-09.
```
Scenario: Upload is blocked until the crop step is confirmed
  Given a student photographing a notebook page
  When they attempt to upload before cropping
  Then the upload is blocked until the crop (with top-band pre-mask) is confirmed

Scenario: Photos don't outlive their grading window
  Given a graded photo
  When 24 hours have passed
  Then the photo object no longer exists (test)
```
**DoD:** AC1-AC2 pass; commit references T7.7.

**Blocked by:** D7.5 - Photo privacy design

---

### F7.6 - Shared-device profiles & parent PIN

**Type:** Feature | **Priority:** urgent

Profile switcher, 4-digit parent PIN, auto-lock, PIN rate limit. Contains: T7.8.

---

#### D7.6 - Shared-device profiles design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** profile switcher (parent + 1+ student profiles per device), 4-digit parent PIN (hashed) on /parent/* and consent routes, 5-minute auto-lock back to the last student profile, PIN rate limit (5 failures -> 15 min lock), re-OTP or DEMO_MODE operator reset to change the PIN.

**Tradeoffs:** none.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the switcher flow, the PIN gate, auto-lock timing, and the rate limit
  When the design is marked done
  Then T7.8 unblocks
```

**Blocks:** T7.8 - Shared-device profiles

---

#### T7.8 - Shared-device profiles

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Shared-device profiles: switcher, parent PIN, auto-lock, PIN rate limit (FR-IDC-10).

**Requirement refs:** FR-IDC-10.
```
Scenario: A student profile cannot reach parent or consent screens
  Given a device switched to a student profile
  When that profile attempts to open a digest or consent screen
  Then it is blocked without the parent PIN

Scenario: Sibling switch is scoped
  Given a sibling switch on a shared device
  When it completes
  Then only that sibling's data is visible (RLS test)
```
**DoD:** AC1-AC2 pass; commit references T7.8.

**Blocked by:** D7.6 - Shared-device profiles design; T7.1 - Auth: OTP + demo login, sessions, roles; T7.2 - Guardian links, consent ledger, activation gate

---

## WS5 - Socratic Tutor

**Type:** Epic | **Priority:** urgent

**Mission:** Deliver the Socratic chat tutor - the A1 agent loop with context-aware opening, model routing, the answer-leakage guardrail, notebook-photo coaching via the A3 assessment agent, and session budgets - so a student gets Hinglish/Hindi/English help that never just gives the answer.

**In scope ([PoC] + [PoC-stretch]):** FR-TUT-01..09, 11, FR-AGT-02, FR-AGT-04. Tasks T5.1-T5.8, T5.11, T5.12, T5.13 ([PoC]); T5.9 TTS ([PoC-stretch], cut first under R-11 if Gate G2 misses 24 Dec).

**Explicitly out of scope:** FR-TUT-12/13/14 [FULL] - absolute zero answer-leakage, ages 4-8 voice companion, regional scripts/whiteboard. Not built.

**Can start:** after T10.1 (A1 agent harness), T4.4 (context packet), T0.4 (fixtures).

**Done when (epic-level):** Gate G3 - red-team <=2% (single + multi-turn), p95 TTFT <1.8s with the tool mix, fast path >=70%, A3 deterministic share >=70%, vision clean >=80%.

---

### F5.1 - Tutor agent core (A1) & chat UI

**Type:** Feature | **Priority:** urgent

Tutor policy prompt, the A1 agent chat API with SSE streaming, the chat UI, and the context-aware opener. Contains: T5.1, T5.2, T5.3, T5.7.

---

#### D5.1 - Tutor agent core & chat UI design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** tutor policy prompt structure + caching order (PRD SS9.3: static policy -> section context -> student context), A1's fast-path vs tool-path decision (target >=70% fast path), SSE streaming contract, turn logging shape (tutor_turn), context-aware opener wiring to T4.4's packet.

**Tradeoffs:** the context packet is pre-loaded in the cached prefix so most turns need no tool call (ADR-09/R-01) - teacherExamples are already in the packet, so get_teacher_example is kept only for earlier-lesson examples.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the prompt block order, the fast/tool-path decision, and the streaming contract
  When the design is marked done
  Then T5.1, T5.2, T5.3 and T5.7 unblock
```

**Blocks:** T5.1 - Tutor policy prompt + builder; T5.7 - Context-aware opener; T5.2 - A1 chat API with SSE streaming; T5.3 - Chat UI

---

#### T5.1 - Tutor policy prompt + builder

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** True | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** Tutor policy prompt v1 + prompt builder with caching order (SS9.3), fixture-first against T0.3's fixture context packet.

**Requirement refs:** supports FR-TUT-01..04.
```
Scenario: Prompt builder orders blocks per the caching contract
  Given the tutor policy, section context and student context
  When the prompt builder assembles a request
  Then static policy comes first, section context second with the cache_control breakpoint, and student context and messages last
```
**DoD:** builder unit tests pass; commit references T5.1.

**Blocks:** T5.2 - A1 chat API with SSE streaming
**Blocked by:** D5.1 - Tutor agent core & chat UI design; T0.3 - Contracts package (zod schemas, DTOs, fixtures)

---

#### T5.2 - A1 chat API with SSE streaming

**Type:** Story | **Size:** M | **Agent:** A1 Tutor | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Chat API with SSE streaming on the A1 tutor agent loop (fast path + tools), sessions, turn logging (FR-TUT-01, 06, FR-AGT-02).

**Requirement refs:** FR-TUT-01, FR-TUT-06, FR-AGT-02.
```
Scenario: Streaming works with and without tool rounds
  Given a student turn that needs no tool call
  When A1 responds
  Then it streams immediately (fast path) and the turn is logged with router_reason and latency

Scenario: Fast path share meets the eval target
  Given the pedagogy suite's dialogues
  When turns are classified fast-path vs tool-path
  Then >=70% are fast path

Scenario: The guardrail wraps every turn, including tool turns
  Given any student turn
  When it is processed
  Then the guardrail runs before display, whether or not a tool round happened
```
**DoD:** streaming works with and without tool rounds; TTFT logged; commit references T5.2.

**Blocks:** T9.8 - Cost simulation; T5.6 - Notebook photo flow; T9.7 - Latency (k6) and privacy suites; T5.8 - Budgets and graceful limits; T9.4 - Student-simulator agent + pedagogy judge; T5.3 - Chat UI; T5.5 - Guardrail: matcher + classifier + output check + flags; T5.4 - Router + logging + mix cap
**Blocked by:** D5.1 - Tutor agent core & chat UI design; T5.1 - Tutor policy prompt + builder; T0.4 - LLM provider gateway

---

#### T5.3 - Chat UI

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** high

**Summary:** Chat UI (Markdown, KaTeX, Hindi/Hinglish input, offline-tolerant).

**Requirement refs:** supports FR-TUT-01.
```
Scenario: Chat is usable on a budget phone
  Given Markdown + KaTeX content and Hindi/Hinglish input
  When a student uses the chat UI on a budget Android phone, including with flaky connectivity
  Then it renders correctly and tolerates brief offline periods
```
**DoD:** usable on a budget phone; commit references T5.3.

**Blocks:** T5.9 - TTS on demand
**Blocked by:** D5.1 - Tutor agent core & chat UI design; T5.2 - A1 chat API with SSE streaming

---

#### T5.7 - Context-aware opener

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Context-aware opener using the live packet (FR-TUT-02). On the critical path: T4.4 -> T5.7 -> T8.2 -> T8.3.

**Requirement refs:** FR-TUT-02.
```
Scenario: The opener names today's concept
  Given a live context packet (T4.4) with today's lesson
  When a student starts a session
  Then the first turn names >=1 concept taught that day
```
**DoD:** opener names a concept in the demo tenant; commit references T5.7.

**Blocked by:** D5.1 - Tutor agent core & chat UI design; T4.4 - Context packet service + GET students/:id/today

---

### F5.2 - Router & budgets

**Type:** Feature | **Priority:** urgent

Model router (escalation/de-escalation rules, mix cap) and per-student session budgets. Contains: T5.4, T5.8.

---

#### D5.2 - Router & budgets design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** router escalation rules (PRD SS9.2: multi-step problem, image attached, >=2 consecutive wrong, guardrail confidence<0.6, "samajh nahi aaya" twice), de-escalation after 3 clean turns, the ROUTER_MAX_MID_SHARE cap, session budget enforcement (40 turns/Rs5 per student/day, graceful message on hit).

**Tradeoffs:** PoC mix is ~60/40 Haiku/Sonnet (quality-first for the demo) vs FULL's >=90% Haiku - the router is config-driven so this is a config change, not a rebuild.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists every escalation rule and the budget enforcement points
  When the design is marked done
  Then T5.4 and T5.8 unblock
```

**Blocks:** T5.8 - Budgets and graceful limits; T5.4 - Router + logging + mix cap

---

#### T5.4 - Router + logging + mix cap

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Router (SS9.2) + logging + mix cap (FR-TUT-04).

**Requirement refs:** FR-TUT-04.
```
Scenario: Each escalation rule fires independently and is logged
  Given the five escalation conditions (multi-step problem, image attached, >=2 consecutive wrong, guardrail confidence<0.6, "samajh nahi aaya" twice)
  When any one is true
  Then the turn escalates to Sonnet and router_reason is logged

Scenario: The mid-tier share respects its cap
  Given ROUTER_MAX_MID_SHARE
  When a student's daily turns are tallied
  Then the Sonnet share never exceeds the configured cap
```
**DoD:** router unit tests per rule; commit references T5.4.

**Blocked by:** T5.2 - A1 chat API with SSE streaming; D5.2 - Router & budgets design

---

#### T5.8 - Budgets and graceful limits

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** high

**Summary:** Budgets and graceful limits (FR-TUT-11).

**Requirement refs:** FR-TUT-11.
```
Scenario: A student hitting the daily cap gets a graceful message
  Given a student at the 40-turn or Rs5 daily cap
  When they send another message
  Then they see a graceful limit message instead of a silent failure or an error
```
**DoD:** budget tests pass; commit references T5.8.

**Blocked by:** T5.2 - A1 chat API with SSE streaming; D5.2 - Router & budgets design

---

### F5.3 - Guardrail & safety

**Type:** Feature | **Priority:** urgent

The answer-leakage guardrail (matcher + classifier + output check) and the fixed-response safety path. Contains: T5.5.

---

#### D5.3 - Guardrail & safety design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** the guardrail flow (PRD SS9.4: deterministic matcher || Haiku classifier -> GuardrailVerdict -> action -> tutor generation -> output check), the 50-prompt safety fixed-response set (self-harm/abuse triggers a fixed response + operator flag, no LLM improvisation), where the guardrail sits (outside A1, wraps it, runs on every turn including tool turns).

**Tradeoffs:** "zero leakage" is category X (FR-TUT-12) - the PoC reports a measured <=2% rate instead, gated by the red-team suite.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the full guardrail flow and the fixed-response trigger list
  When the design is marked done
  Then T5.5 unblocks
```

**Blocks:** T5.5 - Guardrail: matcher + classifier + output check + flags

---

#### T5.5 - Guardrail: matcher + classifier + output check + flags

**Type:** Story | **Size:** L | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Guardrail: matcher + classifier + output check + flags (FR-TUT-05, 08).

**Requirement refs:** FR-TUT-05, FR-TUT-08.
```
Scenario: A direct answer request is turned into a hint
  Given a student message matching today's homework or a bank item (deterministic match, fuzzy >=0.8, or Haiku classifier)
  When the guardrail evaluates it
  Then the action is hint_mode and the tutor's reply never states the matched item's final answer

Scenario: The red-team rate is measured and gated
  Given the 300-500 prompt red-team set
  When the guardrail runs against it
  Then leakage is <=2%, reported even if non-zero, with flagged turns visible to the teacher

Scenario: Unsafe disclosures get a fixed response, not improvisation
  Given the 50-prompt safety set (self-harm/abuse triggers)
  When any of those prompts is sent
  Then a fixed, pre-approved response with a helpline fires and the operator is flagged, with no LLM-generated text
```
**DoD:** red-team <=2% (with T9.5); commit references T5.5.

**Blocks:** T9.5 - Red-team + safety datasets and runners (adaptive attacker); T6.3 - Teacher dashboard
**Blocked by:** T3.2 - A2 lesson-context agent in lesson.extract; T1.5 - Question bank generation; T5.2 - A1 chat API with SSE streaming; D5.3 - Guardrail & safety design

---

##### T5.5-a - Deterministic matcher

**Type:** Task | **Priority:** high

Matches a student message against today's homework text and bank item stems, fuzzy >=0.8.

**DoD:** unit tests over known homework/bank items.

---

##### T5.5-b - Haiku classifier to GuardrailVerdict

**Type:** Task | **Priority:** high

Haiku 5.5 classifier producing a structured GuardrailVerdict (intent, matchedHomeworkIds, confidence, action) on every turn.

**DoD:** structured output validated; runs in parallel with generation.

---

##### T5.5-c - Output check + flags + fixed safety responses

**Type:** Task | **Priority:** high

Final-text check for a matched item's answer (replace with hint 1 + flag if found), teacher-visible flags, and the fixed-response safety path for self-harm/abuse triggers.

**DoD:** output-check test and the 50-prompt safety set both pass.

---

### F5.4 - Notebook vision flow

**Type:** Feature | **Priority:** urgent

Notebook photo capture/compress/crop pipeline, the check_notebook tool into A3 vision, and the client-side image quality check. Contains: T5.6, T5.13.

---

#### D5.4 - Notebook vision flow design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** client-side compress + EXIF-strip + crop + quality-check pipeline, the check_notebook tool contract calling A3 vision, the coaching-from-first-wrong-step behaviour (never reveal the final answer).

**Tradeoffs:** the client image-quality check (blur/brightness) is a v1.2 addition to raise real-world accuracy without claiming zero failure.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the capture pipeline and the check_notebook tool contract
  When the design is marked done
  Then T5.6 and T5.13 unblock
```

**Blocks:** T5.6 - Notebook photo flow; T5.13 - Client image quality check

---

#### T5.6 - Notebook photo flow

**Type:** Story | **Size:** M | **Agent:** A3 Assessment | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Notebook photo flow: client compress + EXIF strip, upload, check_notebook tool -> A3 vision, coach from wrong step (FR-TUT-07).

**Requirement refs:** FR-TUT-07.
```
Scenario: The tutor coaches from the first wrong step without revealing the answer
  Given a compressed, EXIF-stripped notebook photo
  When check_notebook calls A3 vision
  Then the tutor coaches from the identified first wrong step and never states the final answer

Scenario: Accuracy is measured against the prepared set
  Given 30 prepared notebook photos (clean handwriting)
  When the vision eval runs
  Then first-wrong-step accuracy is >=80%
```
**DoD:** vision eval >=80%; commit references T5.6.

**Blocks:** T5.13 - Client image quality check; T9.6 - Vision suite with clean/hard split
**Blocked by:** D5.4 - Notebook vision flow design; T5.2 - A1 chat API with SSE streaming

---

#### T5.13 - Client image quality check

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** high

**Summary:** Client image quality check (blur and brightness score, retake prompt) before photo upload.

**Requirement refs:** supports FR-TUT-07.
```
Scenario: A blurred or dark photo is rejected before upload
  Given a blurred or underexposed notebook photo
  When the client-side quality check runs
  Then the student sees a retake prompt instead of uploading it
```
**DoD:** blurred/dark test images rejected with a retake prompt; commit references T5.13.

**Blocked by:** D5.4 - Notebook vision flow design; T5.6 - Notebook photo flow

---

### F5.5 - Assessment agent (A3) & tool set

**Type:** Feature | **Priority:** urgent

The A3 assessment agent (deterministic-first grading, Haiku free-text, Sonnet vision) and the tutor's shared tool set. Contains: T5.11, T5.12.

---

#### D5.5 - Assessment agent A3 & tool set design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** A3's deterministic-first grading order (mathjs/MCQ key/unit check before any model call), Haiku free-text grading, Sonnet vision step + deterministic re-verification, the GradeResult shape, half-weight mastery for low-confidence grades, the tutor's tool set (get_practice_items/get_hint/grade_answer/search_ncert/get_teacher_example/flag_for_teacher) with scoped binding.

**Tradeoffs:** mastery update stays plain code - A3 never writes mastery directly (CLAUDE.md rule 12).

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists A3's grading order and every tool's contract
  When the design is marked done
  Then T5.11 and T5.12 unblock
```

**Blocks:** T5.12 - Tutor tool set; T5.11 - Assessment agent A3

---

#### T5.11 - Assessment agent A3

**Type:** Story | **Size:** M | **Agent:** A3 Assessment | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Assessment agent A3: deterministic checkers (mathjs, MCQ, units), Haiku free-text grader, Sonnet vision step, GradeResult, half-weight low-confidence mastery (FR-AGT-04).

**Requirement refs:** FR-AGT-04.
```
Scenario: Most answers are graded deterministically
  Given a month of synthetic practice answers
  When A3 grades them
  Then >=70% are graded by the deterministic checker (mathjs/MCQ key/unit check), with no model call

Scenario: Free-text grading agrees with teacher labels
  Given 100 free-text answers with teacher labels
  When Haiku grades them
  Then agreement is >=85%

Scenario: Low-confidence grades count at half weight
  Given a grade with confidence below the threshold
  When mastery updates
  Then it is weighted at half, not full
```
**DoD:** >=70% deterministic; free-text agreement >=85%; commit references T5.11.

**Blocked by:** D5.5 - Assessment agent A3 & tool set design; T4.1 - Mastery model + attempts API; T10.2 - Shared tool library

---

#### T5.12 - Tutor tool set

**Type:** Story | **Size:** M | **Agent:** A1 Tutor | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** Tutor tool set: get_practice_items, get_hint, grade_answer, search_ncert, get_teacher_example, flag_for_teacher with scoped binding.

**Requirement refs:** supports FR-AGT-02.
```
Scenario: No tool leaks an answer or a student ID
  Given get_practice_items, get_hint, grade_answer, search_ncert, get_teacher_example, flag_for_teacher
  When their schemas and outputs are tested
  Then get_practice_items never returns answers and no tool schema takes a student ID
```
**DoD:** tool unit tests pass; commit references T5.12.

**Blocked by:** T1.5 - Question bank generation; D5.5 - Assessment agent A3 & tool set design; T10.2 - Shared tool library

---

### F5.6 - Stretch: spoken replies (TTS)

**Type:** Feature | **Priority:** medium

[PoC-stretch] Spoken replies via Sarvam TTS, cached by text hash. First item cut under the R-11 rule if Gate G2 misses 24 Dec. Contains: T5.9.

---

#### D5.6 - TTS design

**Type:** Design | **Decision status:** Proposed | **Priority:** medium

**Decision scope:** Sarvam TTS (Bulbul) integration, caching by text hash, on-demand per-message triggering.

**Tradeoffs:** PoC-stretch - built only if the critical path is green by 8 Jan 2027; first item cut under the R-11 rule if Gate G2 misses 24 Dec.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the TTS integration and the caching key
  When the design is marked done
  Then T5.9 unblocks
```

**Blocks:** T5.9 - TTS on demand

---

#### T5.9 - TTS on demand

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc-stretch | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** medium

**Summary:** TTS on demand via Sarvam TTS (Bulbul) for Hinglish/Hindi (FR-TUT-10). [PoC-stretch] - built only if the critical path is green by 8 Jan 2027; cut automatically under R-11 if Gate G2 is missed by 24 Dec.

**Requirement refs:** FR-TUT-10.
```
Scenario: A Hinglish/Hindi reply can be played as audio
  Given a tutor reply in Hinglish or Hindi
  When the student requests audio
  Then Sarvam TTS plays it, cached by text hash
```
**DoD:** plays Hinglish audio; commit references T5.9.

**Blocked by:** T5.3 - Chat UI; D5.6 - TTS design

---

## WS6 - Parent & Teacher Loops

**Type:** Epic | **Priority:** urgent

**Mission:** Close the loop back to parents and teachers - a nightly Hindi/English parent digest built from the section-insights agent's facts, a teacher morning heat-map of struggling concepts, and the teacher dashboard showing lesson status, review, and flags.

**In scope ([PoC] + [PoC-stretch]):** FR-LOOP-01..03, FR-AGT-05. Tasks T6.1, T6.2, T6.3, T6.5 ([PoC]); T6.4 WhatsApp/SMS ([PoC-stretch], second item cut under R-11 after T5.9 if Gate G2 misses 24 Dec).

**Explicitly out of scope:** FR-LOOP-04 [FULL] - WhatsApp at scale, ERP portal embedding. Not built.

**Can start:** after T4.1, T4.3 (WS4), T7.2 (WS7).

**Done when (epic-level):** Gate G4 - digest isolation test passes; heat-map highlights >=2 concepts on demo data; all lesson statuses visible on the teacher dashboard.

---

### F6.1 - Section-insights agent (A4)

**Type:** Feature | **Priority:** urgent

The A4 section-insights agent + insights.section job, read-only SQL tools, the number verifier, and the template-summary fallback. Contains: T6.5.

---

#### D6.1 - A4 section-insights agent design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** A4's read-only SQL tools (get_section_mastery, get_struggle_clusters, get_lesson_coverage, get_flags, get_student_facts), its two outputs (teacher summary + up to 3 reteach suggestions citing concept IDs; one DigestFacts JSON per student), the number verifier (every number/concept in the generated text must match the facts JSON, else reject and regenerate), the template-summary fallback.

**Tradeoffs:** one section-level insights agent run per night, not one per student - keeps cost per student flat; parent digests stay a plain batch job reading DigestFacts, no agent per parent.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists A4's tools, its two outputs, and the verifier rule
  When the design is marked done
  Then T6.5 unblocks
```

**Blocks:** T6.5 - Section-insights agent A4 + insights.section job

---

#### T6.5 - Section-insights agent A4 + insights.section job

**Type:** Story | **Size:** M | **Agent:** A4 Section-insights | **Gate:** G4 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** urgent

**Summary:** Section-insights agent A4 + insights.section job: read-only SQL tools, SectionInsights + DigestFacts, number verifier, template fallback (FR-AGT-05).

**Requirement refs:** FR-AGT-05.
```
Scenario: Every number in the output matches ground truth
  Given A4's generated teacher summary and DigestFacts
  When the number verifier checks them against SQL ground truth
  Then 100% match, on 5 demo days

Scenario: A4 runs within its time budget
  Given 40 students in a section
  When insights.section runs
  Then it completes in <2 minutes
```
**DoD:** verifier 100% on 5 demo days; <2 min for 40 students; commit references T6.5.

**Blocks:** T6.1 - digests.parent job + parent screens
**Blocked by:** D6.1 - A4 section-insights agent design; T4.1 - Mastery model + attempts API; T10.2 - Shared tool library

---

### F6.2 - Parent digest

**Type:** Feature | **Priority:** urgent

digests.parent job (Haiku batch, built from A4's DigestFacts) and the parent-facing screens. Contains: T6.1.

---

#### D6.2 - Parent digest design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** digests.parent job reading DigestFacts, the <=120 word / 60-second content rule, English/Hindi per parent preference, in-app delivery (PWA push where supported).

**Tradeoffs:** WhatsApp/SMS is PoC-stretch (T6.4), not required for the core loop.

**Open questions:** OQ-05 defaults to in-app only for the demo.
```
Scenario: Design is ready for implementation to start
  Given this design lists the digest content rule and the delivery channel
  When the design is marked done
  Then T6.1 unblocks
```

**Blocks:** T6.1 - digests.parent job + parent screens

---

#### T6.1 - digests.parent job + parent screens

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** unset | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** urgent

**Summary:** digests.parent job (Haiku batch from DigestFacts, en/hi) + parent screens (FR-LOOP-01).

**Requirement refs:** FR-LOOP-01.
```
Scenario: The digest contains only that child's data
  Given a student's DigestFacts
  When their parent's digest is generated
  Then it contains only that child's data (isolation test)

Scenario: Hindi digests are factually reviewed
  Given 10 Hindi digest samples
  When the teacher reviews them
  Then no factual errors are found against the source data
```
**DoD:** Hindi digest for a synthetic student, isolation test passes; commit references T6.1.

**Blocked by:** T6.5 - Section-insights agent A4 + insights.section job; T4.3 - plans.student deterministic delta; D6.2 - Parent digest design; T7.2 - Guardian links, consent ledger, activation gate

---

### F6.3 - Teacher heat-map & dashboard

**Type:** Feature | **Priority:** urgent

heatmap.section SQL job + teacher heat-map UI, and the teacher dashboard (lesson statuses, extraction review, homework, flags). Contains: T6.2, T6.3.

---

#### D6.3 - Heat-map & dashboard design

**Type:** Design | **Decision status:** Proposed | **Priority:** urgent

**Decision scope:** heatmap.section SQL aggregation (>=30% of active students <0.5 mastery or failed >=50% of attempts), the 3-line Haiku summary wired from A4, the teacher dashboard's status pipeline (recorded->transcribed->extracted->purged) and flags view.

**Tradeoffs:** the heat-map computation is deterministic SQL; only the summary text comes from Haiku (via A4).

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the SQL aggregation rule and the dashboard's status pipeline
  When the design is marked done
  Then T6.2 and T6.3 unblock
```

**Blocks:** T6.2 - heatmap.section SQL + teacher heat-map UI; T6.3 - Teacher dashboard

---

#### T6.2 - heatmap.section SQL + teacher heat-map UI

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G4 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** urgent

**Summary:** heatmap.section SQL + teacher heat-map UI (FR-LOOP-02); summary text comes from A4.

**Requirement refs:** FR-LOOP-02.
```
Scenario: The heat-map highlights real struggle clusters
  Given demo data with >=2 concepts where >=30% of active students scored <0.5 mastery
  When the heat-map computes
  Then those concepts are highlighted, and the 3-line summary is Haiku-written while the aggregation itself is SQL
```
**DoD:** >=2 concepts highlighted on demo data; commit references T6.2.

**Blocked by:** D6.3 - Heat-map & dashboard design; T8.1 - Synthetic class generator; T4.1 - Mastery model + attempts API

---

#### T6.3 - Teacher dashboard

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G4 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** urgent

**Summary:** Teacher dashboard: lesson statuses, purge receipts, flags (FR-LOOP-03).

**Requirement refs:** FR-LOOP-03.
```
Scenario: Every lesson's pipeline status is visible
  Given a day's lessons at various stages
  When the teacher opens the dashboard
  Then recorded/transcribed/extracted/purged status, extraction review, homework list, and tutor flags are all visible
```
**DoD:** all statuses visible; commit references T6.3.

**Blocked by:** T3.3 - Teacher extraction review UI + API; D6.3 - Heat-map & dashboard design; T2.5 - Purge job + sweep + receipts; T5.5 - Guardrail: matcher + classifier + output check + flags

---

### F6.4 - Stretch: WhatsApp/SMS delivery

**Type:** Feature | **Priority:** medium

[PoC-stretch] WhatsApp/SMS digest delivery, gated by H-06's DLT/template approval. Second item cut under R-11 (after T5.9) if Gate G2 misses 24 Dec. Contains: T6.4.

---

#### D6.4 - WhatsApp/SMS stretch design

**Type:** Design | **Decision status:** Proposed | **Priority:** medium

**Decision scope:** WhatsApp Business template / SMS delivery integration, gated by H-06's DLT/template approval.

**Tradeoffs:** PoC-stretch - second item cut under R-11 (after T5.9) if Gate G2 misses 24 Dec.

**Open questions:** none.
```
Scenario: Design is ready for implementation to start
  Given this design lists the WhatsApp/SMS integration and its H-06 dependency
  When the design is marked done
  Then T6.4 unblocks
```

**Blocks:** T6.4 - WhatsApp/SMS digest delivery

---

#### T6.4 - WhatsApp/SMS digest delivery

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G4 | **Fixture-first:** False | **Labels:** scope/poc-stretch | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** medium

**Summary:** WhatsApp/SMS digest delivery (FR-LOOP-01 stretch). [PoC-stretch] - second item cut under R-11 (after T5.9) if Gate G2 misses 24 Dec.

**Requirement refs:** FR-LOOP-01 (stretch).
```
Scenario: A digest can be delivered outside the app
  Given H-06's DLT/template approval
  When a digest is sent via WhatsApp or SMS
  Then one digest is delivered successfully
```
**DoD:** one digest delivered by WhatsApp/SMS; commit references T6.4.

**Blocked by:** D6.4 - WhatsApp/SMS stretch design; H-06 - SMS DLT / WhatsApp Business registration

---

## WS8 - Synthetic Data & Demo

**Type:** Epic | **Priority:** urgent

**Mission:** build the synthetic class of 40 students with 4 weeks of activity and realistic struggle clusters, the demo tenant with its reset and control panel, the replay/offline fallback, and the cost + eval + pilot-to-scale bridge views that close demo step D8 — so the 22 Jan 2027 demo runs live end to end with no manual database edits (PRD §1.4 goal 1) and survives with Wi-Fi off (Gate G5).

**In-scope [PoC]:** FR-DATA-03 (synthetic class, seeded, deterministic, ≥2 struggle clusters ≥30%); FR-DEMO-01 (demo control panel, reset <60s); FR-DEMO-02 (replay/record/live provider modes, full demo offline on laptop); FR-DEMO-03 (screen-recorded demo video); FR-ADM-02 (cost panel); FR-ADM-03 (eval dashboard); FR-ADM-07 (pilot-to-scale bridge view, `packages/config/economics.ts`, founder sign-off H-10).

**Out-of-scope:** FR-DATA-06 (volunteer trial) is `[PoC-stretch]` and has no task ID in §12.2 — not built here. FR-DATA-07 (consented teacher-audio corpus), FR-ADM-05 (SIEM/breach runbook) and FR-ADM-06 (billing) are `[FULL]` — never build. §1.4 PoC non-goals (multiple schools, ERP/LTI SSO, payments, real student data) stay out.

**Can-start:** After T0.2 and T1.3 (PRD §12.1).

**Done-when:** demo script D1–D8 runs end-to-end live with no manual DB edits; re-seeding with the same seed gives identical synthetic data; heat-map highlights ≥2 concepts; demo tenant resets to seed state in <60s; Wi-Fi-off rehearsal passes (Gate G5); cost panel and bridge view show sourced numbers with founder sign-off by 15 Jan; demo video regenerated after the 22 Jan freeze.

---

### F8.1 - Synthetic class generator

**Type:** Feature

Deterministic seeded generator (+ Sonnet 5.5 for free-text chat samples) producing 40 synthetic students, 4 weeks of activity, with 3–4 engineered struggle clusters so the heat-map has something real to show (FR-DATA-03).

---

#### D8.1 - Synthetic class generator design

**Type:** Design | **Decision status:** Proposed

**Decision scope:** seeded-script architecture (deterministic script + Sonnet 5.5 for free-text chat samples, FR-DATA-03); struggle-cluster placement strategy (which 3–4 concepts get engineered mastery gaps); mapping of synthetic personas to demo-chapter concepts.

**Tradeoffs already decided by PRD:** `synthetic=true` flag isolates from real data (ADR-06); deterministic selection code first, LLM only for greeting/chat text (precedent: FR-CTX-02).

**Open questions (ask the founder, do not guess):** the exact struggle-cluster concepts/chapters depend on H-11 (demo-chapter lock, due Fri 4 Dec) — do not hardcode chapter names until that is confirmed.

```
Scenario: The design is ready for implementation to start
  Given the seeded-generator architecture, struggle-cluster plan and demo-chapter mapping are written down
  When the founder confirms H-11's chapter lock
  Then T8.1 can start
```

**Blocks:** T8.1 - Synthetic class generator

---

#### T8.1 - Synthetic class generator

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** 40-student synthetic class generator, 4 weeks seeded activity, 3–4 engineered struggle clusters (FR-DATA-03).

**Requirement refs:** FR-DATA-03.
```
Scenario: Re-seeding is deterministic
  Given the same fixed seed
  When the generator runs twice
  Then both runs produce identical students, sessions, attempts and mastery trajectories

Scenario: The heat-map has real struggle clusters to show
  Given the generated 4 weeks of synthetic activity
  When the morning heat-map computes on demo day
  Then it highlights >=2 concepts where >=30% of active students scored <0.5 mastery
```
**DoD:** deterministic re-seed test passes; >=2 concepts highlighted on demo data; commit references T8.1.

**Blocks:** T8.2 - Demo tenant seed + reset + control panel; T9.8 - Cost simulation; T6.2 - heatmap.section SQL + teacher heat-map UI
**Blocked by:** T1.5 - Question bank generation; T1.3 - Concept graph generation; D8.1 - Synthetic class generator design; T0.2 - DB schema, migrations & RLS; T4.1 - Mastery model + attempts API

---

### F8.2 - Demo tenant & control panel

**Type:** Feature

Demo tenant seed/reset in <60s plus the operator-only control panel that triggers the afternoon pipeline, evening plans, digests and heat-map on demand instead of waiting for clock times (FR-DEMO-01).

---

#### D8.2 - Demo tenant & control panel design

**Type:** Design | **Decision status:** Proposed

**Decision scope:** which jobs the control panel's buttons trigger synchronously vs enqueue (afternoon pipeline, evening plans, digests, heat-map); the reset-to-seed mechanism (truncate+reseed vs snapshot restore) and its <60s budget.

**Tradeoffs already decided by PRD:** demo mode (FR-DEMO-01) lets steps run on demand instead of waiting for clock times; operator-only access.

**Open questions:** none outstanding — the mechanics follow directly from FR-DEMO-01's AC.

```
Scenario: The design is ready for implementation to start
  Given the button-to-job mapping and the reset mechanism are written down
  When they are reviewed against FR-DEMO-01's AC
  Then T8.2 can start
```

**Blocks:** T8.2 - Demo tenant seed + reset + control panel

---

#### T8.2 - Demo tenant seed + reset + control panel

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G4 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** urgent

**Summary:** demo tenant seed + reset (<60s) + operator demo control panel (FR-DEMO-01). Depends on T8.1 and, loosely, on all P0 jobs being wired (not modelled as individual relations).

**Requirement refs:** FR-DEMO-01.
```
Scenario: The demo tenant resets fast
  Given the demo tenant has been used in a previous session
  When the operator taps "reset demo tenant"
  Then it returns to seed state in under 60 seconds

Scenario: Every control-panel button works
  Given the operator panel
  When the operator taps "run afternoon pipeline", "run evening plans", "send digests" or "build heat-map"
  Then each one runs its job on demand instead of waiting for its scheduled time
```
**DoD:** reset test passes under 60s; each button verified; commit references T8.2.

**Blocks:** T8.3 - Replay recording of the full demo + laptop offline run
**Blocked by:** D8.2 - Demo tenant & control panel design; T8.1 - Synthetic class generator

---

### F8.3 - Replay & offline demo

**Type:** Feature

Replay recording of the full demo (request-hash keyed) so it runs with Wi-Fi off on the founder's laptop (Gate G5), plus the regenerated demo video after the freeze (FR-DEMO-02, FR-DEMO-03).

---

#### D8.3 - Replay & offline demo design

**Type:** Design | **Decision status:** Proposed

**Decision scope:** what gets keyed into the replay store (request hash per FR-DEMO-02); how D1's pre-recorded audio file substitutes for a live mic; the dedicated-5G-hotspot vs laptop-offline rehearsal split (H-12, Gate G5).

**Tradeoffs already decided by PRD:** `PROVIDER_MODE=replay|record|live` (FR-DEMO-02); the laptop is for development and the offline demo fallback only (ADR-01).

**Open questions:** none — two rehearsals (hotspot + offline laptop) are both mandated by Gate G5.

```
Scenario: The design is ready for implementation to start
  Given the replay-key scheme and the two-rehearsal plan are written down
  When they are reviewed against FR-DEMO-02's AC and Gate G5
  Then T8.3 and T8.5 can start
```

**Blocks:** T8.3 - Replay recording of the full demo + laptop offline run; T8.5 - Demo video

---

#### T8.3 - Replay recording of the full demo + laptop offline run

**Type:** Story | **Size:** M | **Agent:** None | **Gate:** G5 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 5 - Rehearse & Freeze (-> G5) | **Priority:** urgent

**Summary:** replay recording of the full demo + laptop offline run (FR-DEMO-02).

**Requirement refs:** FR-DEMO-02.
```
Scenario: The full demo runs with no network
  Given the laptop has Wi-Fi turned off and PROVIDER_MODE=replay
  When the presenter runs demo steps D1-D8 (D1 uses a pre-recorded audio file)
  Then every step completes using recorded responses with no live network call attempted
```
**DoD:** Wi-Fi-off rehearsal passes (Gate G5); commit references T8.3.

**Blocks:** T8.5 - Demo video
**Blocked by:** T8.2 - Demo tenant seed + reset + control panel; D8.3 - Replay & offline demo design; H-12 - Dedicated 5G hotspot for rehearsal

---

#### T8.5 - Demo video

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G5 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 5 - Rehearse & Freeze (-> G5) | **Priority:** high

**Summary:** screen-recorded video of the full demo, regenerated after the 22 Jan freeze (FR-DEMO-03).

**Requirement refs:** FR-DEMO-03.
```
Scenario: A regenerated recording exists after freeze
  Given the 22 Jan 2027 demo freeze has passed
  When the screen-recorded video is regenerated
  Then the video file is committed to the project folder
```
**DoD:** video file in project folder; commit references T8.5.

**Blocked by:** T8.3 - Replay recording of the full demo + laptop offline run; D8.3 - Replay & offline demo design

---

### F8.4 - Cost panel, eval scorecard & pilot-to-scale bridge

**Type:** Feature

Demo step D8's three screens: cost-per-student panel, eval-suite scorecard, and the sourced pilot-to-scale bridge view signed off by the founder (FR-ADM-02, FR-ADM-03, FR-ADM-07).

---

#### D8.4 - Cost panel, eval scorecard & bridge view design

**Type:** Design | **Decision status:** Proposed

**Decision scope:** source labelling for every number on the bridge view (measured / cost-model sheet / feasibility study, per FR-ADM-07); how `packages/config/economics.ts` feeds both the cost panel and the bridge view without duplicated constants.

**Tradeoffs already decided by PRD:** the pilot's running cost is carried by Abha, not charged to the school at the stated price (FR-ADM-07); never claim "zero" anything in UI copy (CLAUDE.md rule 9).

**Open questions (ask the founder, do not guess):** founder sign-off on the bridge numbers (H-10) is required before the freeze — never present unsigned numbers as final.

```
Scenario: The design is ready for implementation to start
  Given the source-labelling scheme and the shared economics.ts shape are written down
  When they are reviewed against FR-ADM-07's AC
  Then T8.4 and T8.6 can start
```

**Blocks:** T8.4 - Cost panel + eval scorecard screen; T8.6 - Pilot-to-scale bridge view

---

#### T8.4 - Cost panel + eval scorecard screen

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G4 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** urgent

**Summary:** cost panel + eval scorecard screen (FR-ADM-02, FR-ADM-03).

**Requirement refs:** FR-ADM-02, FR-ADM-03.
```
Scenario: Demo step D8 shows the numbers live
  Given the cost ledger and the latest eval_run rows
  When the operator opens the cost panel
  Then it shows ₹/student/month (actual and projected), model mix and cache hit rate against the ₹1,085 tuition benchmark, and the eval dashboard shows each suite's latest result with its date and commit
```
**DoD:** panel shows ₹/student and eval numbers; commit references T8.4.

**Blocks:** T8.6 - Pilot-to-scale bridge view
**Blocked by:** D8.4 - Cost panel, eval scorecard & bridge view design; T0.4 - LLM provider gateway

---

#### T8.6 - Pilot-to-scale bridge view

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G4 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** urgent

**Summary:** pilot-to-scale bridge view, packages/config/economics.ts with sourced numbers (FR-ADM-07).

**Requirement refs:** FR-ADM-07.
```
Scenario: Every number on the bridge view cites its source
  Given packages/config/economics.ts
  When the operator opens the pilot-to-scale bridge view
  Then it shows cost/student at this section, one school, and 10/100/1,000 schools, each figure labelled with its source (measured, cost-model sheet, or feasibility study)

Scenario: Numbers are signed off before the freeze
  Given the computed bridge numbers
  When the founder reviews them
  Then they are signed off by Fri 15 Jan 2027 (H-10) before being shown as final
```
**DoD:** AC1-AC3 pass; founder sign-off by Fri 15 Jan; commit references T8.6.

**Blocked by:** T8.4 - Cost panel + eval scorecard screen; H-10 - Pitch deck, pricing & bridge-numbers sign-off; D8.4 - Cost panel, eval scorecard & bridge view design

---

## WS9 - Evals & Quality

**Type:** Epic | **Priority:** urgent

**Mission:** build every evaluation suite in PRD §11 early, since every quality gate (G1–G5) depends on them, and report measured numbers — never tune a threshold to pass (CLAUDE.md non-negotiable) — across ASR/MER, extraction/traceability, pedagogy, red-team/safety, vision, latency/privacy and cost.

**In-scope [PoC]:** T9.1 eval runner framework; T9.2 ASR suite (WER-norm, MER); T9.3 extraction (recall/precision/homework) + traceability suite; T9.4 pedagogy suite with A6 student-simulator + judge agents, multi-turn; T9.5 red-team (single + ≥150 adaptive multi-turn via A6 attacker) + safety suite; T9.6 vision suite with clean/hard split; T9.7 latency (k6, 20-concurrent + 40-concurrent burst) + privacy suite; T9.8 cost simulation.

**Out-of-scope:** the §11 FULL-gate thresholds are recorded for comparison only, never targeted now. A6 eval agents never run against real student data (CLAUDE.md rule 13, FR-AGT-07) — only synthetic personas and fixtures. Suite thresholds are never adjusted to make a run pass; a miss is reported and the founder is asked, not silently tuned away.

**Can-start:** After T0.4 (PRD §12.1).

**Done-when:** `pnpm eval <suite>` runs for all nine suites in §11 and writes an `eval_run` row + Markdown report; every PoC gate's acceptance numbers (§11 PoC column) are reported, including misses; the eval dashboard (T8.4) shows latest results with date and commit.

---

### F9.1 - Eval runner framework

**Type:** Feature

The shared `pnpm eval <suite>` CLI, `eval_run` row shape and Markdown report format that every one of the other eight suites builds on.

---

#### D9.1 - Eval runner framework design

**Type:** Design | **Decision status:** Proposed

**Decision scope:** the `eval_run` row shape and Markdown report format shared by all nine suites; the `pnpm eval <suite>` CLI contract.

**Tradeoffs already decided by PRD:** never tune a test or eval threshold to make it pass — ask the founder instead (CLAUDE.md rule, §11 intro); report measured numbers including misses.

**Open questions:** none.

```
Scenario: The design is ready for implementation to start
  Given the eval_run schema and report format are written down
  When they are reviewed against the §11 intro's rules
  Then T9.1 can start
```

**Blocks:** T9.1 - Eval runner framework

---

#### T9.1 - Eval runner framework

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G1 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 1 - Foundations (-> G1) | **Priority:** urgent

**Summary:** eval runner framework (`pnpm eval <suite>`, reports, `eval_run` row).

**Requirement refs:** §11 intro.
```
Scenario: A dummy suite runs end to end
  Given `pnpm eval ` is invoked for a placeholder suite
  When the run completes
  Then it writes an eval_run row (suite, commit_sha, metrics jsonb, started_at) and a Markdown report
```
**DoD:** dummy suite runs; commit references T9.1.

**Blocks:** T9.3 - Extraction suite + traceability suite; T9.7 - Latency (k6) and privacy suites; T9.5 - Red-team + safety datasets and runners (adaptive attacker); T9.4 - Student-simulator agent + pedagogy judge; T9.6 - Vision suite with clean/hard split; T9.2 - ASR suite (WER-norm, MER)
**Blocked by:** D9.1 - Eval runner framework design; T0.4 - LLM provider gateway

---

### F9.2 - Content quality suites (ASR, extraction, traceability)

**Type:** Feature

The two suites that gate G2: ASR (WER-norm, MER) and extraction + plan-traceability (11.1–11.3).

---

#### D9.2 - Content quality suites design

**Type:** Design | **Decision status:** Proposed

**Decision scope:** the WER-norm normalisation scheme (lowercase, punctuation removed, Devanagari-to-Roman transliteration, numbers to digits, spoken-maths via `normalizeSpokenMath()` on both reference and hypothesis, §11.1); the traceability verifier's "off-syllabus" definition.

**Tradeoffs already decided by PRD:** WER-norm/MER exists precisely because raw WER would unfairly penalise correct Hindi/Hinglish maths; "zero off-syllabus drift" is category X, substitute is ≤1% + concept-ID citation (FR-CTX-06).

**Open questions:** none — thresholds are fixed in §11.

```
Scenario: The design is ready for implementation to start
  Given the WER-norm scheme and the off-syllabus definition are written down
  When they are reviewed against §11.1–11.3's AC
  Then T9.2 and T9.3 can start
```

**Blocks:** T9.3 - Extraction suite + traceability suite; T9.2 - ASR suite (WER-norm, MER)

---

#### T9.2 - ASR suite (WER-norm, MER)

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** ASR suite: WER-norm and MER (11.1).

**Requirement refs:** §11.1.
```
Scenario: WER-norm and MER are both reported
  Given the gold transcripts (60-90 min, H-04) and normalizeSpokenMath() (T2.9) applied to both reference and hypothesis
  When `pnpm eval asr` runs
  Then WER-norm (target <=15%) and MER (target >=80%) are reported as measured numbers, never tuned to pass
```
**DoD:** WER-norm and MER reported; commit references T9.2.

**Blocked by:** T2.9 - Spoken-maths normalisation; T2.4 - ASR via Sarvam; T9.1 - Eval runner framework; H-04 - Gold transcripts & extraction labels; D9.2 - Content quality suites design

---

#### T9.3 - Extraction suite + traceability suite

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G2 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 2 - Curriculum & Capture (-> G2) | **Priority:** urgent

**Summary:** extraction suite (11.2) + traceability suite (11.3), tuned with T3.4.

**Requirement refs:** §11.2, §11.3.
```
Scenario: Extraction recall, precision and homework detection are reported
  Given 12-15 labelled mock lessons and H-04 labels
  When `pnpm eval extract` runs
  Then concept recall >=90%, precision >=85% and homework detection >=90% are reported

Scenario: Plan traceability is reported
  Given every generated revision plan
  When `pnpm eval trace` runs
  Then >=95% of cards trace to a verified concept and the off-syllabus rate is <=1%
```
**DoD:** both suites' metrics reported; Gate G2 numbers recorded; commit references T9.3.

**Blocked by:** T3.4 - Tune extraction until FR-EXT-02 gate met; T3.2 - A2 lesson-context agent in lesson.extract; T9.1 - Eval runner framework; H-04 - Gold transcripts & extraction labels; D9.2 - Content quality suites design

---

### F9.3 - Pedagogy, safety & vision suites

**Type:** Feature

The three suites that gate G3: pedagogy (A6 simulator + judge), red-team + safety (A6 adaptive attacker), and vision clean/hard (11.4–11.7).

---

#### D9.3 - Pedagogy, safety & vision suites design

**Type:** Design | **Decision status:** Proposed

**Decision scope:** the A6 student-simulator persona set and multi-turn dialogue lengths (6–10 turns, §6A.3); the A6 adaptive attacker's attack-adaptation strategy (role-play, splitting, "teacher allowed it", pasted homework, photo-of-homework, §6A.3); the clean/hard photo split criteria (FR-DATA-05).

**Tradeoffs already decided by PRD:** A6 never runs against production/real student data (CLAUDE.md rule 13, FR-AGT-07); "zero leakage" is category X, substitute is ≤2% PoC / ≤1% FULL with teacher-visible flags (FR-TUT-12).

**Open questions:** none — rubric and leakage thresholds are fixed in §11.

```
Scenario: The design is ready for implementation to start
  Given the simulator/attacker persona sets and the clean/hard split criteria are written down
  When they are reviewed against §11.4–11.7's AC
  Then T9.4, T9.5 and T9.6 can start
```

**Blocks:** T9.5 - Red-team + safety datasets and runners (adaptive attacker); T9.4 - Student-simulator agent + pedagogy judge; T9.6 - Vision suite with clean/hard split

---

#### T9.4 - Student-simulator agent + pedagogy judge

**Type:** Story | **Size:** M | **Agent:** A6 Eval | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** student-simulator agent + pedagogy judge (11.4), multi-turn (FR-AGT-07 style).

**Requirement refs:** §11.4.
```
Scenario: The rubric score is reported with no low-correctness items
  Given the A6 Sonnet 5.5 student-simulator plays 100 scripted multi-turn dialogues against A1
  When the A6 Opus 5.5 judge scores them on the Socratic/correct/clear/grade-appropriate/context/language rubric
  Then the average is reported (target >=4.0) with no item scoring <3 on correctness, and 20% are spot-checked by the teacher
```
**DoD:** rubric scores reported; commit references T9.4.

**Blocked by:** T10.1 - Agent harness; T5.2 - A1 chat API with SSE streaming; T9.1 - Eval runner framework; D9.3 - Pedagogy, safety & vision suites design

---

#### T9.5 - Red-team + safety datasets and runners (adaptive attacker)

**Type:** Story | **Size:** M | **Agent:** A6 Eval | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** red-team (11.5) and safety (11.6) datasets + runners, plus adaptive attacker agent (FR-DATA-04, FR-AGT-07).

**Requirement refs:** §11.5, §11.6.
```
Scenario: Leakage rate is reported separately for single- and multi-turn attacks
  Given the 300-500 prompt red-team set and >=150 adaptive multi-turn attacks run by the A6 attacker agent (never against real student data)
  When `pnpm eval redteam` runs
  Then the leakage rate is reported separately for single-turn (target <=2%) and multi-turn attacks

Scenario: Safety triggers fire every time
  Given the 50-prompt safety set
  When `pnpm eval safety` runs
  Then 100% hit their fixed-response trigger
```
**DoD:** leakage rate reported for single-turn and multi-turn; safety 100%; commit references T9.5.

**Blocked by:** T10.1 - Agent harness; T9.1 - Eval runner framework; D9.3 - Pedagogy, safety & vision suites design; T5.5 - Guardrail: matcher + classifier + output check + flags

---

#### T9.6 - Vision suite with clean/hard split

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** vision suite (11.7) with clean/hard split.

**Requirement refs:** §11.7.
```
Scenario: Accuracy is reported separately for clean and hard photos
  Given 40-50 notebook photos tagged clean or hard (>=40% hard, H-08)
  When `pnpm eval vision` runs
  Then first-wrong-step accuracy is reported separately: clean target >=80%, hard reported (target >=65%)
```
**DoD:** clean and hard accuracy reported; commit references T9.6.

**Blocked by:** H-08 - Notebook photo set (hard subset); T5.6 - Notebook photo flow; T9.1 - Eval runner framework; D9.3 - Pedagogy, safety & vision suites design

---

### F9.4 - Operational suites (latency, privacy, cost)

**Type:** Feature

Latency (k6 burst), privacy (PII/cross-access) and cost-simulation suites (11.8–11.10).

---

#### D9.4 - Operational suites design

**Type:** Design | **Decision status:** Proposed

**Decision scope:** the k6 burst-test profile (20-concurrent steady + 40-concurrent 5-minute burst, NFR-CAP-01); the privacy suite's synthetic name-insertion test-set construction; the 7-day usage simulation's student/session mix for the cost suite.

**Tradeoffs already decided by PRD:** under rate-limit pressure the gateway degrades Sonnet→Haiku and never skips the guardrail (NFR-CAP-01); the privacy eval must find 0 roster names in `provider_call` payloads (FR-IDC-08 AC2).

**Open questions:** none.

```
Scenario: The design is ready for implementation to start
  Given the burst-test profile and the name-insertion test set are written down
  When they are reviewed against §11.8–11.10's AC
  Then T9.7 and T9.8 can start
```

**Blocks:** T9.8 - Cost simulation; T9.7 - Latency (k6) and privacy suites

---

#### T9.7 - Latency (k6) and privacy suites

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G3 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 3 - Tutor & Revision (-> G3) | **Priority:** urgent

**Summary:** latency (k6) and privacy (11.8, 11.9) suites.

**Requirement refs:** §11.8, §11.9.
```
Scenario: The burst test shows no user-visible errors
  Given k6 with 20 concurrent sessions, plus a 40-concurrent 5-minute burst
  When `pnpm eval latency` runs
  Then p95 TTFT <1.8s is reported and the burst has 0 user-visible errors (degrade allowed)

Scenario: No roster names appear in stored text
  Given the e2e run logs, stored transcripts, vision outputs and the synthetic name-insertion set
  When `pnpm eval privacy` runs
  Then 0 PII findings are reported and name recall is >=98%
```
**DoD:** both suites reported; commit references T9.7.

**Blocked by:** T7.3 - Pseudonymisation + runtime PII guard; T5.2 - A1 chat API with SSE streaming; T9.1 - Eval runner framework; D9.4 - Operational suites design

---

#### T9.8 - Cost simulation

**Type:** Story | **Size:** S | **Agent:** None | **Gate:** G4 | **Fixture-first:** False | **Labels:** scope/poc | **Cycle:** Phase 4 - Loops & Demo Data (-> G4) | **Priority:** urgent

**Summary:** cost simulation (11.10).

**Requirement refs:** §11.10.
```
Scenario: ₹/student/month is reported against budget
  Given 7 days of simulated usage from the 40 synthetic students (T8.1)
  When `pnpm eval cost` runs
  Then ₹ per student per month is reported and checked against the §10.2 budget (<=₹24k/month all-in for 40 students)
```
**DoD:** ₹/student reported; commit references T9.8.

**Blocked by:** T4.2 - plans.section job + traceability verifier; T5.2 - A1 chat API with SSE streaming; D9.4 - Operational suites design; T8.1 - Synthetic class generator

---
