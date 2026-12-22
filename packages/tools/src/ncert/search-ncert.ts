import { sql } from 'drizzle-orm';
import { contentChunk, type Db } from '@abha/db';
import { defineTool } from '@abha/agents';
import { z } from 'zod';
import { runReadOnly, sanitizeTextField } from '../lib/read-only.js';

export const SEARCH_NCERT_INPUT = z.object({
  query: z.string().min(1).max(200),
  conceptIds: z.array(z.string()).max(20).optional(),
}).strict();

export interface NcertSearchResult {
  chapterId: string;
  sectionTitle: string | null;
  text: string;
  pageFrom: number;
  pageTo: number;
}

/**
 * Builds the parameterised full-text-search WHERE condition and ORDER BY
 * rank expression. A pure function, separate from the DB call, specifically
 * so a unit test can inspect the query without a database - `query` and
 * `conceptIds` always travel as bound parameters (drizzle's `sql` tag),
 * never string-concatenated into the query text, so SQL-ish or injection-
 * shaped input can never change the query's structure.
 */
export function buildNcertQuery(query: string, conceptIds?: string[]) {
  const tsQuery = sql`websearch_to_tsquery('simple', ${query})`;
  const where = conceptIds && conceptIds.length > 0
    ? sql`${contentChunk.tsv} @@ ${tsQuery} and ${contentChunk.conceptIds} && ${conceptIds}`
    : sql`${contentChunk.tsv} @@ ${tsQuery}`;
  const rank = sql`ts_rank(${contentChunk.tsv}, ${tsQuery})`;
  return { where, rank };
}

/**
 * §6A.3: "approved chunks only" (A1/A2's tool lists) - but unlike `concept`,
 * `content_chunk` has no status/approval column at all (confirmed in
 * `packages/db/src/schema/content.ts` - T10.2/D6, founder-approved
 * correction to the PRD's wording). T1.1's NCERT ingestion was never put
 * behind a review gate the way AI-generated concepts are, so every
 * ingested chunk is treated as approved by construction - this reads all
 * real `content_chunk` rows (189, from T1.1's Science ingestion), no
 * filter needed.
 */
export function createSearchNcertTool(db: Db) {
  return defineTool({
    name: 'search_ncert',
    description: 'Full-text search over approved NCERT chunks, top 3 results.',
    input: SEARCH_NCERT_INPUT,
    access: 'read',
    async run(input, ctx) {
      const { where, rank } = buildNcertQuery(input.query, input.conceptIds);
      const result = await runReadOnly<NcertSearchResult>(
        db,
        ctx,
        (tx) =>
          tx
            .select({ chapterId: contentChunk.chapterId, sectionTitle: contentChunk.sectionTitle, text: contentChunk.text, pageFrom: contentChunk.pageFrom, pageTo: contentChunk.pageTo })
            .from(contentChunk)
            .where(where)
            .orderBy(sql`${rank} desc`),
        { rowCap: 3, sanitizeFields: (row) => sanitizeTextField(row, 'text') },
      );
      return result;
    },
  });
}
