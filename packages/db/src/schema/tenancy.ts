import { boolean, foreignKey, integer, pgTable, text, timestamp, unique, uuid, varchar } from 'drizzle-orm/pg-core';
import { appUserRoleEnum, consentActionEnum, studentStatusEnum } from './enums';

/** Tenant root - the school itself. One row in the PoC. */
export const school = pgTable('school', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  board: text('board').notNull(),
  city: text('city').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const section = pgTable(
  'section',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    grade: text('grade').notNull(),
    name: text('name').notNull(),
    academicYear: text('academic_year').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('section_id_school_id_unique').on(t.id, t.schoolId),
  }),
);

/** Identity only - never sent to any LLM (CLAUDE.md rule 2). */
export const appUser = pgTable(
  'app_user',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    role: appUserRoleEnum('role').notNull(),
    phoneE164: varchar('phone_e164', { length: 20 }),
    displayName: text('display_name').notNull(),
    locale: text('locale').notNull(),
    // FR-IDC-10 parent PIN login - approved T0.2/D1 addition, not in PRD §7.
    parentPinHash: text('parent_pin_hash'),
    pinFailedAttempts: integer('pin_failed_attempts').default(0).notNull(),
    pinLockedUntil: timestamp('pin_locked_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('app_user_id_school_id_unique').on(t.id, t.schoolId),
  }),
);

export const student = pgTable(
  'student',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    userId: uuid('user_id').notNull(),
    sectionId: uuid('section_id').notNull(),
    pseudoId: uuid('pseudo_id').notNull().defaultRandom(),
    status: studentStatusEnum('status').notNull().default('pending_consent'),
    synthetic: boolean('synthetic').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('student_id_school_id_unique').on(t.id, t.schoolId),
    uniquePseudoId: unique('student_pseudo_id_unique').on(t.pseudoId),
    userFk: foreignKey({
      columns: [t.userId, t.schoolId],
      foreignColumns: [appUser.id, appUser.schoolId],
    }),
    sectionFk: foreignKey({
      columns: [t.sectionId, t.schoolId],
      foreignColumns: [section.id, section.schoolId],
    }),
  }),
);

export const guardianLink = pgTable(
  'guardian_link',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    parentUserId: uuid('parent_user_id').notNull(),
    studentId: uuid('student_id').notNull(),
    relation: text('relation').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('guardian_link_id_school_id_unique').on(t.id, t.schoolId),
    parentFk: foreignKey({
      columns: [t.parentUserId, t.schoolId],
      foreignColumns: [appUser.id, appUser.schoolId],
    }),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
  }),
);

/**
 * Append-only (FR-IDC-03): no UPDATE/DELETE grants, enforced in the RLS
 * migration (T0.2/D5), not here. `updatedAt` is intentionally omitted since
 * rows are never updated.
 */
export const consentRecord = pgTable(
  'consent_record',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    studentId: uuid('student_id').notNull(),
    parentUserId: uuid('parent_user_id').notNull(),
    consentVersion: text('consent_version').notNull(),
    action: consentActionEnum('action').notNull(),
    otpVerifiedAt: timestamp('otp_verified_at', { withTimezone: true }).notNull(),
    deviceHash: text('device_hash').notNull(),
    ipHash: text('ip_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('consent_record_id_school_id_unique').on(t.id, t.schoolId),
    studentFk: foreignKey({
      columns: [t.studentId, t.schoolId],
      foreignColumns: [student.id, student.schoolId],
    }),
    parentFk: foreignKey({
      columns: [t.parentUserId, t.schoolId],
      foreignColumns: [appUser.id, appUser.schoolId],
    }),
  }),
);
