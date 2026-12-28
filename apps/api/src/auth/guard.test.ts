import { describe, expect, it, vi } from 'vitest';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { requireRole } from './guard.js';

function fakeReply() {
  const send = vi.fn();
  const reply = { code: vi.fn(() => reply), send } as unknown as FastifyReply;
  return { reply, send };
}

describe('requireRole', () => {
  it('401s when there is no session at all', async () => {
    const { reply, send } = fakeReply();
    const request = { user: null } as unknown as FastifyRequest;
    await requireRole('teacher')(request, reply);
    expect(reply.code).toHaveBeenCalledWith(401);
    expect(send).toHaveBeenCalledWith({ error: 'unauthenticated' });
  });

  it('403s when the session is real but the wrong role', async () => {
    const { reply, send } = fakeReply();
    const request = { user: { role: 'student', displayName: 'x' } } as unknown as FastifyRequest;
    await requireRole('teacher')(request, reply);
    expect(reply.code).toHaveBeenCalledWith(403);
    expect(send).toHaveBeenCalledWith({ error: 'forbidden' });
  });

  it('passes through (no reply call) with the right role', async () => {
    const { reply, send } = fakeReply();
    const request = { user: { role: 'teacher', displayName: 'x' } } as unknown as FastifyRequest;
    await requireRole('teacher', 'school_admin')(request, reply);
    expect(reply.code).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
