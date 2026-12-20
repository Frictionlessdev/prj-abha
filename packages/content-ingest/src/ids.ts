import { v5 as uuidv5 } from 'uuid';

/**
 * Fixed namespace for every UUIDv5 this package derives. Generated once
 * (crypto.randomUUID()) and hardcoded - it only needs to be a valid UUID,
 * not secret or meaningful; changing it would change every derived id, so
 * it must never be regenerated.
 */
const ABHA_NAMESPACE = 'e6dae261-2215-4126-85e6-297ac1bb95f2';

/** Deterministic per-(subject, chapter) id - same inputs always derive the same id, making re-ingest idempotent. */
export function chapterId(subjectCode: string, chapterNumber: number): string {
  return uuidv5(`ncert:${subjectCode}:${chapterNumber}`, ABHA_NAMESPACE);
}

/** Deterministic per-(subject, chapter, ordinal) id for a content chunk. */
export function chunkId(subjectCode: string, chapterNumber: number, ordinal: number): string {
  return uuidv5(`ncert:${subjectCode}:${chapterNumber}:${ordinal}`, ABHA_NAMESPACE);
}

/** Deterministic per-subject-code id for the subject row itself. */
export function subjectId(subjectCode: string): string {
  return uuidv5(`ncert:${subjectCode}`, ABHA_NAMESPACE);
}
