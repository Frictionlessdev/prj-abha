# Abha

Monorepo (pnpm workspaces + Turborepo). `apps/` and `packages/` are intentionally empty at this stage.

## Quick start

Develop inside the VS Code Dev Container — see **[docs/DEV_CONTAINER.md](docs/DEV_CONTAINER.md)**.

In short: `aws sso login --profile abha-dev` on the host, open the repo in VS Code,
**Dev Containers: Reopen in Container**, then `pnpm verify`.

Without the dev container: Node 22 (`.nvmrc`), `corepack enable`, `pnpm i`,
`docker compose up -d postgres`, copy `.env.example` to `.env`.

## Commands

| Command | Status | Notes |
| --- | --- | --- |
| `pnpm verify` | working | lint → typecheck → test |
| `pnpm lint` | working | ESLint |
| `pnpm typecheck` | working | `tsc --noEmit` |
| `pnpm test` | working | Vitest |
| `pnpm s3:check` | working (local only) | S3 round-trip against `prj-abha-s3-dev`; not run in CI |
| `pnpm db:migrate` | placeholder — exits 1 | owned by T0.2 |
| `pnpm db:seed` | placeholder — exits 1 | owned by T0.2 |
| `pnpm dev` | placeholder — exits 1 | owned by T0.6 |
| `pnpm demo:reset` | placeholder — exits 1 | owned by T8.2 |
| `pnpm e2e` | placeholder — exits 1 | owned by T9.1 |
| `pnpm eval` | placeholder — exits 1 | owned by T9.1 |

Placeholders print which task will implement them to stderr and exit non-zero — never a silent no-op.

## CI

GitHub Actions (`.github/workflows/ci.yml`) on pull requests and pushes to `main`:
`verify` (install + `pnpm verify`) and `compose` (Postgres up/healthy/down; S3 check skipped).
