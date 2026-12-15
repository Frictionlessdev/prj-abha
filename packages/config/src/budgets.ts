/**
 * Enforced spend limits (§10.3, FR-TUT-11, NFR-COST-01, R-13). All rupee
 * amounts are integer paise to avoid floating-point drift in a cost ledger.
 */

const RUPEES = 100; // paise per rupee

export const STUDENT_DAILY_BUDGET_PAISE = {
  /** Above this, the router is forced to the small model only (§10.3). */
  softCap: 5 * RUPEES,
  /** Above this, the student's session stops with a friendly message. */
  hardStop: 8 * RUPEES,
};

export const STUDENT_DAILY_TURN_LIMIT = 40; // soft stop

export const GLOBAL_MONTHLY_BUDGET_PAISE = {
  /** Operator alert only - sessions keep running. */
  alert: 11_500 * RUPEES,
  /** New tutor sessions are disabled workspace-wide; the demo tenant is exempt. */
  hardStop: 14_000 * RUPEES,
};

/** Development spend cap, all purposes, per day (R-13). */
export const DEV_DAILY_SPEND_CAP_PAISE = 1_500 * RUPEES;
/** Env var that lets the gateway refuse `live` calls above the dev cap unless set to '1'. */
export const DEV_SPEND_OVERRIDE_ENV_VAR = 'ALLOW_OVERSPEND';

/** Per-agent-run ceiling, in paise - the circuit breaker for a single run (rule 11). */
export const AGENT_RUN_BUDGET_PAISE = {
  A1: 1.5 * RUPEES, // per tutor turn
  A2: 25 * RUPEES, // per lesson
  A3: 0.5 * RUPEES, // per grade
  A4: 15 * RUPEES, // per section, per night
} as const satisfies Record<'A1' | 'A2' | 'A3' | 'A4', number>;
