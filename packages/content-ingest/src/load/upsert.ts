import { and, eq, gte, sql } from 'drizzle-orm';
import { chapter, contentChunk, subject, type Db } from '@abha/db';
import { chapterId as deriveChapterId, chunkId as deriveChunkId, subjectId as deriveSubjectId } from '../ids.js';
import type { Chunk } from '../chunk/chunker.js';

export interface SubjectUpsertInput {
  code: string;
  nameEn: string;
  nameHi: string;
}

export interface ChapterUpsertInput {
  subjectCode: string;
  number: number;
  titleEn: string;
  /** NULL when Hindi title extraction fails and no manifest title_hi_override is set - backfilled by a human later rather than blocking the whole chapter's ingest. */
  titleHi: string | null;
  ncertRef: string;
}

export interface ChapterUpsertResult {
  chapterInserted: boolean;
  chunksInserted: number;
  chunksUpdated: number;
  chunksUnchanged: number;
  chunksDeleted: number;
}

/** Upserts the subject row itself on its deterministic id - never overwrites `code` since it's the derivation input. */
export async function upsertSubject(db: Db, input: SubjectUpsertInput): Promise<string> {
  const id = deriveSubjectId(input.code);
  await db
    .insert(subject)
    .values({ id, code: input.code, nameEn: input.nameEn, nameHi: input.nameHi })
    .onConflictDoUpdate({
      target: subject.id,
      set: { nameEn: input.nameEn, nameHi: input.nameHi, updatedAt: sql`now()` },
    });
  return id;
}

/**
 * Upserts one chapter and its full chunk list in a single transaction.
 * Idempotent: re-running with identical input produces the same ids and 0
 * inserted/updated chunks. `concept_ids` is never written here - T1.3 owns
 * populating it, so a re-ingest must never clobber it back to `[]`.
 */
export async function upsertChapterWithChunks(
  db: Db,
  input: ChapterUpsertInput,
  chunks: Chunk[],
): Promise<ChapterUpsertResult> {
  const chId = deriveChapterId(input.subjectCode, input.number);
  const subId = deriveSubjectId(input.subjectCode);

  return db.transaction(async (tx) => {
    const existingChapterRows = await tx.select({ id: chapter.id }).from(chapter).where(eq(chapter.id, chId)).limit(1);
    const chapterInserted = existingChapterRows.length === 0;

    await tx
      .insert(chapter)
      .values({
        id: chId,
        subjectId: subId,
        number: input.number,
        titleEn: input.titleEn,
        titleHi: input.titleHi,
        ncertRef: input.ncertRef,
      })
      .onConflictDoUpdate({
        target: chapter.id,
        set: { titleEn: input.titleEn, titleHi: input.titleHi, ncertRef: input.ncertRef, updatedAt: sql`now()` },
      });

    let chunksInserted = 0;
    let chunksUpdated = 0;
    let chunksUnchanged = 0;

    for (const chunk of chunks) {
      const cId = deriveChunkId(input.subjectCode, input.number, chunk.ordinal);
      const existingRows = await tx
        .select({ id: contentChunk.id })
        .from(contentChunk)
        .where(eq(contentChunk.id, cId))
        .limit(1);
      const wasExisting = existingRows.length > 0;

      const applied = await tx
        .insert(contentChunk)
        .values({
          id: cId,
          chapterId: chId,
          ordinal: chunk.ordinal,
          sectionTitle: chunk.sectionTitle,
          pageFrom: chunk.pageFrom,
          pageTo: chunk.pageTo,
          text: chunk.text,
          conceptIds: [],
        })
        .onConflictDoUpdate({
          target: contentChunk.id,
          set: {
            sectionTitle: chunk.sectionTitle,
            pageFrom: chunk.pageFrom,
            pageTo: chunk.pageTo,
            text: chunk.text,
            updatedAt: sql`now()`,
          },
          setWhere: sql`${contentChunk.text} is distinct from excluded.text`,
        })
        .returning({ id: contentChunk.id });

      if (!wasExisting) chunksInserted++;
      else if (applied.length > 0) chunksUpdated++;
      else chunksUnchanged++;
    }

    // A re-run that produces fewer chunks than before leaves higher
    // ordinals stale - delete them rather than leaving orphaned rows a
    // later chunk count would silently resurrect as "unchanged".
    const deletedRows = await tx
      .delete(contentChunk)
      .where(and(eq(contentChunk.chapterId, chId), gte(contentChunk.ordinal, chunks.length)))
      .returning({ id: contentChunk.id });

    return {
      chapterInserted,
      chunksInserted,
      chunksUpdated,
      chunksUnchanged,
      chunksDeleted: deletedRows.length,
    };
  });
}
