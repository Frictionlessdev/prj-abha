import { eq, sql } from 'drizzle-orm';
import { mastery, student, type Db } from '@abha/db';
import { defineTool } from '@abha/agents';
import { z } from 'zod';
import { runReadOnly } from '../lib/read-only.js';

export const GET_SECTION_MASTERY_INPUT = z.object({}).strict();

export interface SectionMasteryRow {
  conceptId: string;
  avgScore: number;
  studentCount: number;
}

/**
 * §6A.3 (A4's tool list): "Section mastery for the date." `mastery` has no
 * date dimension at all (it is a running current score per student per
 * concept, not a daily snapshot - confirmed in
 * `packages/db/src/schema/learning.ts`), so there is nothing to filter by
 * date even if an argument were allowed (T10.2/D5 drops it anyway).
 *
 * Aggregated by `conceptId` (avg score, student count) across the section
 * bound in context, joined through `student.sectionId` - never a raw per-
 * student row. That keeps this tool's output section-level, matching A4's
 * actual job (a class-wide insight, not a per-child record), not just
 * "no student-ID argument."
 */
export function createGetSectionMasteryTool(db: Db) {
  return defineTool({
    name: 'get_section_mastery',
    description: "Returns the current section's average mastery score by concept.",
    input: GET_SECTION_MASTERY_INPUT,
    access: 'read',
    async run(_input, ctx) {
      const result = await runReadOnly<SectionMasteryRow>(
        db,
        ctx,
        (tx) =>
          tx
            .select({
              conceptId: mastery.conceptId,
              avgScore: sql<number>`avg(${mastery.score})`,
              // count(*) is bigint in Postgres, which node-postgres returns as
              // a string to avoid precision loss above Number.MAX_SAFE_INTEGER -
              // cast to int4 so this comes back as a real JS number (safe here:
              // a section's student count never approaches that range).
              studentCount: sql<number>`count(*)::int`,
            })
            .from(mastery)
            .innerJoin(student, eq(mastery.studentId, student.id))
            .where(eq(student.sectionId, ctx.sectionId))
            .groupBy(mastery.conceptId),
        { rowCap: 200 },
      );
      return result;
    },
  });
}
