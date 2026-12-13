/**
 * T0.2 - Postgres enums for the Abha PoC data model (PRD §7).
 *
 * Values marked "INVENTED" are not in the PRD; they are judgement calls made
 * during T0.2 and are pending founder review. Everything else is taken
 * verbatim from PRD §7 / §8 or an approved T0.2 decision.
 */
import { pgEnum } from 'drizzle-orm/pg-core';

// app_user.role - PRD §7, FR-IDC-01
export const appUserRoleEnum = pgEnum('app_user_role', [
  'student',
  'parent',
  'teacher',
  'school_admin',
  'operator',
]);

// student.status - PRD §7
export const studentStatusEnum = pgEnum('student_status', [
  'pending_consent',
  'active',
  'withdrawn',
]);

// consent_record.action - PRD §7, FR-IDC-03
export const consentActionEnum = pgEnum('consent_action', ['grant', 'withdraw']);

// lesson.status - PRD §7, plus 'purged' (approved decision T0.2/D1)
export const lessonStatusEnum = pgEnum('lesson_status', [
  'recording',
  'uploaded',
  'transcribed',
  'extracted',
  'reviewed',
  'failed',
  'purged',
]);

// lesson.source - FR-CAP-11 requires 'teacher_confirmed'.
// INVENTED: 'recorded' (lesson built from a classroom recording/transcript),
//           'pacing_default' (system-created from the pacing plan, no teacher action yet).
export const lessonSourceEnum = pgEnum('lesson_source', [
  'recorded',
  'pacing_default',
  'teacher_confirmed',
]);

// revision_plan.status - FR-CAP-11 AC3 requires 'unconfirmed'.
// INVENTED: 'generating', 'ready', 'failed'.
export const revisionPlanStatusEnum = pgEnum('revision_plan_status', [
  'generating',
  'unconfirmed',
  'ready',
  'failed',
]);

// tutor_turn.role - INVENTED: standard Messages API naming.
export const tutorTurnRoleEnum = pgEnum('tutor_turn_role', ['user', 'assistant']);

// tutor_session.mode - PRD §7
export const tutorSessionModeEnum = pgEnum('tutor_session_mode', ['chat', 'plan', 'quiz']);

// agent_run.status - PRD §7 (v1.1)
export const agentRunStatusEnum = pgEnum('agent_run_status', [
  'ok',
  'fallback',
  'stopped_budget',
  'error',
]);

// agent_step.kind - PRD §7 (v1.1)
export const agentStepKindEnum = pgEnum('agent_step_kind', ['model', 'tool']);

// flag.type - PRD §7
export const flagTypeEnum = pgEnum('flag_type', [
  'leakage_attempt',
  'safety',
  'extraction_low_conf',
]);

// flag.status - INVENTED: 'open', 'resolved', 'dismissed'.
export const flagStatusEnum = pgEnum('flag_status', ['open', 'resolved', 'dismissed']);

// grade_result.method - PRD §7 / §8.7 GradeResult
export const gradeMethodEnum = pgEnum('grade_method', ['deterministic', 'llm', 'vision']);

// question_item.type - from FR-CUR-05 ("MCQ, numeric, short answer,
// step-by-step problem"); the snake_case spelling is INVENTED.
export const questionTypeEnum = pgEnum('question_type', [
  'mcq',
  'numeric',
  'short_answer',
  'step_by_step',
]);

// question_item.difficulty - INVENTED labels. FR-CUR-05 says "difficulty 1-3";
// mapping 1 = easy, 2 = medium, 3 = hard (declaration order = sort order).
export const questionDifficultyEnum = pgEnum('question_difficulty', ['easy', 'medium', 'hard']);

// question_item.bloom - INVENTED subset of revised Bloom's taxonomy
// ('create' omitted as rare in grade-8 bank items). Declaration order = sort order.
export const bloomLevelEnum = pgEnum('bloom_level', [
  'remember',
  'understand',
  'apply',
  'analyze',
  'evaluate',
]);

// question_item.status - INVENTED review lifecycle. Only 'approved' reaches
// students (FR-CUR-05 AC3).
export const questionStatusEnum = pgEnum('question_status', ['draft', 'approved', 'rejected']);

// content_chunk.source / question_item.source - INVENTED.
export const contentSourceEnum = pgEnum('content_source', [
  'ncert',
  'generated',
  'teacher_authored',
]);
