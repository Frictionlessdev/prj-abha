import { z } from 'zod';

/**
 * PRD §8.7 (v1.1) - agent hand-off schemas. Moved into contracts ahead of the
 * freeze per T0.3/D1 (approved) - packages/agents imports these rather than
 * redefining them in src/types.ts.
 */

/** A3's output. Exported to JSON Schema. */
export const GradeResult = z.object({
  itemId: z.string(),
  method: z.enum(['deterministic', 'llm', 'vision']),
  correct: z.boolean(),
  partialCredit: z.number().min(0).max(1),
  firstWrongStep: z.object({ index: z.number(), text: z.string(), why: z.string() }).nullable(),
  misconceptionTag: z.string().nullable(),
  confidence: z.number().min(0).max(1),
});

export type GradeResult = z.infer<typeof GradeResult>;

/** A4's output, input to the parent digest. Exported to JSON Schema. */
export const DigestFacts = z.object({
  pseudoId: z.string(),
  date: z.string(),
  topicsTaught: z.array(z.object({ conceptId: z.string(), name: z.string() })),
  practised: z.object({ items: z.number(), correct: z.number(), minutes: z.number() }),
  strength: z.object({ conceptId: z.string(), evidence: z.string() }).nullable(),
  weakSpot: z.object({ conceptId: z.string(), evidence: z.string() }).nullable(),
  askYourChild: z.string().max(200),
});

export type DigestFacts = z.infer<typeof DigestFacts>;

/** Section-level nightly insights job output. Exported to JSON Schema. */
export const SectionInsights = z.object({
  sectionId: z.string(),
  date: z.string(),
  summary: z.string().max(600),
  reteach: z
    .array(
      z.object({
        conceptId: z.string(),
        shareStruggling: z.number(),
        suggestion: z.string().max(300),
      }),
    )
    .max(3),
});

export type SectionInsights = z.infer<typeof SectionInsights>;
