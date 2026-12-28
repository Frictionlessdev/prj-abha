import { z } from 'zod';

/** Mirrors `appUserRoleEnum` in packages/db/src/schema/enums.ts exactly - never redefine this list elsewhere. */
export const Role = z.enum(['student', 'parent', 'teacher', 'school_admin', 'operator']);
export type Role = z.infer<typeof Role>;

/** T0.6/D1: the identity half apps/api's session cookie resolves to - T7.1 populates this for real; the shape itself does not change. */
export const SessionUser = z.object({
  role: Role,
  displayName: z.string(),
});
export type SessionUser = z.infer<typeof SessionUser>;

/** T0.6/D3: cross-app proof pg-boss is actually running, not just installed - `lastHeartbeat` is null until the worker has completed one job. */
export const HealthResponse = z.object({
  ok: z.boolean(),
  db: z.boolean(),
  lastHeartbeat: z.string().nullable(),
});
export type HealthResponse = z.infer<typeof HealthResponse>;

/** T0.6/D1: DEMO_MODE-only - issues a fixed demo identity per role, never a real login. */
export const CreateDemoSessionRequest = z.object({
  role: Role,
});
export type CreateDemoSessionRequest = z.infer<typeof CreateDemoSessionRequest>;

/** T0.6/D3's /dev/sse-ping proves the SSE wiring itself; the first real event shape arrives with tutor streaming (T5.2). */
export const SseEvent = z.object({
  type: z.string(),
  data: z.record(z.string(), z.unknown()),
});
export type SseEvent = z.infer<typeof SseEvent>;

/** apps/api's shared error body shape - 401/403/429/etc all return this, never a bespoke shape per route. */
export const ErrorResponse = z.object({
  error: z.string(),
});
export type ErrorResponse = z.infer<typeof ErrorResponse>;
