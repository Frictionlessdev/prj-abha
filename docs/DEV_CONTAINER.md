# Developing Abha in a VS Code Dev Container

The dev container is defined by `.devcontainer/devcontainer.json` and uses the
root `docker-compose.yml`: an `app` service (your workspace: Node 22, pnpm via
corepack, git, AWS CLI v2, psql) and a `postgres` service (Postgres 16) on the
same compose network. File storage is the real AWS S3 bucket
`prj-abha-s3-dev` in `ap-south-1` — there is no local S3 emulator.

## Prerequisites

1. **Docker Desktop** installed and running.
2. **VS Code** with the **Dev Containers** extension (`ms-vscode-remote.remote-containers`).
3. **An AWS access key pair** for the `prj-abha-s3-dev` bucket (founder
   decision — supersedes the original SSO-profile plan recorded in Plane's
   T0.1/Q1). Ask the team for an `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`
   pair scoped to that bucket.
4. **Put the keys in a root `.env`** (copy from `.env.example`) *before*
   opening the container:

   ```
   AWS_ACCESS_KEY_ID=...
   AWS_SECRET_ACCESS_KEY=...
   ```

   `.env` is gitignored — never commit real keys, and never paste them into
   chat, issues or PRs.

## Open the repo in the container

1. Open the repo folder in VS Code.
2. `Cmd/Ctrl+Shift+P` → **Dev Containers: Reopen in Container**.

What happens automatically:

- The `app` image is built from `.devcontainer/Dockerfile` (first time only).
- `postgres` starts; `app` waits until postgres is healthy (`pg_isready`).
- `pnpm i` runs (`postCreateCommand`). Its `prepare` script runs
  `git config core.hooksPath scripts/git-hooks`, wiring the repo's commit-msg hook.
- `pnpm smoke` starts in the background via `postStartCommand`, so the health page
  at `http://localhost:4000` is up on every container start - first creation, a
  full rebuild, or just stopping and restarting the same container. Output goes
  to `/tmp/smoke.log` inside the container.
- Recommended extensions (ESLint, Prettier, Vitest) are installed.

Inside the container these env vars are already set: `AWS_REGION=ap-south-1`,
`S3_BUCKET=prj-abha-s3-dev`, and
`DATABASE_URL=postgres://postgres:postgres@postgres:5432/abha` (note host
`postgres`, the compose service name). `AWS_ACCESS_KEY_ID` and
`AWS_SECRET_ACCESS_KEY` are passed through from your root `.env` (copy from
`.env.example` and fill in real values — see Prerequisites above).

## Everyday commands

```sh
pnpm verify      # lint -> typecheck -> test
pnpm s3:check    # put/get/delete round-trip against prj-abha-s3-dev (local only, never in CI)
pnpm smoke       # ad-hoc health page (Postgres + S3) at http://localhost:4000 - not a Sprint 1 deliverable
```

Connect to postgres:

```sh
# inside the container
psql postgres://postgres:postgres@postgres:5432/abha

# from the host (port is bound to 127.0.0.1 only)
psql postgres://postgres:postgres@localhost:5432/abha
```

## Running the apps (T0.6)

```sh
pnpm dev     # all three apps together: web :3000, api :3001, worker (no HTTP)
```

Both ports are bound to `127.0.0.1` on the host, so `http://localhost:3000`
works from your browser. The web app proxies `/api/*` to the API so the
session cookie stays same-origin.

`SESSION_SECRET` has a dev-only fallback in `docker-compose.yml`, so
`pnpm dev` works out of the box; any real environment must set its own
(the API refuses anything shorter than 16 characters).

**Ports:** `apps/api` reads the bare `PORT` env var; `apps/web` must always
be started with an explicit `-p` (its package scripts already do, via
`WEB_PORT`, default 3000). Without that, Next would also pick up `PORT` and
both apps would fight over the same port.

### End-to-end tests

```sh
pnpm --filter @abha/api dev          # in one shell - the e2e suite needs a real API
pnpm --filter @abha/web e2e          # builds, starts, and drives a real Chromium
```

Chromium and its system libraries are baked into the image, so this works
with no extra setup. If you ever see a `libnspr4.so`-style missing-library
error, the image predates that change — rebuild the container.

## Troubleshooting

**Invalid or missing AWS access key** — `pnpm s3:check` fails with an
"access key credentials are missing or invalid" error. Check that
`AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` are set in your root `.env`
and that the key pair is still active; then rebuild or just re-run the
command (env changes are picked up on container restart, not live).

**Port 5432 already in use** — another Postgres is running on the host. Stop it
(e.g. `brew services stop postgresql`, or stop the other container), then
**Dev Containers: Rebuild Container** or `docker compose up -d postgres`.
The container-internal connection (`postgres:5432`) is unaffected; only the host port binding collides.

**Rebuilding the container** — after changes to `.devcontainer/` or
`docker-compose.yml`: `Cmd/Ctrl+Shift+P` → **Dev Containers: Rebuild Container**.
To also wipe the local database: `docker compose down -v` from the host, then reopen.
