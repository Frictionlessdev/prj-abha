import type { CheckResult } from './types.js';

/** §6A.3 (A3): "MCQ is compared with the answer key" - case and whitespace insensitive, nothing more. */
export function checkMcq(given: string, answerKey: string): CheckResult {
  const normalize = (s: string) => s.trim().toLowerCase();
  return normalize(given) === normalize(answerKey) ? { result: 'correct' } : { result: 'incorrect' };
}
