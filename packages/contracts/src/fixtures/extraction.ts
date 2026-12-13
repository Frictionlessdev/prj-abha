import type { LessonExtraction } from '../schemas/extraction.js';

export const validLessonExtractionFixture: LessonExtraction = {
  lessonId: 'lesson-001',
  subject: 'MATH',
  summary: 'Covered square roots of perfect squares using prime factorisation, with worked examples.',
  concepts: [
    {
      conceptId: 'CBSE8.MATH.CH03.C02',
      depth: 'introduced',
      evidenceSegmentIdx: [4, 7],
      confidence: 0.86,
    },
  ],
  teacherExamples: [
    { text: 'Find the square root of 144.', conceptId: 'CBSE8.MATH.CH03.C02', segmentIdx: 5 },
  ],
  misconceptionsMentioned: [],
  homework: [
    {
      text: 'Exercise 3.2, Q1-Q4',
      textbookRef: 'NCERT-8-3-ex3.2',
      conceptIds: ['CBSE8.MATH.CH03.C02'],
      segmentIdx: 20,
    },
  ],
  offSyllabusContent: [],
};

export const invalidLessonExtractionFixtures: Record<string, unknown> = {
  confidenceOutOfRange: {
    ...validLessonExtractionFixture,
    concepts: [{ ...validLessonExtractionFixture.concepts[0], confidence: 1.4 }],
  },
  emptyEvidenceSegmentIdx: {
    ...validLessonExtractionFixture,
    concepts: [{ ...validLessonExtractionFixture.concepts[0], evidenceSegmentIdx: [] }],
  },
  summaryTooLong: { ...validLessonExtractionFixture, summary: 'x'.repeat(1201) },
  wrongSubject: { ...validLessonExtractionFixture, subject: 'ENGLISH' },
};
