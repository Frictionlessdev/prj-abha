import { date, foreignKey, pgTable, smallint, time, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { chapter, subject } from './content';
import { lessonSourceEnum, lessonStatusEnum } from './enums';
import { appUser, school, section } from './tenancy';

export const pacingEntry = pgTable(
  'pacing_entry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    sectionId: uuid('section_id').notNull(),
    date: date('date').notNull(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    chapterId: uuid('chapter_id')
      .notNull()
      .references(() => chapter.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('pacing_entry_id_school_id_unique').on(t.id, t.schoolId),
    sectionFk: foreignKey({
      columns: [t.sectionId, t.schoolId],
      foreignColumns: [section.id, section.schoolId],
    }),
  }),
);

export const timetableSlot = pgTable(
  'timetable_slot',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    sectionId: uuid('section_id').notNull(),
    weekday: smallint('weekday').notNull(),
    period: smallint('period').notNull(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    teacherUserId: uuid('teacher_user_id').notNull(),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('timetable_slot_id_school_id_unique').on(t.id, t.schoolId),
    sectionFk: foreignKey({
      columns: [t.sectionId, t.schoolId],
      foreignColumns: [section.id, section.schoolId],
    }),
    teacherFk: foreignKey({
      columns: [t.teacherUserId, t.schoolId],
      foreignColumns: [appUser.id, appUser.schoolId],
    }),
  }),
);

export const lesson = pgTable(
  'lesson',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    sectionId: uuid('section_id').notNull(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    teacherUserId: uuid('teacher_user_id').notNull(),
    date: date('date').notNull(),
    period: smallint('period').notNull(),
    status: lessonStatusEnum('status').notNull().default('recording'),
    // Approved T0.2/D1 addition (FR-CAP-11) - not in PRD §7.
    source: lessonSourceEnum('source').notNull().default('pacing_default'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('lesson_id_school_id_unique').on(t.id, t.schoolId),
    sectionFk: foreignKey({
      columns: [t.sectionId, t.schoolId],
      foreignColumns: [section.id, section.schoolId],
    }),
    teacherFk: foreignKey({
      columns: [t.teacherUserId, t.schoolId],
      foreignColumns: [appUser.id, appUser.schoolId],
    }),
  }),
);
