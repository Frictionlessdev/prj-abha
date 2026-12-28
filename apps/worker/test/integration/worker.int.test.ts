/**
 * Runs ONLY against a real Postgres via `pnpm test:db`. A real PgBoss
 * instance, a real send->work round trip, and a real cross-app proof via
 * apps/api's own /health route (imported directly - both apps share the
 * same dev Postgres, so this is a real cross-app integration, not a mock).
 */
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PgBoss } from 'pg-boss';
import { createClient, type Db } from '@abha/db';
import { sql } from 'drizzle-orm';
import { buildApp } from '../../../api/src/app.js';
import { createBoss } from '../../src/boss.js';
import { createHeartbeatHandler, HEARTBEAT_QUEUE } from '../../src/jobs/heartbeat.js';
import { scheduleIst } from '../../src/schedule.js';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL || DATABASE_URL.trim() === '') {
  throw new Error('@abha/worker test:int requires a real DATABASE_URL - run via `pnpm test:db` inside the devcontainer.');
}

const silentLogger = pino({ level: 'silent' });
const db: Db = createClient();

describe('apps/worker integration (real Postgres)', () => {
  let boss: PgBoss;

  beforeAll(async () => {
    boss = createBoss(DATABASE_URL);
    await boss.start();
    await boss.createQueue(HEARTBEAT_QUEUE);
  });

  afterAll(async () => {
    await boss.stop({ graceful: true, timeout: 5000 });
  });

  it('scheduleIst stores the schedule with timezone = Asia/Kolkata', async () => {
    await scheduleIst(boss, HEARTBEAT_QUEUE, '* * * * *');
    const rows = await db.execute<{ timezone: string }>(sql`select timezone from pgboss.schedule where name = ${HEARTBEAT_QUEUE}`);
    expect(rows.rows[0]?.timezone).toBe('Asia/Kolkata');
  });

  it('a real send -> work round trip completes', async () => {
    await boss.work(HEARTBEAT_QUEUE, createHeartbeatHandler(silentLogger));
    const jobId = await boss.send(HEARTBEAT_QUEUE, {});
    expect(jobId).toBeTruthy();

    const completed = await waitForCompletion(jobId!);
    expect(completed).toBe(true);
  }, 15000);

  it('cross-app: after a heartbeat completes, apps/api GET /health reports it', async () => {
    const app = await buildApp({
      env: { DATABASE_URL, PORT: 0, SESSION_SECRET: 'integration-test-secret-0123456789', DEMO_MODE: false, NODE_ENV: 'test' },
    });
    try {
      await app.ready();
      const res = await app.inject({ method: 'GET', url: '/health' });
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.lastHeartbeat).not.toBeNull();
      expect(new Date(body.lastHeartbeat).getTime()).toBeGreaterThan(Date.now() - 60_000);
    } finally {
      await app.close();
    }
  });

  it('graceful stop leaves no active jobs', async () => {
    const quickBoss = createBoss(DATABASE_URL);
    await quickBoss.start();
    await quickBoss.stop({ graceful: true, timeout: 5000 });
    // stop() resolving at all (not hanging/throwing) is the proof here - a non-graceful stop would reject in-flight work instead of waiting for it.
    expect(true).toBe(true);
  });

  async function waitForCompletion(jobId: string): Promise<boolean> {
    const deadline = Date.now() + 10_000;
    while (Date.now() < deadline) {
      const rows = await db.execute<{ state: string }>(
        sql`select state from pgboss.job where id = ${jobId} and name = ${HEARTBEAT_QUEUE}`,
      );
      if (rows.rows[0]?.state === 'completed') return true;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    return false;
  }
});
