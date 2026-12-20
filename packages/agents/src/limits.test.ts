import { describe, expect, it } from 'vitest';
import type { LlmRequest } from '@abha/providers';
import { checkLimits, createLimitsState, recordStep, truncateToolResult } from './limits.js';
import type { AgentLimitsSpec } from './types.js';

const LIMITS: AgentLimitsSpec = { maxSteps: 2, maxInr: 100, timeoutMs: 1000, maxToolResultBytes: 50 };

function req(overrides: Partial<LlmRequest> = {}): Pick<LlmRequest, 'tier' | 'system' | 'messages' | 'maxTokens'> {
  return { tier: 'small', system: [], messages: [{ role: 'user', content: 'hi' }], maxTokens: 50, ...overrides };
}

describe('checkLimits', () => {
  it('passes when well under every limit', () => {
    const state = createLimitsState(() => 0);
    expect(checkLimits(state, LIMITS, req(), () => 0)).toEqual({ ok: true });
  });

  it('stops at max_steps once the step cap is reached', () => {
    const state = { steps: 2, spentPaise: 0, startedAt: 0 };
    expect(checkLimits(state, LIMITS, req(), () => 0)).toEqual({ ok: false, reason: 'max_steps' });
  });

  it('stops at max_inr once the next call would exceed the rupee budget', () => {
    // maxInr: 100 paise; a huge system prompt makes the estimate blow past it.
    const state = { steps: 0, spentPaise: 0, startedAt: 0 };
    const bigReq = req({ system: [{ type: 'text', text: 'x'.repeat(1_000_000) }] });
    expect(checkLimits(state, LIMITS, bigReq, () => 0)).toEqual({ ok: false, reason: 'max_inr' });
  });

  it('does not stop when already-spent plus the estimate stays at or under the cap', () => {
    const state = { steps: 0, spentPaise: 0, startedAt: 0 };
    expect(checkLimits(state, LIMITS, req(), () => 0)).toEqual({ ok: true });
  });

  it('stops at timeout once the wall-clock limit is exceeded', () => {
    const state = { steps: 0, spentPaise: 0, startedAt: 0 };
    expect(checkLimits(state, LIMITS, req(), () => 1001)).toEqual({ ok: false, reason: 'timeout' });
  });

  it('checks max_steps before max_inr before timeout - step cap wins even if others would also fail', () => {
    const state = { steps: 2, spentPaise: 0, startedAt: 0 };
    const bigReq = req({ system: [{ type: 'text', text: 'x'.repeat(1_000_000) }] });
    expect(checkLimits(state, LIMITS, bigReq, () => 1001)).toEqual({ ok: false, reason: 'max_steps' });
  });
});

describe('recordStep', () => {
  it('increments steps and accumulates spend without mutating the input state', () => {
    const state = createLimitsState(() => 0);
    const next = recordStep(state, 25);
    expect(next).toEqual({ steps: 1, spentPaise: 25, startedAt: 0 });
    expect(state).toEqual({ steps: 0, spentPaise: 0, startedAt: 0 });
  });
});

describe('truncateToolResult', () => {
  it('leaves short content untouched', () => {
    expect(truncateToolResult('short', 100)).toBe('short');
  });

  it('truncates long content and appends an explicit note', () => {
    const long = 'a'.repeat(200);
    const result = truncateToolResult(long, 50);
    expect(result).toContain('[truncated: 50 of 200 bytes]');
    expect(result.startsWith('a'.repeat(50))).toBe(true);
  });

  it('truncates on a byte boundary, never splitting a multi-byte UTF-8 character', () => {
    const multiByte = '🎉'.repeat(30); // each emoji is 4 bytes in UTF-8
    const result = truncateToolResult(multiByte, 10);
    // A clean decode (no replacement characters) proves no character was split mid-sequence.
    expect(result).not.toContain('�');
  });
});
