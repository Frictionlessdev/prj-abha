import { date, foreignKey, jsonb, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { school, section, student } from './tenancy';

export const parentDigest = pgTable(
  'parent_digest',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    studentId: uuid('student_id').notNull(),
    date: date('date').notNull(),
    locale: text('locale').notNull(),
    text: text('text').notNull(),
    deliveredVia: text('delivered_via'),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('parent_digest_id_school_id_unique').on(t.id, t.schoolId),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
    uniqueStudentDate: unique('parent_digest_student_date_unique').on(t.studentId, t.date),
  }),
);

export const sectionHeatmap = pgTable(
  'section_heatmap',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    sectionId: uuid('section_id').notNull(),
    date: date('date').notNull(),
    payload: jsonb('payload').notNull(),
    summaryText: text('summary_text').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('section_heatmap_id_school_id_unique').on(t.id, t.schoolId),
    sectionFk: foreignKey({
      columns: [t.sectionId, t.schoolId],
      foreignColumns: [section.id, section.schoolId],
    }),
    uniqueSectionDate: unique('section_heatmap_section_date_unique').on(t.sectionId, t.date),
  }),
);

/** v1.1 - A4 output, input to parent digest. */
export const digestFacts = pgTable(
  'digest_facts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    studentId: uuid('student_id').notNull(),
    date: date('date').notNull(),
    payload: jsonb('payload').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('digest_facts_id_school_id_unique').on(t.id, t.schoolId),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
    uniqueStudentDate: unique('digest_facts_student_date_unique').on(t.studentId, t.date),
  }),
);
