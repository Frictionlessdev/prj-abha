import { describe, expect, it } from 'vitest';
import { checkNumeric } from './numeric.js';

describe('checkNumeric', () => {
  it('correct within tolerance', () => {
    expect(checkNumeric('2+2', '4')).toEqual({ result: 'correct' });
    expect(checkNumeric('4.0000001', '4', 1e-6)).toEqual({ result: 'correct' });
  });

  it('incorrect outside tolerance', () => {
    expect(checkNumeric('5', '4')).toEqual({ result: 'incorrect' });
  });

  it('unknown on malformed expressions', () => {
    const result = checkNumeric('2+', '4');
    expect(result.result).toBe('unknown');
  });

  it('unknown on a non-finite result', () => {
    const result = checkNumeric('1/0', '4');
    expect(result.result).toBe('unknown');
  });

  it('unknown on an expression that is far too long', () => {
    const result = checkNumeric('1+'.repeat(1000) + '1', '4');
    expect(result.result).toBe('unknown');
  });
});
