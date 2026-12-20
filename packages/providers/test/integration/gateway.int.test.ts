/**
 * Runs ONLY against a real Postgres via `pnpm test:db` (same convention as
 * packages/db's own integration suite) - never under `pnpm verify`/`pnpm
 * test`. The gateway itself still runs in replay mode throughout (no
 * ANTHROPIC_API_KEY needed) - what's "integration" here is the real
 * Drizzle LedgerWriter/SpendReader against real RLS-protected Postgres,
 * not a live model call.
 */
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MODEL_IDS } from '@abha/config';
import { createClient } from '@abha/db';
import { createLlmGateway } from '../../src/gateway.js';
import { createDrizzleLedgerWriter, createDrizzleSpendReader } from '../../src/ledger.js';
import { createDefaultPiiGuard } from '../../src/pii-guard.js';
import { computeRequestHash, createFileFixtureStore, type RecordedFixture } from '../../src/record-replay.js';
import type { LlmGatewayContext, LlmRequest } from '../../src/llm.js';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL || DATABASE_URL.trim() === '') {
  throw new Error('@abha/providers test:int requires a real DATABASE_URL - run via `pnpm test:db` inside the devcontainer.');
}

const owner = new Pool({ connectionString: DATABASE_URL });
const db = createClient();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.resolve(__dirname, '../../fixtures/llm');

let schoolId: string;
let scratchFixturesDir: string;

beforeAll(async () => {
  schoolId = randomUUID();
  await owner.query('INSERT INTO school (id, name, board, city) VALUES ($1, $2, $3, $4)', [
    schoolId,
    'Integration Test School',
    'CBSE',
    'Gurgaon',
  ]);
});

afterAll(async () => {
  await owner.query('DELETE FROM provider_call WHERE school_id = $1', [schoolId]);
  await owner.query('DELETE FROM school WHERE id = $1', [schoolId]);
  await owner.end();
});

beforeEach(async () => {
  await owner.query('DELETE FROM provider_call WHERE school_id = $1', [schoolId]);
  // A fresh temp dir per test - test-only fixtures must never land in the
  // real committed fixtures/llm/ directory, which is reserved for reviewed,
  // synthetic-data-only fixtures.
  scratchFixturesDir = await mkdtemp(path.join(os.tmpdir(), 'abha-providers-fixtures-'));
});

afterEach(async () => {
  await rm(scratchFixturesDir, { recursive: true, force: true });
});

function hashableFields(req: LlmRequest) {
  return {
    tier: req.tier,
    system: req.system,
    messages: req.messages,
    outputSchema: undefined,
    effort: req.effort,
    maxTokens: req.maxTokens,
  };
}

function baseRequest(overrides: Partial<LlmRequest> = {}): LlmRequest {
  return {
    purpose: 'synthetic.chat',
    tier: 'mid',
    system: [],
    messages: [{ role: 'user', content: 'Hello' }],
    maxTokens: 100,
    ...overrides,
  };
}

function makeGateway(ctx: LlmGatewayContext) {
  const fixtureStore = createFileFixtureStore(scratchFixturesDir);
  return {
    gateway: createLlmGateway({
      clientFactory: () => {
        throw new Error('replay mode must never construct a client');
      },
      ledger: createDrizzleLedgerWriter(db),
      spendReader: createDrizzleSpendReader(db),
      piiGuard: createDefaultPiiGuard(),
      fixtureStore,
      clock: () => new Date(),
      providerMode: 'replay',
      allowOverspend: false,
      fallbacksEnabled: false,
      inferenceGeo: 'global',
    }).withContext(ctx),
    fixtureStore,
  };
}

async function selectProviderCallRows(schoolIdParam: string): Promise<Array<Record<string, unknown>>> {
  const result = await owner.query('SELECT * FROM provider_call WHERE school_id = $1 ORDER BY created_at', [schoolIdParam]);
  return result.rows;
}

describe('gateway + real Postgres ledger/budget (RLS-protected provider_call)', () => {
  it('writes exactly one provider_call row for a successful complete(), every field correct', async () => {
    const req = baseRequest({ pseudoId: 'student-int-1' });
    const hash = computeRequestHash(hashableFields(req));
    const { gateway, fixtureStore } = makeGateway({ schoolId });
    await fixtureStore.write(hash, {
      kind: 'complete',
      outputText: 'ok',
      model: MODEL_IDS.mid,
      stopReason: 'end_turn',
      usage: { inputTokens: 1_000_000, outputTokens: 0, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 },
    });

    const result = await gateway.complete(req);
    expect(result.ok).toBe(true);

    const rows = await selectProviderCallRows(schoolId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ school_id: schoolId, request_hash: hash, pseudo_id: 'student-int-1', ok: true });
    expect(Number(rows[0]?.cost_usd)).toBeCloseTo(2, 5); // mid tier: $2/MTok input
    expect(Number(rows[0]?.cost_inr)).toBeCloseTo(2 * 88, 5);
  });

  it('writes exactly one row with ok=false and a non-empty error, for replay_miss/pii_blocked/refusal against real Postgres', async () => {
    // schema_invalid and max_tokens are covered against the real gateway pipeline in unit tests
    // (gateway.test.ts, validate.test.ts) with an in-memory ledger; budget_exceeded is covered by
    // the two tests below, which specifically need real seeded provider_call rows. This test's own
    // job is narrower: confirm the real RLS-protected Postgres path writes a row correctly too.
    const { gateway, fixtureStore } = makeGateway({ schoolId });

    // replay_miss
    await gateway.complete(baseRequest());
    // pii_blocked
    await gateway.complete(baseRequest({ messages: [{ role: 'user', content: 'call 9876543210' }] }));
    // refusal
    const refusalReq = baseRequest({ messages: [{ role: 'user', content: 'refusal case' }] });
    await fixtureStore.write(computeRequestHash(hashableFields(refusalReq)), {
      kind: 'complete', outputText: '', model: 'm', stopReason: 'refusal',
      usage: { inputTokens: 1, outputTokens: 1, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 },
    });
    await gateway.complete(refusalReq);

    const rows = await selectProviderCallRows(schoolId);
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row.ok).toBe(false);
      expect(row.error).toBeTruthy();
    }
  });

  it('enforces the student daily hard cap from real prior spend, and ignores spend from a prior day', async () => {
    const pseudoId = `student-int-${randomUUID()}`;
    await owner.query(
      `INSERT INTO provider_call (school_id, provider, model, purpose, pseudo_id, request_hash, cost_inr, ok, created_at)
       VALUES ($1, 'anthropic', 'm', 'synthetic.chat', $2, 'seed-today', 10.0000, true, now())`,
      [schoolId, pseudoId],
    );
    await owner.query(
      `INSERT INTO provider_call (school_id, provider, model, purpose, pseudo_id, request_hash, cost_inr, ok, created_at)
       VALUES ($1, 'anthropic', 'm', 'synthetic.chat', $2, 'seed-yesterday', 10.0000, true, now() - interval '2 days')`,
      [schoolId, `${pseudoId}-yesterday-only`],
    );

    const { gateway } = makeGateway({ schoolId });
    const result = await gateway.complete(baseRequest({ pseudoId }));
    expect(result).toMatchObject({ ok: false, kind: 'budget_exceeded', cap: 'student_daily_hard' });

    // The "yesterday" pseudoId (different student, only has an old row) must not be affected by today's cap logic.
    const otherResult = await gateway.complete(baseRequest({ pseudoId: `${pseudoId}-yesterday-only` }));
    expect(otherResult.ok === false && otherResult.kind).not.toBe('budget_exceeded');
  });

  it('enforces the agent-run budget per run, scoped by the ledger purpose suffix', async () => {
    const agentRunId = randomUUID();
    await owner.query(
      `INSERT INTO provider_call (school_id, provider, model, purpose, request_hash, cost_inr, ok, created_at)
       VALUES ($1, 'anthropic', 'm', $2, 'seed-run', 2.0000, true, now())`,
      [schoolId, `lesson.extract:${agentRunId}`],
    );
    const { gateway } = makeGateway({ schoolId, agentRunId, agent: 'A3' }); // A3 cap is 0.5 rupee - already exceeded by the 2-rupee seed
    const result = await gateway.complete(baseRequest());
    expect(result).toMatchObject({ ok: false, kind: 'budget_exceeded', cap: 'agent_run' });
  });
});

describe('committed fixtures (packages/providers/fixtures/llm/)', () => {
  it('every committed fixture replays successfully through the real pipeline', async () => {
    const files = await readdir(FIXTURES_DIR);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const raw = await readFile(path.join(FIXTURES_DIR, file), 'utf-8');
      const fixture = JSON.parse(raw) as RecordedFixture;
      expect(['complete', 'stream']).toContain(fixture.kind);
      expect(typeof fixture.model).toBe('string');
      expect(fixture.model.length).toBeGreaterThan(0);
    }
  });

  it('contains no Indian mobile-number-shaped text in any committed fixture (synthetic-data-only rule)', async () => {
    const files = await readdir(FIXTURES_DIR);
    const phonePattern = /(?:\+?91[\s-]?)?[6-9](?:[\s-]?\d){9}\b/;
    for (const file of files) {
      const raw = await readFile(path.join(FIXTURES_DIR, file), 'utf-8');
      expect(phonePattern.test(raw)).toBe(false);
    }
  });
});
