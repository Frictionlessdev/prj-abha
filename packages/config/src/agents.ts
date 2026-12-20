import { AGENT_RUN_BUDGET_PAISE } from './budgets.js';

/**
 * Per-agent-run limits (rule 11, §8.7 AgentSpec.limits) - A1-A4 only. A5
 * (offline content prep) and A6 (eval harness) aren't real-time, student-
 * facing loops with the same circuit-breaker shape; their limits land with
 * whichever task implements them.
 *
 * `maxInr` always comes from budgets.ts, never duplicated here (§10.3).
 * `maxSteps`/`timeoutMs` are confirmed only where CLAUDE.md's agent table or
 * the PRD actually states them (A1's 3 tool rounds, A2's 12 steps); the rest
 * are founder-approved PoC demo defaults (T0.5/D2), not PRD figures -
 * tuned generous enough that a real multi-step run completes instead of
 * hitting its fallback mid-demo, while still being a real circuit breaker.
 */
export interface AgentLimits {
  maxSteps: number;
  maxInrPaise: number;
  timeoutMs: number;
  /**
   * T10.1/D5: max bytes of one tool result before the harness truncates it
   * with an explicit `[truncated: N of M bytes]` note (PRD §6A.5 item 3).
   * 8KB is a founder-approved PoC default (not PRD-stated) - generous
   * enough for a real NCERT search/glossary result, bounded enough that one
   * oversized tool result can't blow out a prompt's cached-prefix economics.
   */
  maxToolResultBytes: number;
  /** Whether maxSteps/timeoutMs are PRD-confirmed or a founder-approved PoC default. */
  source: 'prd-confirmed' | 'poc-default';
}

export const AGENT_LIMITS = {
  A1: {
    maxSteps: 3, // "<= 3 tool rounds" - CLAUDE.md agent table
    maxInrPaise: AGENT_RUN_BUDGET_PAISE.A1,
    timeoutMs: 12_000,
    maxToolResultBytes: 8192,
    source: 'poc-default',
  },
  A2: {
    maxSteps: 12, // "<= 12 steps" - CLAUDE.md agent table
    maxInrPaise: AGENT_RUN_BUDGET_PAISE.A2,
    timeoutMs: 90_000,
    maxToolResultBytes: 8192,
    source: 'poc-default',
  },
  A3: {
    maxSteps: 3,
    maxInrPaise: AGENT_RUN_BUDGET_PAISE.A3,
    timeoutMs: 8_000,
    maxToolResultBytes: 8192,
    source: 'poc-default',
  },
  A4: {
    maxSteps: 6,
    maxInrPaise: AGENT_RUN_BUDGET_PAISE.A4,
    timeoutMs: 45_000,
    maxToolResultBytes: 8192,
    source: 'poc-default',
  },
} as const satisfies Record<'A1' | 'A2' | 'A3' | 'A4', AgentLimits>;
