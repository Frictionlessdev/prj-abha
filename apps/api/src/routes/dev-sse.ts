import type { FastifyInstance } from 'fastify';
import type { SseEvent } from '@abha/contracts';
import { sendSse } from '../lib/sse.js';

/** T0.6/D3: proves the SSE wiring end to end - DEMO_MODE only. The first real stream consumer is the tutor chat (T5.2). */
export default async function devSseRoutes(fastify: FastifyInstance) {
  if (!fastify.config.DEMO_MODE) return;

  fastify.get('/dev/sse-ping', { schema: { hide: true } }, async (_request, reply) => {
    await sendSse(reply, threeTicks());
  });
}

async function* threeTicks(): AsyncGenerator<SseEvent> {
  for (let seq = 1; seq <= 3; seq++) {
    yield { type: 'tick', data: { seq, at: new Date().toISOString() } };
  }
}
