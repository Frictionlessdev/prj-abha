import type { FastifyReply } from 'fastify';
import type { SseEvent } from '@abha/contracts';

/**
 * Streams an `AsyncIterable<SseEvent>` as Server-Sent Events. Only ever
 * accepts contract-typed events (rule 4 point, T0.6/D1-plan): there is no
 * passthrough for a raw provider stream here, so any future tutor stream
 * (T5.2) must shape its events into `SseEvent` first, via `@abha/providers`
 * - never bypassing the gateway to write directly to a response.
 */
export async function sendSse(reply: FastifyReply, events: AsyncIterable<SseEvent>): Promise<void> {
  reply.raw.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-cache',
    connection: 'keep-alive',
  });
  reply.hijack();

  for await (const event of events) {
    reply.raw.write(`event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`);
  }
  reply.raw.end();
}
