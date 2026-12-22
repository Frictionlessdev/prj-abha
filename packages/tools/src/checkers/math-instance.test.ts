import { describe, expect, it } from 'vitest';
import { restrictedMath } from './math-instance.js';

describe('restrictedMath', () => {
  it('blocks import() - the real injection vector for untrusted expression text', () => {
    expect(() => restrictedMath.evaluate('import({foo: 1})', {})).toThrow(/import is disabled/);
  });

  it('blocks createUnit()', () => {
    expect(() => restrictedMath.evaluate('createUnit("fooUnit")', {})).toThrow(/createUnit is disabled/);
  });

  it('still allows ordinary evaluation, parsing and symbolicEqual (the actual feature)', () => {
    expect(restrictedMath.evaluate('2+2', {})).toBe(4);
    expect(restrictedMath.symbolicEqual(restrictedMath.parse('2*(x+1)'), restrictedMath.parse('2*x+2'))).toBe(true);
    expect(restrictedMath.unit('1 km').equals(restrictedMath.unit('1000 m'))).toBe(true);
  });
});
