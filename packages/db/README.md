# @abha/db

Drizzle schema, migrations and row-level security for the Abha PoC (T0.2 - PRD §7).

## Migrating locally

Inside the dev container, with `postgres` up (`docker compose up -d postgres`):

```sh
pnpm db:migrate   # applies migrations/0000_*.sql (schema) then 0001_roles_rls.sql (roles/RLS)
pnpm db:seed      # no-op in T0.2 - connects, confirms it can, exits 0
```

Both are safe to re-run: migrations are idempotent (drizzle tracks what's applied; the
hand-written `0001` is also written to tolerate re-running directly).

Changing the schema (`src/schema/*.ts`) and generating a new migration:

```sh
pnpm --filter @abha/db generate   # drizzle-kit diffs the schema, writes migrations/000N_*.sql
```

## The RLS model

- Every tenant table carries `school_id` directly (no join-based scoping). Composite
  foreign keys `(parent_id, school_id) REFERENCES parent(id, school_id)` make Postgres
  itself guarantee a child row can't point at another school's parent row.
- A restricted role, `abha_app` (`NOLOGIN NOSUPERUSER NOBYPASSRLS`), is the only role
  policies are written for. `FORCE ROW LEVEL SECURITY` is set on every protected table,
  so even a non-superuser table owner gets default-deny - only `abha_app`, scoped by
  `app.school_id`, can see anything.
- The request/job layer sets the scope once per transaction (see `withTenant()` in
  `src/client.ts`): `select set_config('app.school_id', '<uuid>', true)` - the `true`
  makes it transaction-local, so it can never leak onto a pooled connection's next
  transaction (proven by the integration suite's I10).
- **Fails closed.** If the scope is never set, every policy compares against `NULL`,
  which is never true - a session sees zero rows and can write nothing. This is
  deliberate: forgetting to scope a query can never mean "see everything."
- `school` itself gets a `self_row` policy (`id = app.school_id`) rather than
  `school_isolation`, since it has no `school_id` column of its own.
- 8 content tables (`subject`, `chapter`, `concept`, `concept_edge`,
  `learning_outcome`, `content_chunk`, `question_item`, `eval_run`) are global - no
  `school_id`, no RLS, `abha_app` gets `SELECT` only.
- `consent_record` is append-only in two independent layers: `abha_app` is never
  granted `UPDATE`/`DELETE`, and a `BEFORE UPDATE OR DELETE` trigger raises an
  exception for every role, including the table owner (FR-IDC-03).
- Role-level isolation (a parent sees only their linked children, the sibling switch)
  is deliberately **not** in T0.2 - school-level isolation is all this task's
  acceptance criteria ask for. Role-level policies and their full cross-access suite
  are T7.4.

See `src/tables.ts` for the single source of truth on which tables are tenant-scoped
vs. global, and `migrations/0001_roles_rls.sql` for the full commented migration.

## Tests

```sh
pnpm --filter @abha/db test      # unit - no DB, part of root `pnpm verify`
pnpm test:db                     # integration - real Postgres, I1-I22 (never in plain `pnpm verify`)
```
