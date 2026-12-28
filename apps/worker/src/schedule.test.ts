import { describe, expect, it, vi } from 'vitest';
import type { PgBoss } from 'pg-boss';
import { scheduleIst } from './schedule.js';

describe('scheduleIst', () => {
  it('always passes tz: "Asia/Kolkata"', async () => {
    const schedule = vi.fn().mockResolvedValue(undefined);
    const boss = { schedule } as unknown as PgBoss;

    await scheduleIst(boss, 'system.heartbeat', '* * * * *');

    expect(schedule).toHaveBeenCalledWith('system.heartbeat', '* * * * *', {}, expect.objectContaining({ tz: 'Asia/Kolkata' }));
  });

  it('overrides even a tz smuggled in via an untyped/any options object at runtime', async () => {
    const schedule = vi.fn().mockResolvedValue(undefined);
    const boss = { schedule } as unknown as PgBoss;
    const sneaky = { tz: 'UTC' } as unknown as Parameters<typeof scheduleIst>[3];

    await scheduleIst(boss, 'system.heartbeat', '* * * * *', sneaky);

    expect(schedule).toHaveBeenCalledWith('system.heartbeat', '* * * * *', {}, { tz: 'Asia/Kolkata' });
  });

  it('passes through other schedule options (e.g. missed policy) unchanged', async () => {
    const schedule = vi.fn().mockResolvedValue(undefined);
    const boss = { schedule } as unknown as PgBoss;

    await scheduleIst(boss, 'system.heartbeat', '* * * * *', { missed: 'skip' });

    expect(schedule).toHaveBeenCalledWith('system.heartbeat', '* * * * *', {}, { missed: 'skip', tz: 'Asia/Kolkata' });
  });
});
