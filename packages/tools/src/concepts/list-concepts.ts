import { and, eq } from 'drizzle-orm';
import { chapter, concept, subject, type Db } from '@abha/db';
import { defineTool } from '@abha/agents';
import { z } from 'zod';
import { runReadOnly } from '../lib/read-only.js';

export const LIST_CONCEPTS_INPUT = z.object({
  subject: z.string(),
  chapterId: z.string().uuid().optional(),
}).strict();

export interface ListedConcept {
  id: string;
  nameEn: string;
  nameHi: string;
  chapterId: string;
}

/**
 * §6A.3 (A2's tool list): "Approved concepts only." `concept.status` is a
 * real column (unlike `content_chunk`, which has no approval column at
 * all - see `search-ncert.ts`), so this filters on it for real.
 *
 * T10.2/D6: `concept` has 0 real rows today - T1.3 (concept graph
 * generation) hasn't run yet. This queries the real table and real schema
 * regardless; it will genuinely return `[]` until T1.3 lands, which is the
 * correct behaviour for an empty table, not a bug to work around here.
 */
export function createListConceptsTool(db: Db) {
  return defineTool({
    name: 'list_concepts',
    description: "Lists approved concepts for a subject, optionally narrowed to one chapter.",
    input: LIST_CONCEPTS_INPUT,
    access: 'read',
    async run(input, ctx) {
      const result = await runReadOnly<ListedConcept>(
        db,
        ctx,
        (tx) =>
          tx
            .select({ id: concept.id, nameEn: concept.nameEn, nameHi: concept.nameHi, chapterId: concept.chapterId })
            .from(concept)
            .innerJoin(chapter, eq(concept.chapterId, chapter.id))
            .innerJoin(subject, eq(chapter.subjectId, subject.id))
            .where(and(eq(concept.status, 'approved'), eq(subject.code, input.subject), input.chapterId ? eq(concept.chapterId, input.chapterId) : undefined)),
        { rowCap: 100 },
      );
      return result;
    },
  });
}
