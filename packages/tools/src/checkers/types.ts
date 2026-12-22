export type CheckResult =
  | { result: 'correct' }
  | { result: 'incorrect' }
  /** Malformed/unparseable input, or anything the deterministic checker can't decide - never silently treated as wrong. */
  | { result: 'unknown'; reason: string };
