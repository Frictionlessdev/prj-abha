import { sql } from 'drizzle-orm';
import { HealthResponse } from '@abha/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

/**
 * T0.6/D3: `lastHeartbeat` is the cross-app proof pg-boss actually runs -
 * read directly from pg-boss's own `pgboss.job` table (no new table of our
 * own), `null` until the worker completes its first real heartbeat.
 */
export default async function healthRoutes(fastify: FastifyInstance) {
  fastify.withTypeProvider<ZodTypeProvider>().get(
    '/health',
    { schema: { response: { 200: HealthResponse } } },
    async () => {
      let db = false;
      try {
        await fastify.db.execute(sql`select 1`);
        db = true;
      } catch {
        db = false;
      }

      let lastHeartbeat: string | null = null;
      try {
        // Real pg-boss v12 schema, confirmed by reading its own plans.js
        // rather than guessed: schema "pgboss", table "job", column
        // "completed_on" (snake_case).
        const rows = await fastify.db.execute<{ completed_on: Date | null }>(
          sql`select completed_on from pgboss.job where name = 'system.heartbeat' and state = 'completed' order by completed_on desc limit 1`,
        );
        const completedOn = rows.rows[0]?.completed_on;
        lastHeartbeat = completedOn ? new Date(completedOn).toISOString() : null;
      } catch {
        // pgboss schema may not exist yet (worker never started) - absence means "no heartbeat yet", not a health failure.
        lastHeartbeat = null;
      }

      return { ok: db, db, lastHeartbeat };
    },
  );
}
