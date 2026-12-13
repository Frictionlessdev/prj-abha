import {
  boolean,
  date,
  foreignKey,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { concept, questionItem, subject } from './content';
import { gradeMethodEnum, revisionPlanStatusEnum, tutorSessionModeEnum, tutorTurnRoleEnum } from './enums';
import { school, section, student } from './tenancy';

export const photoObject = pgTable(
  'photo_object',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    studentId: uuid('student_id').notNull(),
    s3Key: text('s3_key').notNull(),
    exifStripped: boolean('exif_stripped').notNull().default(false),
    deleteAfter: timestamp('delete_after', { withTimezone: true }).notNull(),
    // Approved T0.2/D1 addition (FR-IDC-09) - not in PRD §7.
    gradedAt: timestamp('graded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('photo_object_id_school_id_unique').on(t.id, t.schoolId),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
  }),
);

export const revisionPlan = pgTable(
  'revision_plan',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    sectionId: uuid('section_id').notNull(),
    date: date('date').notNull(),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => subject.id),
    payload: jsonb('payload').notNull(),
    status: revisionPlanStatusEnum('status').notNull().default('generating'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('revision_plan_id_school_id_unique').on(t.id, t.schoolId),
    sectionFk: foreignKey({
      columns: [t.sectionId, t.schoolId],
      foreignColumns: [section.id, section.schoolId],
    }),
  }),
);

export const studentPlan = pgTable(
  'student_plan',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    studentId: uuid('student_id').notNull(),
    revisionPlanId: uuid('revision_plan_id').notNull(),
    payload: jsonb('payload').notNull(),
    openedAt: timestamp('opened_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('student_plan_id_school_id_unique').on(t.id, t.schoolId),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
    revisionPlanFk: foreignKey({
      columns: [t.revisionPlanId, t.schoolId],
      foreignColumns: [revisionPlan.id, revisionPlan.schoolId],
    }),
  }),
);

export const tutorSession = pgTable(
  'tutor_session',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    studentId: uuid('student_id').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    contextPacketHash: text('context_packet_hash').notNull(),
    mode: tutorSessionModeEnum('mode').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('tutor_session_id_school_id_unique').on(t.id, t.schoolId),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
  }),
);

export const tutorTurn = pgTable(
  'tutor_turn',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    sessionId: uuid('session_id').notNull(),
    role: tutorTurnRoleEnum('role').notNull(),
    content: text('content').notNull(),
    imageObjectId: uuid('image_object_id'),
    modelId: text('model_id'),
    routerReason: text('router_reason'),
    guardrail: jsonb('guardrail'),
    tokens: jsonb('tokens'),
    latencyMs: integer('latency_ms'),
    flagged: boolean('flagged').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('tutor_turn_id_school_id_unique').on(t.id, t.schoolId),
    sessionFk: foreignKey({
      columns: [t.sessionId, t.schoolId],
      foreignColumns: [tutorSession.id, tutorSession.schoolId],
    }),
    imageFk: foreignKey({
      columns: [t.imageObjectId, t.schoolId],
      foreignColumns: [photoObject.id, photoObject.schoolId],
    }),
  }),
);

export const attempt = pgTable(
  'attempt',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    studentId: uuid('student_id').notNull(),
    questionItemId: uuid('question_item_id')
      .notNull()
      .references(() => questionItem.id),
    conceptIds: text('concept_ids').array().notNull(),
    correct: boolean('correct').notNull(),
    hintsUsed: integer('hints_used').notNull().default(0),
    msTaken: integer('ms_taken').notNull(),
    source: text('source').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('attempt_id_school_id_unique').on(t.id, t.schoolId),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
  }),
);

export const mastery = pgTable(
  'mastery',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    studentId: uuid('student_id').notNull(),
    conceptId: text('concept_id')
      .notNull()
      .references(() => concept.id),
    score: real('score').notNull(),
    nAttempts: integer('n_attempts').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('mastery_id_school_id_unique').on(t.id, t.schoolId),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
    uniqueStudentConcept: unique('mastery_student_concept_unique').on(t.studentId, t.conceptId),
  }),
);

/** v1.1 - A3 output. */
export const gradeResult = pgTable(
  'grade_result',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    attemptId: uuid('attempt_id').notNull(),
    method: gradeMethodEnum('method').notNull(),
    correct: boolean('correct').notNull(),
    partial: real('partial'),
    firstWrongStep: text('first_wrong_step'),
    misconceptionTag: text('misconception_tag'),
    confidence: real('confidence'),
    overriddenBy: uuid('overridden_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('grade_result_id_school_id_unique').on(t.id, t.schoolId),
    attemptFk: foreignKey({
      columns: [t.attemptId, t.schoolId],
      foreignColumns: [attempt.id, attempt.schoolId],
    }),
  }),
);
