import { describe, expect, it, vi } from 'vitest';
import type { Job } from 'pg-boss';
import type { Logger } from 'pino';
import { createHeartbeatHandler } from './heartbeat.js';

describe('createHeartbeatHandler', () => {
  it('logs each job in the batch with its job id, and resolves', async () => {
    const info = vi.fn();
    const logger = { info } as unknown as Logger;
    const handler = createHeartbeatHandler(logger);

    const jobs = [{ id: 'job-1' }, { id: 'job-2' }] as unknown as Job<unknown>[];
    await expect(handler(jobs)).resolves.toBeUndefined();

    expect(info).toHaveBeenCalledWith({ jobId: 'job-1' }, 'heartbeat');
    expect(info).toHaveBeenCalledWith({ jobId: 'job-2' }, 'heartbeat');
  });

  it('resolves cleanly for an empty batch', async () => {
    const logger = { info: vi.fn() } as unknown as Logger;
    const handler = createHeartbeatHandler(logger);
    await expect(handler([])).resolves.toBeUndefined();
  });
});
