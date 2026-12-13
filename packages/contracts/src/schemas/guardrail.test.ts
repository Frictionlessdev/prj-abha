import { describe, expect, it } from 'vitest';
import { GuardrailVerdict } from './guardrail.js';
import { invalidGuardrailVerdictFixtures, validGuardrailVerdictFixture } from '../fixtures/guardrail.js';

describe('GuardrailVerdict', () => {
  it('parses the valid fixture', () => {
    expect(GuardrailVerdict.parse(validGuardrailVerdictFixture)).toEqual(validGuardrailVerdictFixture);
  });

  it.each(Object.entries(invalidGuardrailVerdictFixtures))('rejects %s', (_name, fixture) => {
    expect(() => GuardrailVerdict.parse(fixture)).toThrow();
  });
});
