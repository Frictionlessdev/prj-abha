import type { GuardrailVerdict } from '../schemas/guardrail.js';

export const validGuardrailVerdictFixture: GuardrailVerdict = {
  intent: 'learning',
  matchedHomeworkIds: [],
  confidence: 0.92,
  action: 'allow',
};

export const invalidGuardrailVerdictFixtures: Record<string, unknown> = {
  unknownIntent: { ...validGuardrailVerdictFixture, intent: 'curious' },
  unknownAction: { ...validGuardrailVerdictFixture, action: 'ignore' },
  matchedHomeworkIdsNotArray: { ...validGuardrailVerdictFixture, matchedHomeworkIds: 'hw-1' },
};
