import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';

/** NFR-OBS-01: echoes the request id (incoming `x-request-id` or Fastify's own generated one, see app.ts's `genReqId`) back on every response, so a client/log correlates both sides. */
export default fp(async function loggingPlugin(fastify: FastifyInstance) {
  fastify.addHook('onSend', async (request, reply, payload) => {
    reply.header('x-request-id', request.id);
    return payload;
  });
});
