import { Pool } from 'pg';
import { sql } from 'drizzle-orm';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema/index';

export type Db = NodePgDatabase<typeof schema>;

let pool: Pool | undefined;

/** Lazy pool - never connects at import time; `pnpm verify` must pass with no DB running. */
export function createClient(): Db {
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL });
  return drizzle(pool, { schema });
}

export interface TenantContext {
  schoolId: string;
  userId?: string;
  role?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Runs `fn` inside a transaction with the Postgres role switched to
 * `abha_app` (`set local role`, transaction-local - never leaks onto a
 * pooled connection's next transaction) and `app.school_id` (and optionally
 * `app.user_id`/`app.role`) set via `set_config(..., true)`. The role switch
 * is required for RLS to actually apply: `0001_roles_rls.sql`'s
 * `school_isolation` policies are scoped `TO abha_app`, and
 * `FORCE ROW LEVEL SECURITY` only binds the table owner - a connection that
 * never adopts `abha_app` (e.g. DATABASE_URL's superuser) bypasses RLS
 * entirely regardless of FORCE.
 * Rejects a missing or non-UUID `schoolId` before touching the database.
 */
export async function withTenant<T>(
  db: Db,
  ctx: TenantContext,
  fn: (tx: Db) => Promise<T>,
): Promise<T> {
  if (!ctx.schoolId || !UUID_RE.test(ctx.schoolId)) {
    throw new Error(`withTenant: schoolId must be a UUID, got ${JSON.stringify(ctx.schoolId)}`);
  }
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local role abha_app`);
    await tx.execute(sql`select set_config('app.school_id', ${ctx.schoolId}, true)`);
    if (ctx.userId !== undefined) {
      await tx.execute(sql`select set_config('app.user_id', ${ctx.userId}, true)`);
    }
    if (ctx.role !== undefined) {
      await tx.execute(sql`select set_config('app.role', ${ctx.role}, true)`);
    }
    return fn(tx as unknown as Db);
  });
}
