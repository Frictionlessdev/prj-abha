import type { SectionInsights } from '../schemas/agent.js';

export const validSectionInsightsFixture: SectionInsights = {
  sectionId: 'section-8a',
  date: '2026-12-13',
  summary: 'Most of the section is comfortable with square roots; a handful still confuse rooting with multiplying.',
  reteach: [
    {
      conceptId: 'CBSE8.MATH.CH03.C02',
      shareStruggling: 0.22,
      suggestion: 'Spend five minutes contrasting squaring and square-rooting side by side.',
    },
  ],
};

export const invalidSectionInsightsFixtures: Record<string, unknown> = {
  summaryTooLong: { ...validSectionInsightsFixture, summary: 'x'.repeat(601) },
  tooManyReteachEntries: {
    ...validSectionInsightsFixture,
    reteach: Array.from({ length: 4 }, (_, i) => ({
      conceptId: `CBSE8.MATH.CH03.C0${i}`,
      shareStruggling: 0.3,
      suggestion: 'Re-teach this concept.',
    })),
  },
  suggestionTooLong: {
    ...validSectionInsightsFixture,
    reteach: [{ ...validSectionInsightsFixture.reteach[0], suggestion: 'x'.repeat(301) }],
  },
};
