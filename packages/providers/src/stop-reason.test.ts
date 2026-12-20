import { describe, expect, it } from 'vitest';
import { checkStopReason } from './stop-reason.js';

describe('checkStopReason', () => {
  it('returns a typed refusal failure for "refusal", content never read', () => {
    const result = checkStopReason('refusal');
    expect(result).toEqual({ ok: false, kind: 'refusal', message: expect.any(String) });
  });

  it('returns a typed max_tokens failure for "max_tokens"', () => {
    const result = checkStopReason('max_tokens');
    expect(result).toEqual({ ok: false, kind: 'max_tokens', message: expect.any(String) });
  });

  it('returns null (proceed) for end_turn, stop_sequence, tool_use and null', () => {
    for (const reason of ['end_turn', 'stop_sequence', 'tool_use', null]) {
      expect(checkStopReason(reason)).toBeNull();
    }
  });

  it('returns null (proceed) for an unknown beta-only reason like "compaction"', () => {
    expect(checkStopReason('compaction')).toBeNull();
  });
});
