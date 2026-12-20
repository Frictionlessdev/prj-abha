import {
  AGENT_RUN_BUDGET_PAISE,
  DEV_DAILY_SPEND_CAP_PAISE,
  MODEL_PRICES,
  requireConfirmed,
  STUDENT_DAILY_BUDGET_PAISE,
  USD_TO_INR,
} from '@abha/config';
import type { LlmGatewayContext, LlmRequest, LlmResult, ModelTier } from './llm.js';

/**
 * Reads today's/this-run's spend so the gateway can check a pre-flight
 * estimate against a cap before making any network call. The Drizzle
 * implementation (ledger.ts) sums `provider_call.cost_inr`; an in-memory
 * one backs unit tests.
 *
 * D5 (founder-approved, 20 Dec): scope stays to the 3 caps already wired
 * here (student daily, agent-run, dev daily). `GLOBAL_MONTHLY_BUDGET_PAISE`
 * exists in packages/config, but its "demo tenant exempt" carve-out isn't
 * buildable yet - T8.1/T8.2 haven't defined what the demo tenant even is.
 * Deferred to T0.9 along with the rate limiter, not built here.
 */
export interface SpendReader {
  /** `schoolId` is required, not optional - `provider_call` has RLS, so the Drizzle implementation must scope every query with `withTenant()`. */
  studentDailySpendPaise(pseudoId: string, dateIso: string, schoolId: string): Promise<number>;
  agentRunSpendPaise(agentRunId: string, schoolId: string): Promise<number>;
  devDailySpendPaise(dateIso: string, schoolId: string): Promise<number>;
}

export interface BudgetCheckOptions {
  reader: SpendReader;
  providerMode: 'live' | 'record' | 'replay';
  allowOverspend: boolean;
  today: () => Date;
}

const CHARS_PER_TOKEN_ESTIMATE = 4;

/** Rough, offline, worst-case estimate - never a network `countTokens` call, so replay mode never touches the network. */
export function estimateInputTokens(req: LlmRequest): number {
  const systemChars = req.system.reduce((n, block) => n + (block.text?.length ?? 0), 0);
  const messageChars = req.messages.reduce((n, m) => {
    if (typeof m.content === 'string') return n + m.content.length;
    const blocks = m.content ?? [];
    return (
      n +
      blocks.reduce((sum: number, b) => sum + ('text' in b && typeof b.text === 'string' ? b.text.length : 0), 0)
    );
  }, 0);
  return Math.ceil((systemChars + messageChars) / CHARS_PER_TOKEN_ESTIMATE);
}

/** Upper-bound paise estimate: no cache discount assumed (worst case), output priced at the full `maxTokens` ceiling. */
export function estimateCostPaise(tier: ModelTier, req: LlmRequest): number {
  const price = MODEL_PRICES[tier];
  const inputRate = requireConfirmed(price.inputPerMTokUsd, `${tier}.inputPerMTokUsd`);
  const outputRate = requireConfirmed(price.outputPerMTokUsd, `${tier}.outputPerMTokUsd`);
  const usd = (estimateInputTokens(req) / 1_000_000) * inputRate + (req.maxTokens / 1_000_000) * outputRate;
  const usdToInr = requireConfirmed(USD_TO_INR, 'USD_TO_INR');
  return Math.ceil(usd * usdToInr * 100);
}

const toDateIso = (d: Date): string => d.toISOString().slice(0, 10);

/**
 * Pre-flight only - never throws, always a typed result. Checked before any
 * network call, so a refusal here never costs money. Returns `null` to mean
 * "proceed" (optionally with the soft cap already crossed).
 */
export async function checkBudget(
  req: LlmRequest,
  ctx: LlmGatewayContext,
  opts: BudgetCheckOptions,
): Promise<{ proceed: true; softCapExceeded: boolean } | { proceed: false; result: LlmResult<never> }> {
  const estimate = estimateCostPaise(req.tier, req);
  const dateIso = toDateIso(opts.today());

  if (opts.providerMode === 'live' && !opts.allowOverspend) {
    const devSpent = await opts.reader.devDailySpendPaise(dateIso, ctx.schoolId);
    if (devSpent + estimate > DEV_DAILY_SPEND_CAP_PAISE) {
      return {
        proceed: false,
        result: { ok: false, kind: 'budget_exceeded', cap: 'dev_daily', message: 'dev daily spend cap would be exceeded' },
      };
    }
  }

  if (ctx.agentRunId) {
    const cap = AGENT_RUN_BUDGET_PAISE[ctx.agent ?? 'A1'];
    const runSpent = await opts.reader.agentRunSpendPaise(ctx.agentRunId, ctx.schoolId);
    if (runSpent + estimate > cap) {
      return {
        proceed: false,
        result: { ok: false, kind: 'budget_exceeded', cap: 'agent_run', message: `agent-run budget (${ctx.agent ?? 'A1'}) would be exceeded` },
      };
    }
  }

  let softCapExceeded = false;
  if (req.pseudoId) {
    const studentSpent = await opts.reader.studentDailySpendPaise(req.pseudoId, dateIso, ctx.schoolId);
    const projected = studentSpent + estimate;
    if (projected > STUDENT_DAILY_BUDGET_PAISE.hardStop) {
      return {
        proceed: false,
        result: { ok: false, kind: 'budget_exceeded', cap: 'student_daily_hard', message: 'student daily hard stop reached' },
      };
    }
    if (projected > STUDENT_DAILY_BUDGET_PAISE.softCap) {
      softCapExceeded = true;
    }
  }

  return { proceed: true, softCapExceeded };
}
