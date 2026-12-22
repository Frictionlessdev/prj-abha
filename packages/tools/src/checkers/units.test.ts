import { describe, expect, it } from 'vitest';
import { checkUnits } from './units.js';

describe('checkUnits', () => {
  it('equivalent after conversion', () => {
    expect(checkUnits('1 km', '1000 m')).toEqual({ result: 'correct' });
  });

  it('same dimension, different value', () => {
    expect(checkUnits('500 m', '1000 m')).toEqual({ result: 'incorrect' });
  });

  it('dimension mismatch is unknown, not incorrect', () => {
    const result = checkUnits('1 km', '5 s');
    expect(result.result).toBe('unknown');
  });

  it('unknown on an unparseable unit string', () => {
    const result = checkUnits('not a unit', '5 s');
    expect(result.result).toBe('unknown');
  });

  it('unknown on an expression that is far too long', () => {
    const result = checkUnits('1 '.repeat(1000) + 'm', '5 s');
    expect(result.result).toBe('unknown');
  });
});
