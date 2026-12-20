import { describe, expect, it } from 'vitest';
import { createDefaultPiiGuard } from './pii-guard.js';
import type Anthropic from '@anthropic-ai/sdk';

function messages(text: string): Anthropic.Messages.MessageParam[] {
  return [{ role: 'user', content: text }];
}

describe('createDefaultPiiGuard', () => {
  it('blocks an Indian mobile number in the message text', () => {
    const guard = createDefaultPiiGuard();
    const result = guard.check(messages('call me on 9876543210'));
    expect(result).toEqual({ ok: false, reason: expect.any(String) });
  });

  it('blocks a +91-prefixed mobile number', () => {
    const guard = createDefaultPiiGuard();
    expect(guard.check(messages('my number is +91 98765 43210')).ok).toBe(false);
  });

  it('does not block ordinary tutoring text with numbers that are not phone numbers', () => {
    const guard = createDefaultPiiGuard();
    expect(guard.check(messages('2 plus 2 equals 4, and the year is 2026')).ok).toBe(true);
  });

  it('blocks an injected roster name', () => {
    const guard = createDefaultPiiGuard(['Aarav Sharma']);
    expect(guard.check(messages('my friend Aarav Sharma said hi')).ok).toBe(false);
  });

  it('blocks nothing by default when no roster is injected', () => {
    const guard = createDefaultPiiGuard();
    expect(guard.check(messages('my friend Aarav Sharma said hi')).ok).toBe(true);
  });
});
