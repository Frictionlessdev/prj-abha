import { and, eq } from 'drizzle-orm';
import { chapter, pacingEntry, subject, type Db } from '@abha/db';
import { defineTool } from '@abha/agents';
import { z } from 'zod';
import { runReadOnly } from '../lib/read-only.js';

/** T10.2/D5: no `date` argument - the PRD names `get_pacing(date)`, but rule 12 takes date from the run context like tenant/section/pseudo_id. */
export const GET_PACING_INPUT = z.object({}).strict();

export interface PacingRow {
  subjectCode: string;
  chapterId: string;
  chapterNumber: number;
  chapterTitleEn: string;
}

/** §6A.3 (A2's tool list): "Expected chapter for the date" - the section's own date comes from context, never an argument. */
export function createGetPacingTool(db: Db) {
  return defineTool({
    name: 'get_pacing',
    description: "Returns the section's expected chapter(s) for the current run's date.",
    input: GET_PACING_INPUT,
    access: 'read',
    async run(_input, ctx) {
      const result = await runReadOnly<PacingRow>(
        db,
        ctx,
        (tx) =>
          tx
            .select({ subjectCode: subject.code, chapterId: chapter.id, chapterNumber: chapter.number, chapterTitleEn: chapter.titleEn })
            .from(pacingEntry)
            .innerJoin(chapter, eq(pacingEntry.chapterId, chapter.id))
            .innerJoin(subject, eq(pacingEntry.subjectId, subject.id))
            .where(and(eq(pacingEntry.sectionId, ctx.sectionId), eq(pacingEntry.date, ctx.date))),
        { rowCap: 10 },
      );
      return result;
    },
  });
}
