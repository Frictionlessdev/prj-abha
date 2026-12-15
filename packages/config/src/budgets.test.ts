import { describe, expect, it } from 'vitest';
import {
  AGENT_RUN_BUDGET_PAISE,
  DEV_DAILY_SPEND_CAP_PAISE,
  GLOBAL_MONTHLY_BUDGET_PAISE,
  STUDENT_DAILY_BUDGET_PAISE,
  STUDENT_DAILY_TURN_LIMIT,
} from './budgets.js';

describe('budgets', () => {
  it('student daily budget matches §10.3, in paise, soft cap below hard stop', () => {
    expect(STUDENT_DAILY_BUDGET_PAISE.softCap).toBe(500);
    expect(STUDENT_DAILY_BUDGET_PAISE.hardStop).toBe(800);
    expect(STUDENT_DAILY_BUDGET_PAISE.softCap).toBeLessThan(STUDENT_DAILY_BUDGET_PAISE.hardStop);
  });

  it('student daily turn limit is 40', () => {
    expect(STUDENT_DAILY_TURN_LIMIT).toBe(40);
  });

  it('global monthly budget matches §10.3, alert below hard stop', () => {
    expect(GLOBAL_MONTHLY_BUDGET_PAISE.alert).toBe(1_150_000);
    expect(GLOBAL_MONTHLY_BUDGET_PAISE.hardStop).toBe(1_400_000);
    expect(GLOBAL_MONTHLY_BUDGET_PAISE.alert).toBeLessThan(GLOBAL_MONTHLY_BUDGET_PAISE.hardStop);
  });

  it('dev daily spend cap is ₹1,500', () => {
    expect(DEV_DAILY_SPEND_CAP_PAISE).toBe(150_000);
  });

  it('per-agent-run budgets match §10.3', () => {
    expect(AGENT_RUN_BUDGET_PAISE.A1).toBe(150);
    expect(AGENT_RUN_BUDGET_PAISE.A2).toBe(2500);
    expect(AGENT_RUN_BUDGET_PAISE.A3).toBe(50);
    expect(AGENT_RUN_BUDGET_PAISE.A4).toBe(1500);
  });
});
