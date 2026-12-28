import { describe, expect, it, vi } from 'vitest';
import type { FastifyReply } from 'fastify';
import type { SseEvent } from '@abha/contracts';
import { sendSse } from './sse.js';

function fakeReply() {
  const chunks: string[] = [];
  const raw = {
    writeHead: vi.fn(),
    write: vi.fn((chunk: string) => chunks.push(chunk)),
    end: vi.fn(),
  };
  const reply = { raw, hijack: vi.fn() } as unknown as FastifyReply;
  return { reply, raw, chunks };
}

async function* events(items: SseEvent[]): AsyncGenerator<SseEvent> {
  for (const item of items) yield item;
}

describe('sendSse', () => {
  it('sets SSE headers and hijacks the response before writing anything', async () => {
    const { reply, raw } = fakeReply();
    await sendSse(reply, events([]));
    expect(raw.writeHead).toHaveBeenCalledWith(200, expect.objectContaining({ 'content-type': 'text/event-stream' }));
    expect(reply.hijack).toHaveBeenCalled();
  });

  it('writes each event as a correctly-framed event:/data:/blank-line block, then ends the response', async () => {
    const { reply, raw, chunks } = fakeReply();
    await sendSse(reply, events([{ type: 'tick', data: { seq: 1 } }, { type: 'tick', data: { seq: 2 } }]));
    expect(chunks).toEqual(['event: tick\ndata: {"seq":1}\n\n', 'event: tick\ndata: {"seq":2}\n\n']);
    expect(raw.end).toHaveBeenCalled();
  });

  it('only ever accepts contract-typed SseEvent objects - type is enforced at compile time, not runtime here', async () => {
    const { reply, chunks } = fakeReply();
    await sendSse(reply, events([{ type: 'done', data: {} }]));
    expect(chunks[0]).toContain('event: done');
  });
});
