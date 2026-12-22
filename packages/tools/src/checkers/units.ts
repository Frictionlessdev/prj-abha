import type { Unit } from 'mathjs';
import { MAX_EXPRESSION_LENGTH, restrictedMath } from './math-instance.js';
import type { CheckResult } from './types.js';

/** §6A.3 (A3): "unit checks for Science numericals" - dimension must match (e.g. m vs s is a hard mismatch, not just "incorrect"), value must match after conversion. */
export function checkUnits(given: string, expected: string): CheckResult {
  if (given.length > MAX_EXPRESSION_LENGTH || expected.length > MAX_EXPRESSION_LENGTH) {
    return { result: 'unknown', reason: 'expression too long' };
  }
  let givenUnit: Unit;
  let expectedUnit: Unit;
  try {
    givenUnit = restrictedMath.unit(given);
    expectedUnit = restrictedMath.unit(expected);
  } catch (err) {
    return { result: 'unknown', reason: `could not parse: ${(err as Error).message}` };
  }
  if (!givenUnit.equalBase(expectedUnit)) {
    return { result: 'unknown', reason: 'dimension mismatch - not comparable' };
  }
  return givenUnit.equals(expectedUnit) ? { result: 'correct' } : { result: 'incorrect' };
}
