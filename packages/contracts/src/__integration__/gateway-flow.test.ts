/**
 * Proves the two-tier design (T0.3/D2) actually works together: a lenient
 * JSON Schema (what Claude's structured-outputs API sees) plus a strict zod
 * schema (what we actually trust). No network, no Claude call - just our
 * own code. Imports by package name, as a real consumer would, not by
 * relative path (requires the self-referencing `exports` field).
 */
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import {
  LessonExtraction,
  OUTPUT_SCHEMAS,
  toOutputFormatSchema,
  validGuardrailVerdictFixture,
  validLessonExtractionFixture,
  validRevisionPlanFixture,
} from '@abha/contracts';

// ajv's CJS default export doesn't type-check cleanly as constructable under
// NodeNext interop - require() sidesteps the ambiguity and always returns
// the real constructor at runtime. zod's z.toJSONSchema() emits draft
// 2020-12 ($schema: https://json-schema.org/draft/2020-12/schema), which
// plain ajv (draft-07) doesn't recognise - ajv/dist/2020 does.
const require = createRequire(import.meta.url);
const Ajv2020 = require('ajv/dist/2020') as new (opts?: { strict?: boolean }) => {
  compile: (schema: unknown) => ((data: unknown) => boolean) & { errors?: unknown };
};
const ajv = new Ajv2020({ strict: false });

describe('package barrel exposes everything a consumer needs', () => {
  it('exports every output schema, the exporter, and fixtures by package name', () => {
    expect(OUTPUT_SCHEMAS.LessonExtraction).toBe(LessonExtraction);
    expect(typeof toOutputFormatSchema).toBe('function');
    expect(validLessonExtractionFixture.lessonId).toBeTruthy();
  });
});

describe('gateway flow: lenient JSON Schema + strict zod, for each output schema', () => {
  const cases: [string, unknown][] = [
    ['LessonExtraction', validLessonExtractionFixture],
    ['RevisionPlan', validRevisionPlanFixture],
    ['GuardrailVerdict', validGuardrailVerdictFixture],
  ];

  it.each(cases)('%s: a valid fixture passes both layers', (name, fixture) => {
    const schema = OUTPUT_SCHEMAS[name as keyof typeof OUTPUT_SCHEMAS];
    const jsonSchema = toOutputFormatSchema(schema);
    const validateLenient = ajv.compile(jsonSchema);

    expect(validateLenient(fixture), JSON.stringify(validateLenient.errors)).toBe(true);
    expect(() => schema.parse(fixture)).not.toThrow();
  });

  it('an out-of-range confidence passes the lenient JSON Schema but is caught by strict zod - the exact gap D2 relies on', () => {
    const outOfRange = {
      ...validLessonExtractionFixture,
      concepts: [{ ...validLessonExtractionFixture.concepts[0], confidence: 5 }],
    };
    const jsonSchema = toOutputFormatSchema(LessonExtraction);
    const validateLenient = ajv.compile(jsonSchema);

    // Lenient: `minimum`/`maximum` were stripped, so confidence: 5 is accepted.
    expect(validateLenient(outOfRange)).toBe(true);
    // Strict: zod still enforces .min(0).max(1) at runtime.
    expect(() => LessonExtraction.parse(outOfRange)).toThrow();
  });
});
