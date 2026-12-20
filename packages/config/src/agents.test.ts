import { describe, expect, it } from 'vitest';
import { AGENT_LIMITS } from './agents.js';
import { AGENT_RUN_BUDGET_PAISE } from './budgets.js';

describe('AGENT_LIMITS', () => {
  it('covers exactly A1-A4', () => {
    expect(Object.keys(AGENT_LIMITS).sort()).toEqual(['A1', 'A2', 'A3', 'A4']);
  });

  it('maxInrPaise is always read from budgets.ts, never duplicated', () => {
    for (const agent of ['A1', 'A2', 'A3', 'A4'] as const) {
      expect(AGENT_LIMITS[agent].maxInrPaise).toBe(AGENT_RUN_BUDGET_PAISE[agent]);
    }
  });

  it('A1/A2 maxSteps match the PRD-confirmed CLAUDE.md agent table', () => {
    expect(AGENT_LIMITS.A1.maxSteps).toBe(3);
    expect(AGENT_LIMITS.A2.maxSteps).toBe(12);
  });

  it('every agent has a positive maxSteps and timeoutMs - no agent runs unbounded', () => {
    for (const agent of Object.values(AGENT_LIMITS)) {
      expect(agent.maxSteps).toBeGreaterThan(0);
      expect(agent.timeoutMs).toBeGreaterThan(0);
    }
  });

  it('T10.1/D5: every agent has a positive maxToolResultBytes - no tool result goes unbounded', () => {
    for (const agent of Object.values(AGENT_LIMITS)) {
      expect(agent.maxToolResultBytes).toBeGreaterThan(0);
    }
  });
});
