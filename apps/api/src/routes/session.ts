import { CreateDemoSessionRequest, ErrorResponse, SessionUser } from '@abha/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { demoIdentityFor } from '../auth/demo-identity.js';
import { SESSION_COOKIE_NAME } from '../auth/resolver.js';

/** T0.6/D1: the identity-issuing half - DEMO_MODE only, 404 otherwise. T7.1 adds the real OTP routes alongside/instead of this. */
export default async function sessionRoutes(fastify: FastifyInstance) {
  const typed = fastify.withTypeProvider<ZodTypeProvider>();

  if (fastify.config.DEMO_MODE) {
    typed.post(
      '/dev/session',
      { schema: { body: CreateDemoSessionRequest, response: { 200: SessionUser } } },
      async (request, reply) => {
        const user = demoIdentityFor(request.body.role);
        // setCookie() signs the raw value itself when signed:true - do not pre-sign (that would double-sign).
        reply.setCookie(SESSION_COOKIE_NAME, JSON.stringify(user), {
          signed: true,
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          secure: fastify.config.NODE_ENV === 'production',
        });
        return user;
      },
    );
  }

  typed.get('/me', { schema: { response: { 200: SessionUser, 401: ErrorResponse } } }, async (request, reply) => {
    if (!request.user) {
      await reply.code(401).send({ error: 'unauthenticated' });
      return;
    }
    return request.user;
  });

  fastify.delete('/session', async (_request, reply) => {
    reply.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return reply.code(204).send();
  });
}
