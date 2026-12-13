import { z } from 'zod';

/** PRD §8.6 - a single revision card within a RevisionPlan. */
export const RevisionCard = z.object({
  kind: z.enum(['recap', 'worked_example', 'practice', 'explain_back']),
  conceptIds: z.array(z.string()).min(1),
  source: z.object({ type: z.enum(['transcript', 'ncert', 'question_bank']), ref: z.string() }),
  title: z.string(),
  bodyMd: z.string(),
  questionItemId: z.string().optional(),
});

export type RevisionCard = z.infer<typeof RevisionCard>;

/** PRD §8.6 - the section-level revision plan (FR-CTX-01). Exported to JSON Schema. */
export const RevisionPlan = z.object({
  minutes: z.number().min(10).max(15),
  cards: z.array(RevisionCard).min(4).max(8),
});

export type RevisionPlan = z.infer<typeof RevisionPlan>;
