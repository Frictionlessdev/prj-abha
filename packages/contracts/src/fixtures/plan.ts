import type { RevisionPlan } from '../schemas/plan.js';

const baseCard = {
  kind: 'recap' as const,
  conceptIds: ['CBSE8.MATH.CH03.C02'],
  source: { type: 'ncert' as const, ref: 'NCERT-8-3' },
  title: 'Recap: square roots',
  bodyMd: 'A square root undoes squaring. 8 x 8 = 64, so the square root of 64 is 8.',
};

export const validRevisionPlanFixture: RevisionPlan = {
  minutes: 12,
  cards: [
    baseCard,
    { ...baseCard, kind: 'worked_example', title: 'Worked example: 144' },
    { ...baseCard, kind: 'practice', title: 'Practice: find the root', questionItemId: 'q-010' },
    { ...baseCard, kind: 'explain_back', title: 'Explain it back' },
  ],
};

export const invalidRevisionPlanFixtures: Record<string, unknown> = {
  minutesTooShort: { ...validRevisionPlanFixture, minutes: 5 },
  minutesTooLong: { ...validRevisionPlanFixture, minutes: 20 },
  tooFewCards: { ...validRevisionPlanFixture, cards: [baseCard, baseCard] },
  cardWithNoConceptIds: {
    ...validRevisionPlanFixture,
    cards: [{ ...baseCard, conceptIds: [] }, baseCard, baseCard, baseCard],
  },
};
