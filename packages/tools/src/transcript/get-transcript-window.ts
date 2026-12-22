import { and, asc, between, eq } from 'drizzle-orm';
import { lesson, transcriptSegment, type Db } from '@abha/db';
import { defineTool, type AgentRunContext } from '@abha/agents';
import { z } from 'zod';
import { runReadOnly, sanitizeTextField } from '../lib/read-only.js';

/** §6A.5 item 3: a bounded window, so one call can never pull a whole 40-min lesson's transcript at once. */
const MAX_WINDOW_SPAN = 50;

export const GET_TRANSCRIPT_WINDOW_INPUT = z.object({
  fromIdx: z.number().int().min(0),
  toIdx: z.number().int().min(0),
}).strict().refine((v) => v.toIdx >= v.fromIdx, { message: 'toIdx must be >= fromIdx' })
  .refine((v) => v.toIdx - v.fromIdx + 1 <= MAX_WINDOW_SPAN, { message: `window span must be <= ${MAX_WINDOW_SPAN}` });

export interface TranscriptWindowRow {
  idx: number;
  tStart: number;
  tEnd: number;
  text: string;
}

/**
 * T10.2: the PRD names this `get_transcript_window(fromIdx, toIdx)` but
 * doesn't say which lesson - `AgentRunContext` carries `sectionId`/`date`,
 * not a `lessonId` (a section can have more than one lesson on the same
 * date - different subjects/periods). Known, documented simplification:
 * resolves to the section's single earliest-period lesson on that date.
 * Multiple distinct lessons per day aren't disambiguated by this tool as
 * built - revisit (likely by adding `lessonId` to `AgentRunContext`) once
 * T3.2 (A2) actually needs to run against a specific lesson.
 */
async function resolveLessonId(tx: Db, ctx: AgentRunContext): Promise<string | undefined> {
  const rows = await tx
    .select({ id: lesson.id })
    .from(lesson)
    .where(and(eq(lesson.sectionId, ctx.sectionId), eq(lesson.date, ctx.date)))
    .orderBy(asc(lesson.period))
    .limit(1);
  return rows[0]?.id;
}

export function createGetTranscriptWindowTool(db: Db) {
  return defineTool({
    name: 'get_transcript_window',
    description: 'Reads part of the current lesson transcript by segment index range, so a long lesson is never one giant prompt.',
    input: GET_TRANSCRIPT_WINDOW_INPUT,
    access: 'read',
    async run(input, ctx) {
      const result = await runReadOnly<TranscriptWindowRow>(
        db,
        ctx,
        async (tx) => {
          const lessonId = await resolveLessonId(tx, ctx);
          if (!lessonId) return [];
          return tx
            .select({ idx: transcriptSegment.idx, tStart: transcriptSegment.tStart, tEnd: transcriptSegment.tEnd, text: transcriptSegment.text })
            .from(transcriptSegment)
            .where(and(eq(transcriptSegment.lessonId, lessonId), between(transcriptSegment.idx, input.fromIdx, input.toIdx)))
            .orderBy(asc(transcriptSegment.idx));
        },
        { rowCap: MAX_WINDOW_SPAN, sanitizeFields: (row) => sanitizeTextField(row, 'text') },
      );
      return result;
    },
  });
}
