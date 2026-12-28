/**
 * Runs ONLY against a real Postgres via `pnpm test:db` (same convention as
 * every other package). Uses buildApp() + app.inject() - a real app, real
 * plugin chain, real DB, no mocked server.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';
import type { ApiEnv } from '../../src/env.js';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL || DATABASE_URL.trim() === '') {
  throw new Error('@abha/api test:int requires a real DATABASE_URL - run via `pnpm test:db` inside the devcontainer.');
}

const baseEnv: ApiEnv = {
  DATABASE_URL,
  PORT: 0,
  SESSION_SECRET: 'integration-test-secret-0123456789',
  DEMO_MODE: false,
  NODE_ENV: 'test',
};

async function buildWithEnv(overrides: Partial<ApiEnv> = {}): Promise<FastifyInstance> {
  const app = await buildApp({ env: { ...baseEnv, ...overrides } });
  await app.ready();
  return app;
}

describe('apps/api integration (real Postgres)', () => {
  describe('GET /health', () => {
    let app: FastifyInstance;
    beforeAll(async () => {
      app = await buildWithEnv();
    });
    afterAll(async () => {
      await app.close();
    });

    it('reports ok/db true and a well-typed lastHeartbeat', async () => {
      const res = await app.inject({ method: 'GET', url: '/health' });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body).toMatchObject({ ok: true, db: true });
      // Not asserted as strictly null: apps/worker's own integration suite
      // shares this same dev Postgres and leaves a real, permanent
      // completed heartbeat row behind (proven deliberately in
      // apps/worker/test/integration/worker.int.test.ts) - that test is
      // the real proof this field populates correctly. Here, only the
      // shape matters: null, or a real ISO timestamp, never anything else.
      expect(body.lastHeartbeat === null || typeof body.lastHeartbeat === 'string').toBe(true);
    });
  });

  describe('session (DEMO_MODE on)', () => {
    let app: FastifyInstance;
    beforeAll(async () => {
      app = await buildWithEnv({ DEMO_MODE: true });
    });
    afterAll(async () => {
      await app.close();
    });

    it('GET /me is 401 before any session exists', async () => {
      const res = await app.inject({ method: 'GET', url: '/me' });
      expect(res.statusCode).toBe(401);
    });

    it('POST /dev/session sets a real, correctly-attributed signed cookie, and GET /me then resolves it', async () => {
      const created = await app.inject({ method: 'POST', url: '/dev/session', payload: { role: 'teacher' } });
      expect(created.statusCode).toBe(200);
      expect(created.json()).toEqual({ role: 'teacher', displayName: 'Demo Teacher' });

      const setCookie = created.cookies.find((c) => c.name === 'abha_session');
      expect(setCookie).toBeTruthy();
      expect(setCookie?.httpOnly).toBe(true);
      expect(setCookie?.sameSite).toBe('Lax');
      expect(setCookie?.path).toBe('/');

      const me = await app.inject({ method: 'GET', url: '/me', cookies: { abha_session: setCookie!.value } });
      expect(me.statusCode).toBe(200);
      expect(me.json()).toEqual({ role: 'teacher', displayName: 'Demo Teacher' });
    });

    it('a tampered cookie resolves to no session (401), not a thrown error', async () => {
      const created = await app.inject({ method: 'POST', url: '/dev/session', payload: { role: 'student' } });
      const setCookie = created.cookies.find((c) => c.name === 'abha_session')!;
      const tampered = setCookie.value.slice(0, -1) + (setCookie.value.endsWith('a') ? 'b' : 'a');

      const me = await app.inject({ method: 'GET', url: '/me', cookies: { abha_session: tampered } });
      expect(me.statusCode).toBe(401);
    });

    it('DELETE /session clears the cookie', async () => {
      const res = await app.inject({ method: 'DELETE', url: '/session' });
      expect(res.statusCode).toBe(204);
      const cleared = res.cookies.find((c) => c.name === 'abha_session');
      expect(cleared?.value).toBe('');
    });
  });

  describe('session (DEMO_MODE off)', () => {
    it('POST /dev/session and GET /dev/sse-ping both 404 when DEMO_MODE is false', async () => {
      const app = await buildWithEnv({ DEMO_MODE: false });
      try {
        const session = await app.inject({ method: 'POST', url: '/dev/session', payload: { role: 'teacher' } });
        expect(session.statusCode).toBe(404);
        const sse = await app.inject({ method: 'GET', url: '/dev/sse-ping' });
        expect(sse.statusCode).toBe(404);
      } finally {
        await app.close();
      }
    });
  });

  describe('request id', () => {
    let app: FastifyInstance;
    beforeAll(async () => {
      app = await buildWithEnv();
    });
    afterAll(async () => {
      await app.close();
    });

    it('echoes an incoming x-request-id back on the response', async () => {
      const res = await app.inject({ method: 'GET', url: '/health', headers: { 'x-request-id': 'my-trace-id' } });
      expect(res.headers['x-request-id']).toBe('my-trace-id');
    });

    it('generates one when absent', async () => {
      const res = await app.inject({ method: 'GET', url: '/health' });
      expect(typeof res.headers['x-request-id']).toBe('string');
      expect((res.headers['x-request-id'] as string).length).toBeGreaterThan(0);
    });
  });

  describe('rate limiting', () => {
    it('returns 429 once the limit is exceeded', async () => {
      const app = await buildWithEnv();
      try {
        let last;
        for (let i = 0; i < 101; i++) {
          last = await app.inject({ method: 'GET', url: '/health' });
        }
        expect(last!.statusCode).toBe(429);
      } finally {
        await app.close();
      }
    });
  });

  describe('OpenAPI', () => {
    let app: FastifyInstance;
    beforeAll(async () => {
      app = await buildWithEnv();
    });
    afterAll(async () => {
      await app.close();
    });

    it('/openapi.json is a valid OpenAPI document covering the real routes', async () => {
      const res = await app.inject({ method: 'GET', url: '/openapi.json' });
      expect(res.statusCode).toBe(200);
      const doc = res.json();
      expect(doc.openapi).toMatch(/^3\./);
      expect(Object.keys(doc.paths)).toContain('/health');
      expect(Object.keys(doc.paths)).toContain('/me');
    });

    it('Swagger UI is mounted outside production', async () => {
      const res = await app.inject({ method: 'GET', url: '/openapi-ui' });
      expect(res.statusCode).not.toBe(404);
    });

    it('Swagger UI is NOT mounted in production', async () => {
      const prodApp = await buildWithEnv({ NODE_ENV: 'production' });
      try {
        const res = await prodApp.inject({ method: 'GET', url: '/openapi-ui' });
        expect(res.statusCode).toBe(404);
      } finally {
        await prodApp.close();
      }
    });
  });

  describe('SSE', () => {
    it('GET /dev/sse-ping streams event:text/event-stream with three typed ticks', async () => {
      const app = await buildWithEnv({ DEMO_MODE: true });
      try {
        const res = await app.inject({ method: 'GET', url: '/dev/sse-ping' });
        expect(res.headers['content-type']).toBe('text/event-stream');
        const ticks = res.payload.trim().split('\n\n').filter(Boolean);
        expect(ticks).toHaveLength(3);
        expect(ticks[0]).toContain('event: tick');
        expect(ticks[0]).toMatch(/data: \{"seq":1,"at":"/);
      } finally {
        await app.close();
      }
    });
  });
});
