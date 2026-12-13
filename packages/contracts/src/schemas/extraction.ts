import { z } from 'zod';

/** PRD §8.6 - A2's structured output (FR-EXT-01). Exported to JSON Schema. */
export const LessonExtraction = z.object({
  lessonId: z.string(),
  subject: z.enum(['MATH', 'SCI']),
  summary: z.string().max(1200),
  concepts: z.array(
    z.object({
      conceptId: z.string(), // must be in the approved list given in the prompt
      depth: z.enum(['introduced', 'practised', 'revised']),
      evidenceSegmentIdx: z.array(z.number()).min(1),
      confidence: z.number().min(0).max(1),
    }),
  ),
  teacherExamples: z.array(
    z.object({ text: z.string(), conceptId: z.string(), segmentIdx: z.number() }),
  ),
  misconceptionsMentioned: z.array(z.object({ text: z.string(), conceptId: z.string() })),
  homework: z.array(
    z.object({
      text: z.string(),
      textbookRef: z.string().nullable(),
      conceptIds: z.array(z.string()),
      segmentIdx: z.number(),
    }),
  ),
  offSyllabusContent: z.array(z.string()), // things said that map to no concept
});

export type LessonExtraction = z.infer<typeof LessonExtraction>;
