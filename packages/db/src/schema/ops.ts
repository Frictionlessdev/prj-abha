import {
  boolean,
  foreignKey,
  integer,
  jsonb,
  numeric,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { agentRunStatusEnum, agentStepKindEnum, flagStatusEnum, flagTypeEnum } from './enums';
import { school, section } from './tenancy';

/** Cost ledger. `pseudoId` is an opaque identifier only, never a FK to student. */
export const providerCall = pgTable(
  'provider_call',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    provider: text('provider').notNull(),
    model: text('model').notNull(),
    purpose: text('purpose').notNull(),
    pseudoId: text('pseudo_id'),
    requestHash: text('request_hash').notNull(),
    tokensIn: integer('tokens_in'),
    tokensCached: integer('tokens_cached'),
    tokensOut: integer('tokens_out'),
    audioS: real('audio_s'),
    latencyMs: integer('latency_ms'),
    costUsd: numeric('cost_usd', { precision: 10, scale: 6 }),
    costInr: numeric('cost_inr', { precision: 10, scale: 4 }),
    ok: boolean('ok').notNull(),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('provider_call_id_school_id_unique').on(t.id, t.schoolId),
  }),
);

/**
 * `refIds` is jsonb (not a FK) since a flag can point at different kinds of
 * entity depending on `type` (e.g. a tutor_turn for a leakage attempt, a
 * lesson for a safety flag) - a schema-only modeling choice, not spelled out
 * in PRD §7; flagged here for founder review like the enum value choices.
 */
export const flag = pgTable(
  'flag',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    type: flagTypeEnum('type').notNull(),
    refIds: jsonb('ref_ids').notNull(),
    status: flagStatusEnum('status').notNull().default('open'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('flag_id_school_id_unique').on(t.id, t.schoolId),
  }),
);

/** v1.1 - one row per agent run. `pseudoId` is opaque only, never a FK. */
export const agentRun = pgTable(
  'agent_run',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    agentId: text('agent_id').notNull(),
    agentVersion: text('agent_version').notNull(),
    trigger: text('trigger').notNull(),
    pseudoId: text('pseudo_id'),
    sectionId: uuid('section_id'),
    status: agentRunStatusEnum('status').notNull(),
    steps: integer('steps').notNull().default(0),
    costInr: numeric('cost_inr', { precision: 10, scale: 4 }),
    latencyMs: integer('latency_ms'),
    fallbackReason: text('fallback_reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('agent_run_id_school_id_unique').on(t.id, t.schoolId),
    sectionFk: foreignKey({
      columns: [t.sectionId, t.schoolId],
      foreignColumns: [section.id, section.schoolId],
    }),
  }),
);

/** v1.1 - agent run trajectory; links to provider_call via args/cost, not a FK (different grain). */
export const agentStep = pgTable(
  'agent_step',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    schoolId: uuid('school_id').notNull(),
    agentRunId: uuid('agent_run_id').notNull(),
    idx: integer('idx').notNull(),
    kind: agentStepKindEnum('kind').notNull(),
    modelIdOrToolName: text('model_id_or_tool_name').notNull(),
    argsHash: text('args_hash'),
    resultBytes: integer('result_bytes'),
    tokens: jsonb('tokens'),
    costInr: numeric('cost_inr', { precision: 10, scale: 4 }),
    latencyMs: integer('latency_ms'),
    isError: boolean('is_error').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    schoolFk: foreignKey({ columns: [t.schoolId], foreignColumns: [school.id] }),
    uniqueIdSchool: unique('agent_step_id_school_id_unique').on(t.id, t.schoolId),
    agentRunFk: foreignKey({
      columns: [t.agentRunId, t.schoolId],
      foreignColumns: [agentRun.id, agentRun.schoolId],
    }),
    uniqueRunIdx: unique('agent_step_run_idx_unique').on(t.agentRunId, t.idx),
  }),
);

/** Global - evals run against no real student data, not scoped to a school. */
export const evalRun = pgTable('eval_run', {
  id: uuid('id').primaryKey().defaultRandom(),
  suite: text('suite').notNull(),
  commitSha: text('commit_sha').notNull(),
  metrics: jsonb('metrics').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
