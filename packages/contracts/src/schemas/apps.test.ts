import { describe, expect, it } from 'vitest';
import { CreateDemoSessionRequest, HealthResponse, Role, SessionUser, SseEvent } from './apps.js';

describe('Role', () => {
  it('accepts all 5 real roles (must mirror appUserRoleEnum exactly)', () => {
    for (const role of ['student', 'parent', 'teacher', 'school_admin', 'operator']) {
      expect(Role.safeParse(role).success).toBe(true);
    }
  });

  it('rejects an unknown role', () => {
    expect(Role.safeParse('superadmin').success).toBe(false);
  });
});

describe('SessionUser', () => {
  it('accepts a valid session user', () => {
    expect(SessionUser.safeParse({ role: 'teacher', displayName: 'Demo Teacher' }).success).toBe(true);
  });

  it('rejects a missing role', () => {
    expect(SessionUser.safeParse({ displayName: 'Demo Teacher' }).success).toBe(false);
  });
});

describe('HealthResponse', () => {
  it('accepts a null lastHeartbeat (worker has not run yet)', () => {
    expect(HealthResponse.safeParse({ ok: true, db: true, lastHeartbeat: null }).success).toBe(true);
  });

  it('accepts a real timestamp', () => {
    expect(HealthResponse.safeParse({ ok: true, db: true, lastHeartbeat: '2026-12-22T00:00:00.000Z' }).success).toBe(true);
  });

  it('rejects a missing db flag', () => {
    expect(HealthResponse.safeParse({ ok: true, lastHeartbeat: null }).success).toBe(false);
  });
});

describe('CreateDemoSessionRequest', () => {
  it('accepts a valid role', () => {
    expect(CreateDemoSessionRequest.safeParse({ role: 'student' }).success).toBe(true);
  });

  it('rejects an invalid role', () => {
    expect(CreateDemoSessionRequest.safeParse({ role: 'nope' }).success).toBe(false);
  });
});

describe('SseEvent', () => {
  it('accepts a typed event with a data record', () => {
    expect(SseEvent.safeParse({ type: 'tick', data: { seq: 1 } }).success).toBe(true);
  });

  it('rejects an event with no type', () => {
    expect(SseEvent.safeParse({ data: {} }).success).toBe(false);
  });
});
