import { describe, expect, it } from 'vitest';
import { checkAlgebraic } from './algebraic.js';

describe('checkAlgebraic', () => {
  it('equivalent expressions', () => {
    expect(checkAlgebraic('2*(x+1)', '2*x+2')).toEqual({ result: 'correct' });
  });

  it('non-equivalent expressions', () => {
    expect(checkAlgebraic('x+1', 'x+2')).toEqual({ result: 'incorrect' });
  });

  it('unknown on a malformed expression', () => {
    const result = checkAlgebraic('2+', 'x');
    expect(result.result).toBe('unknown');
  });

  it('unknown on an expression that is far too long', () => {
    const result = checkAlgebraic('x+'.repeat(1000) + 'x', 'x');
    expect(result.result).toBe('unknown');
  });
});
