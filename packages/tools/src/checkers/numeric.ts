import { MAX_EXPRESSION_LENGTH, restrictedMath } from './math-instance.js';
import type { CheckResult } from './types.js';

/** §6A.3 (A3): "numeric and algebraic answers are checked with mathjs (equivalence within tolerance)." */
export function checkNumeric(given: string, expected: string, tolerance = 1e-6): CheckResult {
  if (given.length > MAX_EXPRESSION_LENGTH || expected.length > MAX_EXPRESSION_LENGTH) {
    return { result: 'unknown', reason: 'expression too long' };
  }
  let givenValue: number;
  let expectedValue: number;
  try {
    givenValue = Number(restrictedMath.evaluate(given, {}));
    expectedValue = Number(restrictedMath.evaluate(expected, {}));
  } catch (err) {
    return { result: 'unknown', reason: `could not evaluate: ${(err as Error).message}` };
  }
  if (!Number.isFinite(givenValue) || !Number.isFinite(expectedValue)) {
    return { result: 'unknown', reason: 'evaluated to a non-finite value' };
  }
  return Math.abs(givenValue - expectedValue) <= tolerance ? { result: 'correct' } : { result: 'incorrect' };
}
