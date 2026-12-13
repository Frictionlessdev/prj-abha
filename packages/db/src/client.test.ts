import { describe, expect, it } from 'vitest';
import { withTenant, type Db } from './client';

describe('withTenant input validation (unit, no DB)', () => {
  it('throws on a missing schoolId before touching the database', async () => {
    const neverCalled = { transaction: () => { throw new Error('should not be called'); } } as unknown as Db;
    await expect(withTenant(neverCalled, { schoolId: '' }, async () => 'x')).rejects.toThrow(/schoolId must be a UUID/);
  });

  it('throws on a non-UUID schoolId before touching the database', async () => {
    const neverCalled = { transaction: () => { throw new Error('should not be called'); } } as unknown as Db;
    await expect(withTenant(neverCalled, { schoolId: 'not-a-uuid' }, async () => 'x')).rejects.toThrow(
      /schoolId must be a UUID/,
    );
  });

  it('sets app.school_id before running fn, inside the transaction', async () => {
    const order: string[] = [];
    const fakeDb = {
      transaction: async (cb: (tx: unknown) => Promise<unknown>) => {
        const fakeTx = { execute: async () => { order.push('set_config'); } };
        return cb(fakeTx);
      },
    } as unknown as Db;

    const schoolId = '11111111-1111-1111-1111-111111111111';
    const result = await withTenant(fakeDb, { schoolId }, async () => {
      order.push('fn');
      return 'done';
    });

    expect(result).toBe('done');
    expect(order).toEqual(['set_config', 'fn']);
  });

  it('also sets app.user_id and app.role when given, before fn runs', async () => {
    const order: string[] = [];
    const fakeDb = {
      transaction: async (cb: (tx: unknown) => Promise<unknown>) => {
        const fakeTx = { execute: async () => { order.push('set_config'); } };
        return cb(fakeTx);
      },
    } as unknown as Db;

    await withTenant(
      fakeDb,
      { schoolId: '11111111-1111-1111-1111-111111111111', userId: 'u1', role: 'student' },
      async () => {
        order.push('fn');
      },
    );

    expect(order).toEqual(['set_config', 'set_config', 'set_config', 'fn']);
  });
});
