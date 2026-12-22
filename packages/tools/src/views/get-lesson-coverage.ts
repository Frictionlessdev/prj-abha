import { and, eq } from 'drizzle-orm';
import { lesson, subject, type Db } from '@abha/db';
import { defineTool } from '@abha/agents';
import { z } from 'zod';
import { runReadOnly } from '../lib/read-only.js';

export const GET_LESSON_COVERAGE_INPUT = z.object({}).strict();

export interface LessonCoverageRow {
  subjectCode: string;
  period: number;
  status: string;
}

/**
 * §6A.3 (A4's tool list): "What the lessons covered" - for the section/date
 * bound in context, never an argument.
 *
 * `lesson` has no `chapterId` of its own (the planned chapter is
 * `get_pacing`'s job; the actually-covered concepts are T3.2's A2 output,
 * `lesson_extraction.payload` - an opaque jsonb blob whose shape this tool
 * deliberately does not reach into, since `lesson_extraction` has 0 real
 * rows today (T3.2 not built) and its payload shape is T3.2's own concern,
 * not this task's). `lesson.status` already distinguishes "not yet
 * extracted" (`recording`/`uploaded`/`transcribed`) from "covered"
 * (`extracted`/`reviewed`) without needing that join at all.
 */
export function createGetLessonCoverageTool(db: Db) {
  return defineTool({
    name: 'get_lesson_coverage',
    description: 'Returns each lesson (subject, period, status) for the current section and date.',
    input: GET_LESSON_COVERAGE_INPUT,
    access: 'read',
    async run(_input, ctx) {
      const result = await runReadOnly<LessonCoverageRow>(
        db,
        ctx,
        (tx) =>
          tx
            .select({ subjectCode: subject.code, period: lesson.period, status: lesson.status })
            .from(lesson)
            .innerJoin(subject, eq(lesson.subjectId, subject.id))
            .where(and(eq(lesson.sectionId, ctx.sectionId), eq(lesson.date, ctx.date))),
        { rowCap: 10 },
      );
      return result;
    },
  });
}
