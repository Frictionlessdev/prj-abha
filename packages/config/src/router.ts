/**
 * Tutor model router policy (§9.2, FR-TUT-04). Config-driven so moving to
 * the production mix is a config change, never a code change.
 */

export const ROUTER_MAX_MID_SHARE = {
  poc: 0.45,
  full: 0.1,
} as const;

/** Which profile is active right now - this is the PoC. */
export const ACTIVE_ROUTER_PROFILE: keyof typeof ROUTER_MAX_MID_SHARE = 'poc';

export type RouterEscalationReason =
  | 'multi_step_problem'
  | 'image_attached'
  | 'two_consecutive_wrong_attempts'
  | 'low_guardrail_confidence'
  | 'student_still_confused_twice';

/** Guardrail confidence below this triggers escalation to the mid tier. */
export const ROUTER_GUARDRAIL_CONFIDENCE_THRESHOLD = 0.6;

/** Consecutive wrong attempts on the same concept that trigger escalation. */
export const ROUTER_WRONG_ATTEMPT_ESCALATION_THRESHOLD = 2;

/** Turns without an escalation trigger before de-escalating back to small. */
export const ROUTER_DEESCALATION_TURN_COUNT = 3;

/** Times the student must say they still don't understand before escalating. */
export const ROUTER_STUDENT_CONFUSION_ESCALATION_COUNT = 2;
