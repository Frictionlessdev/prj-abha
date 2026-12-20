import { and, eq } from 'drizzle-orm';
import { agentRun, agentStep, withTenant, type Db } from '@abha/db';
import type { StepTrace } from './loop.js';
import type { AgentRunContext } from './types.js';

export interface FinishRunOutcome {
  status: 'ok' | 'stopped_budget' | 'fallback' | 'error';
  steps: number;
  costPaise: number;
  fallbackReason?: string;
}

export interface TraceWriter {
  startRun(agentId: string, agentVersion: string, ctx: AgentRunContext): Promise<string>;
  recordStep(runId: string, schoolId: string, step: StepTrace): Promise<void>;
  finishRun(runId: string, schoolId: string, outcome: FinishRunOutcome): Promise<void>;
}

function paiseToRupeeString(paise: number): string {
  return (paise / 100).toFixed(4);
}

/**
 * `agent_run`/`agent_step` both have `FORCE ROW LEVEL SECURITY` (T0.2) -
 * the exact gotcha T0.4's ledger.ts hit and had to be fixed for. Every
 * read/write here goes through `withTenant()` from the start, not
 * discovered the hard way a second time.
 */
export function createDrizzleTraceWriter(db: Db): TraceWriter {
  return {
    async startRun(agentId, agentVersion, ctx) {
      return withTenant(db, { schoolId: ctx.schoolId }, async (tx) => {
        const [row] = await tx
          .insert(agentRun)
          .values({
            schoolId: ctx.schoolId,
            agentId,
            agentVersion,
            trigger: `${ctx.trigger.kind}:${ctx.trigger.ref}`,
            pseudoId: ctx.pseudoId,
            sectionId: ctx.sectionId,
            status: 'ok', // provisional - finishRun sets the real terminal status
            steps: 0,
          })
          .returning({ id: agentRun.id });
        if (!row) throw new Error('createDrizzleTraceWriter: insert into agent_run returned no row');
        return row.id;
      });
    },

    async recordStep(runId, schoolId, step) {
      await withTenant(db, { schoolId }, async (tx) => {
        await tx.insert(agentStep).values({
          schoolId,
          agentRunId: runId,
          idx: step.idx,
          kind: step.kind,
          modelIdOrToolName: step.modelIdOrToolName,
          resultBytes: step.resultBytes,
          tokens:
            step.tokensIn !== undefined || step.tokensOut !== undefined
              ? { in: step.tokensIn ?? null, out: step.tokensOut ?? null }
              : undefined,
          costInr: paiseToRupeeString(step.costPaise),
          latencyMs: step.latencyMs,
          isError: step.isError,
        });
      });
    },

    async finishRun(runId, schoolId, outcome) {
      await withTenant(db, { schoolId }, async (tx) => {
        await tx
          .update(agentRun)
          .set({
            status: outcome.status,
            steps: outcome.steps,
            costInr: paiseToRupeeString(outcome.costPaise),
            fallbackReason: outcome.fallbackReason,
            updatedAt: new Date(),
          })
          .where(and(eq(agentRun.id, runId), eq(agentRun.schoolId, schoolId)));
      });
    },
  };
}

/** In-memory trace writer for unit tests - no DATABASE_URL, no network. */
export function createInMemoryTraceWriter(): TraceWriter & {
  runs: Map<string, { agentId: string; agentVersion: string; ctx: AgentRunContext } & FinishRunOutcome>;
  steps: Map<string, StepTrace[]>;
} {
  const runs = new Map<string, { agentId: string; agentVersion: string; ctx: AgentRunContext } & FinishRunOutcome>();
  const steps = new Map<string, StepTrace[]>();
  let nextId = 1;

  return {
    runs,
    steps,
    async startRun(agentId, agentVersion, ctx) {
      const runId = `run-${nextId++}`;
      runs.set(runId, { agentId, agentVersion, ctx, status: 'ok', steps: 0, costPaise: 0 });
      steps.set(runId, []);
      return runId;
    },
    async recordStep(runId, _schoolId, step) {
      steps.get(runId)?.push(step);
    },
    async finishRun(runId, _schoolId, outcome) {
      const run = runs.get(runId);
      if (run) Object.assign(run, outcome);
    },
  };
}
