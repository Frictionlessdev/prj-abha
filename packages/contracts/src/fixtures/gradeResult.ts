import type { GradeResult } from '../schemas/agent.js';

export const validGradeResultFixture: GradeResult = {
  itemId: 'q-010',
  method: 'deterministic',
  correct: false,
  partialCredit: 0.5,
  firstWrongStep: { index: 2, text: 'sqrt(64) = 7', why: 'Multiplied instead of finding the root.' },
  misconceptionTag: 'sqrt-vs-multiply',
  confidence: 0.95,
};

export const invalidGradeResultFixtures: Record<string, unknown> = {
  partialCreditOutOfRange: { ...validGradeResultFixture, partialCredit: 1.2 },
  confidenceOutOfRange: { ...validGradeResultFixture, confidence: -0.1 },
  unknownMethod: { ...validGradeResultFixture, method: 'guess' },
};
