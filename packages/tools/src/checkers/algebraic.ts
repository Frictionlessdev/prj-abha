import { MAX_EXPRESSION_LENGTH, restrictedMath } from './math-instance.js';
import type { CheckResult } from './types.js';

/** §6A.3 (A3): algebraic equivalence, e.g. "2(x+1)" vs "2x+2" - mathjs's own `symbolicEqual`, not a numeric sample. */
export function checkAlgebraic(given: string, expected: string): CheckResult {
  if (given.length > MAX_EXPRESSION_LENGTH || expected.length > MAX_EXPRESSION_LENGTH) {
    return { result: 'unknown', reason: 'expression too long' };
  }
  try {
    const equal = restrictedMath.symbolicEqual(restrictedMath.parse(given), restrictedMath.parse(expected));
    return equal ? { result: 'correct' } : { result: 'incorrect' };
  } catch (err) {
    return { result: 'unknown', reason: `could not parse: ${(err as Error).message}` };
  }
}
