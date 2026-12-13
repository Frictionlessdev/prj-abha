/**
 * T0.2 - single source of truth for table classification, read by both the
 * schema unit test and (informally) the hand-written RLS migration, so they
 * can never silently drift apart.
 */

export const TENANT_ROOT = ['school'] as const;

export const TENANT_TABLES = [
  'section',
  'app_user',
  'student',
  'guardian_link',
  'consent_record',
  'pacing_entry',
  'timetable_slot',
  'lesson',
  'audio_object',
  'transcript_segment',
  'lesson_extraction',
  'revision_plan',
  'student_plan',
  'tutor_session',
  'tutor_turn',
  'attempt',
  'mastery',
  'photo_object',
  'parent_digest',
  'section_heatmap',
  'provider_call',
  'flag',
  'agent_run',
  'agent_step',
  'grade_result',
  'digest_facts',
] as const;

export const GLOBAL_TABLES = [
  'subject',
  'chapter',
  'concept',
  'concept_edge',
  'learning_outcome',
  'content_chunk',
  'question_item',
  'eval_run',
] as const;

/** `concept.id` format, e.g. `CBSE8.MATH.CH03.C02`. Shared by the schema CHECK and tests. */
export const CONCEPT_ID_REGEX = /^CBSE8\.(MATH|SCI)\.CH\d{2}\.C\d{2}$/;
