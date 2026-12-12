# Abha engineering-team crew (CrewAI)

A 6-agent [CrewAI](https://crewai.com) crew that plans and implements Plane tasks for the
Abha PoC, one task at a time. This is build tooling, not product code - it lives outside
`apps/`/`packages/` because the shipped product is strictly TypeScript (ADR-08), while
this crew is Python.

## The six agents

| Agent | Owns |
|---|---|
| `product_manager` | Grounds the task in the actual PRD requirement first, using web search for any outside fact the PRD doesn't specify. Also available for the Test Engineer to consult on functionality questions, if needed. |
| `engineering_lead` | Reads the task (plus the Product Manager's notes), drafts a role-assigned implementation plan. Never a go-ahead by itself. |
| `backend_engineer` | `apps/api`, `apps/worker`, `packages/*` |
| `frontend_engineer` | `apps/web` |
| `devops_engineer` | `infra/` (Terraform, per the AWS + strictly-IaC key decision in Plane's D0.5), CI |
| `test_engineer` | Unit + integration tests, deployability check, the final report |

## The human-approval gate (docs/CLAUDE-v1.2.md rule 14)

The task order is `gather_requirement_context` (product_manager) → `draft_plan`
(engineering_lead, **`human_input: true`**) → `implement_backend` /
`implement_frontend` / `implement_devops` → `test_and_verify` (test_engineer).

`draft_plan` is the gate. When you run the crew, CrewAI will print the Lead's plan
(already informed by the Product Manager's requirement-grounding notes) and then
**pause and ask you to approve or give feedback before anything else runs**. Nothing
gets implemented until you say so - however small the task. If you want changes, say so
in the prompt; the Lead will revise and ask again.

Once approved, `implement_backend` / `implement_frontend` / `implement_devops` run in
sequence (each is a no-op with an explicit "nothing for you" note if the plan assigned
it nothing), then `test_engineer` writes/runs the missing tests, checks `pnpm
ci`/`docker compose up`, and writes `reports/{task_id}.md`.

**Every agent posts to Plane after its own action** (via `plane_comment`), so progress
is visible in Plane continuously rather than only at the end - per
`docs/CLAUDE-v1.2.md`'s v1.3 "Plane traceability, continuously" rule. Status only moves
at the two bookends: `product_manager` sets the task to `in_progress` as soon as it
starts (`gather_requirement_context`), and `test_engineer` sets it to `done` at the end
**only if verification actually passed** - otherwise it leaves the status as
`in_progress` and says what's missing in its comment instead.

`test_engineer` has `allow_delegation: True`, so if it hits a genuine functionality
question while verifying a task, it can ask `product_manager` directly (CrewAI's
built-in ask-a-coworker mechanism) rather than guessing - this only fires when the Test
Engineer judges it's actually needed, not on every run.

## Tools the engineers have

All file/shell access is boxed to the Abha repo root via `src/crew_team/tools/repo_tools.py`:

- `read_repo_file` / `list_repo_dir` - read-only, anywhere in the repo.
- `write_repo_file` - anywhere except `docs/Abha-PRD-v1.2.md`, `docs/CLAUDE-v1.2.md`, and
  `docs/plane-backup/` (those are human-owned source-of-truth, not build output).
- `run_allowed_command` - an explicit allow-list only: `pnpm`, `docker compose`, the
  additive/read git commands (`status`/`diff`/`add`/`commit`/`log`), and `terraform
  plan`/`validate`/`fmt`. `git push`, `terraform apply`/`destroy`, and any force/destroy
  flag are refused by the tool itself - those stay human-only actions.
- `web_search` (`product_manager` only) - `crewai_tools.SerperDevTool`, needs its own
  `SERPER_API_KEY`.
- `plane_comment` / `plane_update_status` (every agent) - `src/crew_team/tools/plane_tool.py`,
  calls Plane's public REST API directly (the crew is a separate process from any MCP
  session, so it can't reuse one). Needs its own `PLANE_API_KEY` (a personal API token
  from Plane's workspace settings). `plane_update_status` only accepts
  backlog/todo/in_progress/done/cancelled, mapped to this project's actual Plane state
  ids - it can't be pointed at an arbitrary state.

## Setup

```bash
cd tooling/crew_team
cp .env.example .env         # then fill in your real ANTHROPIC_API_KEY, SERPER_API_KEY and PLANE_API_KEY
crewai install                # installs project dependencies via uv
```

## Running it

**Smoke test** (default inputs, no real Plane task, proves the crew boots and the
approval gate works):

```bash
crewai run
```

**A real Plane task**: set `CREW_TASK_INPUTS_JSON` to that task's fields before running:

```bash
export CREW_TASK_INPUTS_JSON='{
  "task_id": "T0.1",
  "title": "Monorepo scaffold & CI",
  "description": "pnpm + Turborepo monorepo, TS strict, ESLint/Prettier/Vitest, CI (lint/typecheck/test), docker compose with Postgres + MinIO.",
  "acceptance_criteria": "Given a freshly scaffolded monorepo with no app code yet, when pnpm ci runs, then it exits green. Given docker-compose.yml defines postgres and minio, when docker compose up -d runs, then both services report healthy.",
  "dod": "pnpm ci green on an empty app set; docker compose up works; commit references T0.1."
}'
crewai run
```

(Pull these fields from the matching Plane work item's description - see
`docs/plane-backup/abha-project-backup.md` for every task's text if Plane itself isn't
open.)

## Troubleshooting: `ModuleNotFoundError: No module named 'crew_team'`

On this machine, the editable install's `.pth` file in `.venv/lib/.../site-packages/`
intermittently gets macOS's hidden-file flag set on it, and this Python build's `site.py`
skips hidden `.pth` files - so the local `crew_team` package stops being importable even
though `crewai install`/`uv sync` reports success. If `crewai run` (or anything else)
fails with that error, run with `PYTHONPATH=src` explicitly, e.g.:

```bash
PYTHONPATH=src crewai run
```

which bypasses the flaky `.pth` mechanism entirely and has been confirmed reliable
across repeated runs.

## What this does *not* do

- It does not set Plane's `cycle`/sprint, labels, or custom properties (Size/Agent/Gate)
  - only comments and the state transitions described above. Feeding it a task in the
  first place (`CREW_TASK_INPUTS_JSON`) is still manual.
- It does not `git push`, run `terraform apply`, or run any destructive command - those
  tool calls are refused at the tool level, not just discouraged in a prompt.
- It is not the product's own AI layer. `A1-A6` in `docs/Abha-PRD-v1.2.md` §6A are the
  Abha product's runtime agents; this crew is a separate, build-time-only tool that
  writes the code those agents (and everything else) live in.
