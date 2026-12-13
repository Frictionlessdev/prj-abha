/**
 * JSON Schema keywords Claude's structured-outputs API rejects with a 400
 * (per the Product Manager's research, T0.3/D2 - confirm exactly on our
 * account in T0.8). `minItems`/`maxItems` and `pattern` are kept for now;
 * T0.8 may need to add them here.
 */
export const STRIPPED_KEYWORDS = [
  'minimum',
  'maximum',
  'minLength',
  'maxLength',
  'multipleOf',
] as const;
