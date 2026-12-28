import type { FastifyRequest } from 'fastify';
import { SessionUser } from '@abha/contracts';

export const SESSION_COOKIE_NAME = 'abha_session';

/** T0.6/D1: the identity-issuing half T7.1 replaces. The route-guard half (guard.ts) never changes. */
export interface SessionResolver {
  resolve(request: FastifyRequest): Promise<SessionUser | null>;
}

/** Reads the signed session cookie, verifies it, and validates its shape against the real contract - a tampered, unsigned, or malformed cookie all resolve to `null`, never a thrown error. */
export const cookieSessionResolver: SessionResolver = {
  async resolve(request) {
    const raw = request.cookies[SESSION_COOKIE_NAME];
    if (!raw) return null;
    const unsigned = request.unsignCookie(raw);
    if (!unsigned.valid || unsigned.value === null) return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(unsigned.value);
    } catch {
      return null;
    }
    const result = SessionUser.safeParse(parsed);
    return result.success ? result.data : null;
  },
};
