import { describe, expect, it } from 'vitest';
import { STUDENT_DAILY_BUDGET_PAISE, AGENT_RUN_BUDGET_PAISE, DEV_DAILY_SPEND_CAP_PAISE } from '@abha/config';
import { checkBudget, estimateCostPaise, estimateInputTokens, type SpendReader } from './budget.js';
import type { LlmGatewayContext, LlmRequest } from './llm.js';

function baseRequest(overrides: Partial<LlmRequest> = {}): LlmRequest {
  return {
    purpose: 'synthetic.chat',
    tier: 'small',
    system: [],
    messages: [{ role: 'user', content: 'a'.repeat(400) }],
    maxTokens: 100,
    ...overrides,
  };
}

function reader(spend: Partial<Record<keyof SpendReader, number>>): SpendReader {
  return {
    async studentDailySpendPaise() {
      return spend.studentDailySpendPaise ?? 0;
    },
    async agentRunSpendPaise() {
      return spend.agentRunSpendPaise ?? 0;
    },
    async devDailySpendPaise() {
      return spend.devDailySpendPaise ?? 0;
    },
  };
}

const CTX: LlmGatewayContext = { schoolId: '11111111-1111-1111-1111-111111111111' };
const TODAY = () => new Date('2026-12-20T00:00:00Z');

describe('estimateInputTokens / estimateCostPaise', () => {
  it('produces a positive estimate from message text length, with no network call', () => {
    const req = baseRequest();
    expect(estimateInputTokens(req)).toBeGreaterThan(0);
    expect(estimateCostPaise(req.tier, req)).toBeGreaterThan(0);
  });
});

describe('checkBudget', () => {
  it('proceeds with softCapExceeded:false when well under every cap', async () => {
    const result = await checkBudget(baseRequest({ pseudoId: 'student-1' }), CTX, {
      reader: reader({}),
      providerMode: 'replay',
      allowOverspend: false,
      today: TODAY,
    });
    expect(result).toEqual({ proceed: true, softCapExceeded: false });
  });

  it('sets softCapExceeded but still proceeds once the soft cap is crossed', async () => {
    const result = await checkBudget(baseRequest({ pseudoId: 'student-1' }), CTX, {
      reader: reader({ studentDailySpendPaise: STUDENT_DAILY_BUDGET_PAISE.softCap }),
      providerMode: 'replay',
      allowOverspend: false,
      today: TODAY,
    });
    expect(result).toEqual({ proceed: true, softCapExceeded: true });
  });

  it('refuses with student_daily_hard once the hard stop would be exceeded', async () => {
    const result = await checkBudget(baseRequest({ pseudoId: 'student-1' }), CTX, {
      reader: reader({ studentDailySpendPaise: STUDENT_DAILY_BUDGET_PAISE.hardStop }),
      providerMode: 'replay',
      allowOverspend: false,
      today: TODAY,
    });
    expect(result.proceed).toBe(false);
    expect(!result.proceed && result.result).toMatchObject({ ok: false, kind: 'budget_exceeded', cap: 'student_daily_hard' });
  });

  it('refuses with agent_run once an agent run budget would be exceeded', async () => {
    const result = await checkBudget(baseRequest({}), { ...CTX, agentRunId: 'run-1', agent: 'A1' }, {
      reader: reader({ agentRunSpendPaise: AGENT_RUN_BUDGET_PAISE.A1 }),
      providerMode: 'replay',
      allowOverspend: false,
      today: TODAY,
    });
    expect(result.proceed).toBe(false);
    expect(!result.proceed && result.result).toMatchObject({ ok: false, kind: 'budget_exceeded', cap: 'agent_run' });
  });

  it('refuses with dev_daily in live mode once the dev cap would be exceeded', async () => {
    const result = await checkBudget(baseRequest({}), CTX, {
      reader: reader({ devDailySpendPaise: DEV_DAILY_SPEND_CAP_PAISE }),
      providerMode: 'live',
      allowOverspend: false,
      today: TODAY,
    });
    expect(result.proceed).toBe(false);
    expect(!result.proceed && result.result).toMatchObject({ ok: false, kind: 'budget_exceeded', cap: 'dev_daily' });
  });

  it('does not check the dev cap outside live mode', async () => {
    const result = await checkBudget(baseRequest({}), CTX, {
      reader: reader({ devDailySpendPaise: DEV_DAILY_SPEND_CAP_PAISE * 10 }),
      providerMode: 'replay',
      allowOverspend: false,
      today: TODAY,
    });
    expect(result.proceed).toBe(true);
  });

  it('ALLOW_OVERSPEND bypasses only the dev cap, not the student or agent-run caps', async () => {
    const devResult = await checkBudget(baseRequest({}), CTX, {
      reader: reader({ devDailySpendPaise: DEV_DAILY_SPEND_CAP_PAISE }),
      providerMode: 'live',
      allowOverspend: true,
      today: TODAY,
    });
    expect(devResult.proceed).toBe(true);

    const studentResult = await checkBudget(baseRequest({ pseudoId: 'student-1' }), CTX, {
      reader: reader({ studentDailySpendPaise: STUDENT_DAILY_BUDGET_PAISE.hardStop }),
      providerMode: 'live',
      allowOverspend: true,
      today: TODAY,
    });
    expect(studentResult.proceed).toBe(false);
  });
});
