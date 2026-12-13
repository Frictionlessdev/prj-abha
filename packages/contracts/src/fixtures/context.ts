import type { ContextPacket } from '../schemas/context.js';

/** Invented CBSE-style content (ADR-06/rule 1) - no real student data. */
export const validContextPacketFixture: ContextPacket = {
  pseudoId: 'pseudo-abc123',
  date: '2026-12-13',
  grade: 8,
  lessonsToday: [
    {
      subject: 'MATH',
      summary: 'Introduced square roots via prime factorisation, worked three examples on the board.',
      concepts: [{ id: 'CBSE8.MATH.CH03.C02', name: 'Square roots', depth: 'introduced' }],
      teacherExamples: ['Find the square root of 144 by prime factorisation.'],
      homework: [{ text: 'Exercise 3.2, Q1-Q4', questionItemIds: ['q-001', 'q-002'] }],
    },
  ],
  pacingChapter: { MATH: 'chapter-03', SCI: 'chapter-05' },
  masterySnapshot: [{ conceptId: 'CBSE8.MATH.CH03.C02', score: 0.4, band: 'developing' }],
  planId: 'plan-xyz789',
  locale: 'en',
};

/** Each entry breaks exactly one constraint - named for what it violates. */
export const invalidContextPacketFixtures: Record<string, unknown> = {
  wrongGrade: { ...validContextPacketFixture, grade: 9 },
  tooManyTeacherExamples: {
    ...validContextPacketFixture,
    lessonsToday: [
      {
        ...validContextPacketFixture.lessonsToday[0],
        teacherExamples: ['a', 'b', 'c', 'd', 'e', 'f'],
      },
    ],
  },
  tooManyMasterySnapshotEntries: {
    ...validContextPacketFixture,
    masterySnapshot: Array.from({ length: 21 }, (_, i) => ({
      conceptId: `CBSE8.MATH.CH03.C${String(i).padStart(2, '0')}`,
      score: 0.5,
      band: 'developing' as const,
    })),
  },
  invalidLocale: { ...validContextPacketFixture, locale: 'fr' },
};
