import { describe, expect, it } from 'vitest';
import { checkMcq } from './mcq.js';

describe('checkMcq', () => {
  it('matches exactly', () => {
    expect(checkMcq('B', 'B')).toEqual({ result: 'correct' });
  });

  it('case and whitespace insensitive', () => {
    expect(checkMcq('  b ', 'B')).toEqual({ result: 'correct' });
  });

  it('mismatched answer is incorrect', () => {
    expect(checkMcq('A', 'B')).toEqual({ result: 'incorrect' });
  });
});
