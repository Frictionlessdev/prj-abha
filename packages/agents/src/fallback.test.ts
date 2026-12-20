import { describe, expect, it } from 'vitest';
import { invokeFallback, mapStopReasonToStatus } from './fallback.js';
import { createRunContext } from './binding.js';
import type { AgentSpec } from './types.js';

describe('mapStopReasonToStatus - D6 table', () => {
  it.each([
    ['max_steps', 'stopped_budget', 'max_steps'],
    ['max_inr', 'stopped_budget', 'max_inr'],
    ['timeout', 'stopped_budget', 'timeout'],
    ['refusal', 'fallback', 'refusal'],
    ['max_tokens', 'fallback', 'max_tokens'],
  ] as const)('%s -> status=%s, fallbackReason=%s', (reason, status, fallbackReason) => {
    expect(mapStopReasonToStatus(reason)).toEqual({ status, fallbackReason });
  });

  it('a provider_error:<code> reason maps to fallback status with "error:<code>"', () => {
    expect(mapStopReasonToStatus('provider_error:schema_invalid')).toEqual({ status: 'fallback', fallbackReason: 'error:schema_invalid' });
  });
});

describe('invokeFallback', () => {
  const ctx = createRunContext({ schoolId: 's', sectionId: 'sec', date: 'd', trigger: { kind: 'turn', ref: 'r' } });

  it('returns the fallback output on success', async () => {
    const spec: AgentSpec<{ summary: string }> = {
      id: 'A6', version: 'v1', tier: 'small', tools: [], limits: { maxSteps: 1, maxInr: 1, timeoutMs: 1, maxToolResultBytes: 1 },
      fallback: async (_c, reason) => ({ summary: `fallback: ${reason}` }),
    };
    const result = await invokeFallback(spec, ctx, 'max_steps');
    expect(result).toEqual({ ok: true, output: { summary: 'fallback: max_steps' } });
  });

  it('never silently swallows a fallback that itself throws', async () => {
    const spec: AgentSpec<{ summary: string }> = {
      id: 'A6', version: 'v1', tier: 'small', tools: [], limits: { maxSteps: 1, maxInr: 1, timeoutMs: 1, maxToolResultBytes: 1 },
      fallback: async () => {
        throw new Error('fallback itself broke');
      },
    };
    const result = await invokeFallback(spec, ctx, 'max_steps');
    expect(result).toEqual({ ok: false, error: 'fallback itself broke' });
  });
});
