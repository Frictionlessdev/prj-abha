import { doublePrecision, foreignKey, integer, jsonb, pgTable, real, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { lesson } from './calendar';
import { school } from './tenancy';

export const audioObject = pgTable(
  'audio_object',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    lessonId: uuid('lesson_id').notNull(),
    s3Key: text('s3_key').notNull(),
    secondsRaw: real('seconds_raw').notNull(),
    secondsTrimmed: real('seconds_trimmed'),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true }).notNull(),
    purgedAt: timestamp('purged_at', { withTimezone: true }),
    purgeReceiptHash: text('purge_receipt_hash'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('audio_object_id_school_id_unique').on(t.id, t.schoolId),
    lessonFk: foreignKey({
      columns: [t.lessonId, t.schoolId],
      foreignColumns: [lesson.id, lesson.schoolId],
    }),
  }),
);

export const transcriptSegment = pgTable(
  'transcript_segment',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    lessonId: uuid('lesson_id').notNull(),
    idx: integer('idx').notNull(),
    tStart: doublePrecision('t_start').notNull(),
    tEnd: doublePrecision('t_end').notNull(),
    text: text('text').notNull(),
    lang: text('lang').notNull(),
    confidence: real('confidence'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('transcript_segment_id_school_id_unique').on(t.id, t.schoolId),
    lessonFk: foreignKey({
      columns: [t.lessonId, t.schoolId],
      foreignColumns: [lesson.id, lesson.schoolId],
    }),
    uniqueLessonIdx: unique('transcript_segment_lesson_idx_unique').on(t.lessonId, t.idx),
  }),
);

export const lessonExtraction = pgTable(
  'lesson_extraction',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    lessonId: uuid('lesson_id').notNull(),
    version: integer('version').notNull(),
    payload: jsonb('payload').notNull(),
    source: text('source').notNull(),
    modelId: text('model_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('lesson_extraction_id_school_id_unique').on(t.id, t.schoolId),
    lessonFk: foreignKey({
      columns: [t.lessonId, t.schoolId],
      foreignColumns: [lesson.id, lesson.schoolId],
    }),
    uniqueLessonVersion: unique('lesson_extraction_lesson_version_unique').on(t.lessonId, t.version),
  }),
);
