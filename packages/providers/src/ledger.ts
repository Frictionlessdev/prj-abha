import { and, eq, gte, sql, sum, type SQL } from 'drizzle-orm';
import { providerCall, withTenant, type Db } from '@abha/db';
import type { SpendReader } from './budget.js';

export interface ProviderCallRecord {
  schoolId: string;
  provider: string;
  model: string;
  purpose: string;
  pseudoId?: string;
  requestHash: string;
  tokensIn?: number;
  tokensCached?: number;
  tokensOut?: number;
  latencyMs?: number;
  costUsd?: number;
  costInr?: number;
  ok: boolean;
  error?: string;
}

export interface LedgerWriter {
  write(record: ProviderCallRecord): Promise<void>;
}

/** `numeric` columns are string-typed in drizzle (avoids float precision loss) - never pass a raw number. */
function toNumericString(n: number | undefined, decimals: number): string | null {
  return n === undefined ? null : n.toFixed(decimals);
}

/** `provider_call` has RLS (T0.2) - every write/read must run inside `withTenant` with the row's own `schoolId`, same as every other tenant-scoped table in this codebase. */
export function createDrizzleLedgerWriter(db: Db): LedgerWriter {
  return {
    async write(record) {
      await withTenant(db, { schoolId: record.schoolId }, async (tx) => {
        await tx.insert(providerCall).values({
          schoolId: record.schoolId,
          provider: record.provider,
          model: record.model,
          purpose: record.purpose,
          pseudoId: record.pseudoId,
          requestHash: record.requestHash,
          tokensIn: record.tokensIn,
          tokensCached: record.tokensCached,
          tokensOut: record.tokensOut,
          latencyMs: record.latencyMs,
          costUsd: toNumericString(record.costUsd, 6),
          costInr: toNumericString(record.costInr, 4),
          ok: record.ok,
          error: record.error,
        });
      });
    },
  };
}

/**
 * Sums today's `cost_inr` for the dev cap, an agent run, or a student
 * (`pseudo_id`) - the real "spend so far" the pre-flight budget check
 * compares its estimate against. Scoped per-school by RLS necessity: the
 * "dev daily" cap is per-school here, not truly account-wide, in a
 * multi-school deployment - an acceptable simplification for this PoC's
 * single-school demo tenant, not silently glossed over.
 */
export function createDrizzleSpendReader(db: Db): SpendReader {
  async function sumCostInrPaise(schoolId: string, whereClauses: SQL[]): Promise<number> {
    return withTenant(db, { schoolId }, async (tx) => {
      const rows = await tx
        .select({ total: sum(providerCall.costInr) })
        .from(providerCall)
        .where(and(...whereClauses));
      const totalRupees = Number(rows[0]?.total ?? 0);
      return Math.round(totalRupees * 100);
    });
  }

  return {
    async studentDailySpendPaise(pseudoId, dateIso, schoolId) {
      return sumCostInrPaise(schoolId, [
        eq(providerCall.pseudoId, pseudoId),
        gte(providerCall.createdAt, sql`${dateIso}::date`),
      ]);
    },
    async agentRunSpendPaise(agentRunId, schoolId) {
      // provider_call isn't linked to agent_run by a FK (different grain, per ops.ts's own
      // comment on agent_step) - the gateway writes agentRunId into `purpose` as a suffix
      // when a call is scoped to a run, so it can be summed back out here. See gateway.ts.
      return sumCostInrPaise(schoolId, [sql`${providerCall.purpose} like ${'%:' + agentRunId}`]);
    },
    async devDailySpendPaise(dateIso, schoolId) {
      return sumCostInrPaise(schoolId, [gte(providerCall.createdAt, sql`${dateIso}::date`)]);
    },
  };
}

/** In-memory ledger + spend reader for unit tests - no DATABASE_URL, no network. */
export function createInMemoryLedger(): LedgerWriter & SpendReader & { records: ProviderCallRecord[] } {
  const records: ProviderCallRecord[] = [];
  return {
    records,
    async write(record) {
      records.push(record);
    },
    async studentDailySpendPaise(pseudoId) {
      return records
        .filter((r) => r.pseudoId === pseudoId)
        .reduce((sumPaise, r) => sumPaise + Math.round((r.costInr ?? 0) * 100), 0);
    },
    async agentRunSpendPaise(agentRunId) {
      return records
        .filter((r) => r.purpose.endsWith(`:${agentRunId}`))
        .reduce((sumPaise, r) => sumPaise + Math.round((r.costInr ?? 0) * 100), 0);
    },
    async devDailySpendPaise() {
      return records.reduce((sumPaise, r) => sumPaise + Math.round((r.costInr ?? 0) * 100), 0);
    },
  };
}
