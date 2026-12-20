import { sql } from 'drizzle-orm';
import {
  check,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { bloomLevelEnum, contentSourceEnum, questionDifficultyEnum, questionStatusEnum, questionTypeEnum } from './enums';

/**
 * Postgres `tsvector` - drizzle-orm has no built-in column builder for it.
 * Declaring the generated `tsv` column as plain `text` (first attempt) made
 * Postgres store it as text, so a GIN index on it failed with "data type
 * text has no default operator class for access method gin" - confirmed by
 * actually running the generated migration against real Postgres. `tsvector`
 * has native GIN support with no operator class needed.
 */
const tsvector = customType<{ data: string }>({
  dataType() {
    return 'tsvector';
  },
});

/** Global content - no school_id, no per-row RLS (shared across schools). */

export const subject = pgTable('subject', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameHi: text('name_hi').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const chapter = pgTable(
  'chapter',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    number: integer('number').notNull(),
    titleEn: text('title_en').notNull(),
    // T1.1: made nullable (was NOT NULL since T0.2) - the real NCERT Hindi
    // "Jigyasa" PDFs extract as malformed Devanagari via pdfjs-dist on
    // every one of the 13 Science chapters (confirmed real, not a bug: a
    // legacy font encoding, not a true Unicode Devanagari text layer), so
    // requiring a well-formed title_hi up front blocked English-only
    // ingestion entirely. Hindi titles now backfill later via a human-
    // entered `title_hi_override` in content/ncert/manifest.json.
    titleHi: text('title_hi'),
    ncertRef: text('ncert_ref').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    // T1.1: the natural key an idempotent re-ingest upserts on.
    uniqueSubjectNumber: unique('chapter_subject_id_number_unique').on(t.subjectId, t.number),
  }),
);

/**
 * `id` is the concept id itself (e.g. `CBSE8.MATH.CH03.C02`), per ADR-05 -
 * the spine every other table references. Format enforced by a CHECK that
 * must stay consistent with `CONCEPT_ID_REGEX` in `../tables.ts`.
 */
export const concept = pgTable(
  'concept',
  {
    id: text('id').primaryKey(),
    chapterId: uuid('chapter_id')
      .notNull()
      .references(() => chapter.id),
    nameEn: text('name_en').notNull(),
    nameHi: text('name_hi').notNull(),
    definition: text('definition').notNull(),
    status: text('status').notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    idFormat: check(
      'concept_id_format',
      sql`${t.id} ~ '^CBSE8\\.(MATH|SCI)\\.CH\\d{2}\\.C\\d{2}$'`,
    ),
  }),
);

export const conceptEdge = pgTable(
  'concept_edge',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fromConcept: text('from_concept')
      .notNull()
      .references(() => concept.id),
    toConcept: text('to_concept')
      .notNull()
      .references(() => concept.id),
    type: text('type').notNull().default('prereq'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    uniqueEdge: unique('concept_edge_from_to_type_unique').on(t.fromConcept, t.toConcept, t.type),
  }),
);

export const learningOutcome = pgTable('learning_outcome', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').notNull().unique(),
  text: text('text').notNull(),
  conceptIds: text('concept_ids').array().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * NCERT text chunks. `tsv` is a stored generated `tsvector` column for full-
 * text search, verified by actually generating and applying the migration
 * against real Postgres (T0.2).
 */
export const contentChunk = pgTable(
  'content_chunk',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    chapterId: uuid('chapter_id')
      .notNull()
      .references(() => chapter.id),
    // T1.1: 0-based position within the chapter - the other half of the
    // natural key an idempotent re-ingest upserts on (with chapterId).
    ordinal: integer('ordinal').notNull(),
    // T1.1: the detected section heading this chunk falls under, or NULL for
    // content before a chapter's first heading. Also duplicated as the first
    // line of `text` itself (founder decision) so a consumer reading `text`
    // alone stays self-describing.
    sectionTitle: text('section_title'),
    pageFrom: integer('page_from').notNull(),
    pageTo: integer('page_to').notNull(),
    text: text('text').notNull(),
    tsv: tsvector('tsv').generatedAlwaysAs(sql`to_tsvector('simple', "text")`),
    conceptIds: text('concept_ids').array().notNull(),
    source: contentSourceEnum('source').notNull().default('ncert'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    tsvGinIdx: index('content_chunk_tsv_gin_idx').using('gin', t.tsv),
    uniqueChapterOrdinal: unique('content_chunk_chapter_id_ordinal_unique').on(t.chapterId, t.ordinal),
  }),
);

export const questionItem = pgTable(
  'question_item',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conceptIds: text('concept_ids').array().notNull(),
    type: questionTypeEnum('type').notNull(),
    stem: text('stem').notNull(),
    options: jsonb('options'),
    answer: jsonb('answer').notNull(),
    solution: text('solution').notNull(),
    hints: text('hints').array().notNull(),
    difficulty: questionDifficultyEnum('difficulty').notNull(),
    bloom: bloomLevelEnum('bloom').notNull(),
    status: questionStatusEnum('status').notNull().default('draft'),
    source: contentSourceEnum('source').notNull().default('generated'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    hintsLength: check('question_item_hints_length', sql`array_length(${t.hints}, 1) = 3`),
  }),
);
