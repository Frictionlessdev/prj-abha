import { PgBoss } from 'pg-boss';

/** One instance per process - pg-boss manages its own connection pool and its own `pgboss` schema (created/migrated on `start()`). */
export function createBoss(connectionString: string): PgBoss {
  return new PgBoss(connectionString);
}
