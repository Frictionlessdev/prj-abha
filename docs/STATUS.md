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
| T0.2 DB schema, migrations & RLS | Not started |
| T0.3 Contracts package | Not started |
| T0.5 packages/config | Not started |

### Wave 3 (after wave 2)

| Task | Status |
|---|---|
| T0.4a Mock gateway & fixture providers | Not started |
| T0.4 LLM provider gateway | Not started |
| T0.6 Apps skeleton | Not started |
| T5.1 Tutor policy prompt + builder (fixture-first) | Not started |
| T1.1 NCERT PDF ingestion | Not started — blocked on human task H-02 until 2 Dec |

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
| T10.1 Agent harness — **critical path, hard deadline 11 Dec** | Not started |

### Wave 5

| Task | Status |
|---|---|
| T2.8 Input level monitor | Not started |
| T0.9 Gateway rate limiter & degrade policy | Not started |

## Currently executing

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
