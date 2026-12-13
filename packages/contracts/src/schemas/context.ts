import { z } from 'zod';

/** PRD §8.5 - the tutor's input. Not a model output; never exported to JSON Schema. */
export const ContextPacket = z.object({
  pseudoId: z.string(),
  date: z.string(), // IST date
  grade: z.literal(8),
  lessonsToday: z.array(
    z.object({
      subject: z.enum(['MATH', 'SCI']),
      summary: z.string().max(1200),
      concepts: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          depth: z.enum(['introduced', 'practised', 'revised']),
        }),
      ),
      teacherExamples: z.array(z.string()).max(5),
      homework: z.array(z.object({ text: z.string(), questionItemIds: z.array(z.string()) })),
    }),
  ),
  pacingChapter: z.record(z.string(), z.string()), // subject -> chapter id
  masterySnapshot: z
    .array(
      z.object({
        conceptId: z.string(),
        score: z.number(),
        band: z.enum(['weak', 'developing', 'secure']),
      }),
    )
    .max(20),
  planId: z.string().optional(),
  locale: z.enum(['en', 'hi', 'hinglish']),
});

export type ContextPacket = z.infer<typeof ContextPacket>;
