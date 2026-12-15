import { describe, expect, it } from 'vitest';
import {
  ACTIVE_ROUTER_PROFILE,
  ROUTER_DEESCALATION_TURN_COUNT,
  ROUTER_GUARDRAIL_CONFIDENCE_THRESHOLD,
  ROUTER_MAX_MID_SHARE,
  ROUTER_STUDENT_CONFUSION_ESCALATION_COUNT,
  ROUTER_WRONG_ATTEMPT_ESCALATION_THRESHOLD,
} from './router.js';

describe('router policy', () => {
  it('PoC mid-share cap is 0.45, FULL is 0.10', () => {
    expect(ROUTER_MAX_MID_SHARE.poc).toBe(0.45);
    expect(ROUTER_MAX_MID_SHARE.full).toBe(0.1);
  });

  it('the active profile for this PoC is "poc"', () => {
    expect(ACTIVE_ROUTER_PROFILE).toBe('poc');
  });

  it('escalation thresholds match §9.2', () => {
    expect(ROUTER_GUARDRAIL_CONFIDENCE_THRESHOLD).toBe(0.6);
    expect(ROUTER_WRONG_ATTEMPT_ESCALATION_THRESHOLD).toBe(2);
    expect(ROUTER_DEESCALATION_TURN_COUNT).toBe(3);
    expect(ROUTER_STUDENT_CONFUSION_ESCALATION_COUNT).toBe(2);
  });
});
