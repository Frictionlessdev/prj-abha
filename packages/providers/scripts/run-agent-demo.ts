/**
 * Runs the T10.1 test agent (packages/agents) through one real, paid round
 * trip against the live Anthropic API, with tracing to real Postgres -
 * the same proof used to verify FR-AGT-01 AC1-AC3 live on 20-21 Dec.
 *
 * Requires a real ANTHROPIC_API_KEY and DATABASE_URL (run inside the
 * devcontainer, same as every other live/integration script). Writes and
 * cleans up its own synthetic school/section row - never touches real data
 * (CLAUDE.md rule 1).
 *
 * Usage: pnpm --filter @abha/providers demo:live-agent [topic]
 */
import { randomUUID } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import { sql } from 'drizzle-orm';
import { createClient } from '@abha/db';
import { createDefaultPiiGuard } from '../src/pii-guard.js';
import { createInMemoryFixtureStore } from '../src/record-replay.js';
import { createInMemoryLedger } from '../src/ledger.js';
import { createLlmGateway } from '../src/gateway.js';
import { createRunContext } from '../../agents/src/binding.js';
import { createAgentRuntime } from '../../agents/src/runtime.js';
import { createDrizzleTraceWriter } from '../../agents/src/trace.js';
import { createTestAgentSpec, getFactTool } from '../../agents/test/fixtures/test-agent.js';

const API_KEY = process.env.ANTHROPIC_API_KEY;
if (!API_KEY || API_KEY.trim() === '') {
  throw new Error('run-agent-demo: ANTHROPIC_API_KEY is required - this makes a real, paid API call.');
}
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL || DATABASE_URL.trim() === '') {
  throw new Error('run-agent-demo: DATABASE_URL is required - run inside the devcontainer (`pnpm test:db`\'s own convention).');
}

const topic = process.argv[2] ?? 'frogs';
const db = createClient();

async function main() {
  const schoolId = randomUUID();
  const sectionId = randomUUID();
  await db.execute(sql`insert into school (id, name, board, city) values (${schoolId}, 'Agent Demo School (synthetic)', 'CBSE', 'Gurgaon')`);
  await db.execute(sql`insert into section (id, school_id, grade, name, academic_year) values (${sectionId}, ${schoolId}, '8', '8-A', '2026-27')`);

  try {
    const ledger = createInMemoryLedger();
    const gateway = createLlmGateway({
      clientFactory: () => new Anthropic({ apiKey: API_KEY }),
      ledger,
      spendReader: ledger,
      piiGuard: createDefaultPiiGuard(),
      fixtureStore: createInMemoryFixtureStore(), // live mode never touches this
      clock: () => new Date(),
      providerMode: 'live',
      allowOverspend: false,
      fallbacksEnabled: false,
      inferenceGeo: 'global',
    }).withContext({ schoolId });

    const trace = createDrizzleTraceWriter(db);
    const runtime = createAgentRuntime({ gateway, trace }, () => ({
      system: [
        {
          type: 'text',
          text:
            `You are a test agent exercising a tool-calling harness. First call the get_fact tool with topic="${topic}". ` +
            'Once you have the fact, give your final answer as ONLY a raw JSON object of the form {"summary": "<one sentence>"} ' +
            '- no markdown fencing, no extra text before or after it.',
        },
      ],
      messages: [{ role: 'user', content: `Tell me a fact about ${topic} and summarize it.` }],
    }));

    const spec = createTestAgentSpec({ tools: [getFactTool] });
    const ctx = createRunContext({ schoolId, sectionId, date: new Date().toISOString().slice(0, 10), pseudoId: 'demo-student-1', trigger: { kind: 'turn', ref: 'run-agent-demo' } });

    process.stdout.write(`Running the test agent live against Anthropic (topic="${topic}")...\n\n`);
    const result = await runtime.run(spec, ctx, {});
    process.stdout.write(`RESULT:\n${JSON.stringify(result, null, 2)}\n\n`);
    process.stdout.write(`LEDGER:\n${JSON.stringify(ledger.records, null, 2)}\n\n`);

    const runRows = await db.execute(sql`select * from agent_run where id = ${result.runId}`);
    const run = runRows.rows[0] as Record<string, unknown> | undefined;
    process.stdout.write(`agent_run row:\n${JSON.stringify(run, null, 2)}\n\n`);

    const stepRows = await db.execute(
      sql`select idx, kind, model_id_or_tool_name, tokens, cost_inr, latency_ms, is_error from agent_step where agent_run_id = ${result.runId} order by idx`,
    );
    process.stdout.write('agent_step rows:\n');
    for (const row of stepRows.rows) process.stdout.write(`  ${JSON.stringify(row)}\n`);

    // Same checks described to the founder as "how to verify the output" -
    // a human reading the JSON above can eyeball the same three things.
    const stepsErrored = stepRows.rows.some((r) => (r as { is_error?: boolean }).is_error);
    const ok = !result.usedFallback && run?.status === 'ok' && !stepsErrored;
    process.stdout.write(`\n${ok ? 'PASS' : 'FAIL'}: usedFallback=${result.usedFallback}, agent_run.status=${run?.status}, any step errored=${stepsErrored}\n`);
    if (!ok) process.exitCode = 1;
  } finally {
    await db.execute(sql`delete from agent_step where school_id = ${schoolId}`);
    await db.execute(sql`delete from agent_run where school_id = ${schoolId}`);
    await db.execute(sql`delete from section where school_id = ${schoolId}`);
    await db.execute(sql`delete from school where id = ${schoolId}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
