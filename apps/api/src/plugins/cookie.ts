import fastifyCookie from '@fastify/cookie';
import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import type { SessionUser } from '@abha/contracts';
import { cookieSessionResolver, type SessionResolver } from '../auth/resolver.js';

declare module 'fastify' {
  interface FastifyRequest {
    user: SessionUser | null;
  }
}

export interface CookiePluginOptions {
  secret: string;
  /** Injectable for tests and for T7.1 to swap in a real DB-backed resolver later - the route-guard contract (guard.ts) never changes. */
  resolver?: SessionResolver;
}

/** Registers signed-cookie support and resolves `request.user` on every request, from the session cookie only - never from a header or query param a client could forge without the signing secret. */
export default fp<CookiePluginOptions>(async function cookiePlugin(fastify: FastifyInstance, opts) {
  const resolver = opts.resolver ?? cookieSessionResolver;
  await fastify.register(fastifyCookie, { secret: opts.secret, hook: 'onRequest' });

  fastify.decorateRequest('user', null);

  fastify.addHook('onRequest', async (request) => {
    request.user = await resolver.resolve(request);
  });
});
