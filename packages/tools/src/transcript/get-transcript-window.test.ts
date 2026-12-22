import { describe, expect, it } from 'vitest';
import { GET_TRANSCRIPT_WINDOW_INPUT } from './get-transcript-window.js';

describe('GET_TRANSCRIPT_WINDOW_INPUT', () => {
  it('accepts a well-formed window', () => {
    expect(GET_TRANSCRIPT_WINDOW_INPUT.safeParse({ fromIdx: 0, toIdx: 5 }).success).toBe(true);
  });

  it('rejects fromIdx > toIdx', () => {
    const result = GET_TRANSCRIPT_WINDOW_INPUT.safeParse({ fromIdx: 5, toIdx: 0 });
    expect(result.success).toBe(false);
  });

  it('rejects a span wider than the cap', () => {
    const result = GET_TRANSCRIPT_WINDOW_INPUT.safeParse({ fromIdx: 0, toIdx: 1000 });
    expect(result.success).toBe(false);
  });

  it('rejects extra keys (strict)', () => {
    const result = GET_TRANSCRIPT_WINDOW_INPUT.safeParse({ fromIdx: 0, toIdx: 5, extra: 'nope' });
    expect(result.success).toBe(false);
  });

  it('rejects a negative fromIdx', () => {
    const result = GET_TRANSCRIPT_WINDOW_INPUT.safeParse({ fromIdx: -1, toIdx: 5 });
    expect(result.success).toBe(false);
  });
});
