import rateLimit from '@fastify/rate-limit';
import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';

/** NFR-SEC-01: a basic global cap - per-route tuning (e.g. the tutor chat endpoint) belongs to the task that builds that route. */
export default fp(async function rateLimitPlugin(fastify: FastifyInstance) {
  await fastify.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });
});
