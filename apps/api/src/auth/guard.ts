import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Role } from '@abha/contracts';

/** 401 with no session at all; 403 when the session is real but the wrong role. Never silently falls through. */
export function requireRole(...roles: Role[]) {
  return async function requireRoleHandler(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!request.user) {
      await reply.code(401).send({ error: 'unauthenticated' });
      return;
    }
    if (!roles.includes(request.user.role)) {
      await reply.code(403).send({ error: 'forbidden' });
    }
  };
}
