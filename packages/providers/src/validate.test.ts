import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { validateOutput } from './validate.js';

describe('validateOutput', () => {
  const schema = z.object({ answer: z.number() });

  it('parses and validates well-formed JSON matching the schema', () => {
    const result = validateOutput('{"answer": 42}', schema);
    expect(result).toEqual({ ok: true, data: { answer: 42 } });
  });

  it('returns schema_invalid-flavoured failure for malformed JSON, never throws', () => {
    const result = validateOutput('not json', schema);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/not valid JSON/);
  });

  it('returns a failure for JSON that fails schema validation, with no data under ok:true', () => {
    const result = validateOutput('{"answer": "forty-two"}', schema);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/schema validation/);
    expect((result as { data?: unknown }).data).toBeUndefined();
  });
});
