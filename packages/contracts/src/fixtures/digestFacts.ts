import type { DigestFacts } from '../schemas/agent.js';

export const validDigestFactsFixture: DigestFacts = {
  pseudoId: 'pseudo-abc123',
  date: '2026-12-13',
  topicsTaught: [{ conceptId: 'CBSE8.MATH.CH03.C02', name: 'Square roots' }],
  practised: { items: 6, correct: 4, minutes: 12 },
  strength: { conceptId: 'CBSE8.MATH.CH03.C02', evidence: 'Got 4 of 6 practice items right.' },
  weakSpot: null,
  askYourChild: 'Ask them to find the square root of 81 without a calculator.',
};

export const invalidDigestFactsFixtures: Record<string, unknown> = {
  askYourChildTooLong: { ...validDigestFactsFixture, askYourChild: 'x'.repeat(201) },
  practisedMissingField: {
    ...validDigestFactsFixture,
    practised: { items: 6, correct: 4 },
  },
};
