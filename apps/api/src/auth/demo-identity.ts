import type { Role, SessionUser } from '@abha/contracts';

/** T0.6/D1: fixed demo identities, one per role - never real people, never persisted. T7.1 replaces this with a real DB-backed identity lookup; the SessionUser shape stays the same. */
export const DEMO_IDENTITIES: Record<Role, SessionUser> = {
  student: { role: 'student', displayName: 'Demo Student' },
  parent: { role: 'parent', displayName: 'Demo Parent' },
  teacher: { role: 'teacher', displayName: 'Demo Teacher' },
  school_admin: { role: 'school_admin', displayName: 'Demo School Admin' },
  operator: { role: 'operator', displayName: 'Demo Operator' },
};

export function demoIdentityFor(role: Role): SessionUser {
  return DEMO_IDENTITIES[role];
}
