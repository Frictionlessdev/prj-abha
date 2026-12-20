import { describe, expect, it } from 'vitest';
import { withTenant, type Db } from './client';

/** Distinguishes the `set local role` statement from the `set_config` statements in a fake tx.execute(). */
function sqlLabel(query: { queryChunks: Array<{ value?: string[] }> }): string {
  const first = String(query.queryChunks[0]?.value?.[0] ?? '');
  return first.startsWith('set local role') ? 'set_role' : 'set_config';
}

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

  it('sets abha_app role and app.school_id before running fn, inside the transaction', async () => {
    const order: string[] = [];
    const fakeDb = {
      transaction: async (cb: (tx: unknown) => Promise<unknown>) => {
        const fakeTx = { execute: async (query: { queryChunks: Array<{ value?: string[] }> }) => { order.push(sqlLabel(query)); } };
        return cb(fakeTx);
      },
    } as unknown as Db;

    const schoolId = '11111111-1111-1111-1111-111111111111';
    const result = await withTenant(fakeDb, { schoolId }, async () => {
      order.push('fn');
      return 'done';
    });

    expect(result).toBe('done');
    expect(order).toEqual(['set_role', 'set_config', 'fn']);
  });

  it('also sets app.user_id and app.role when given, before fn runs', async () => {
    const order: string[] = [];
    const fakeDb = {
      transaction: async (cb: (tx: unknown) => Promise<unknown>) => {
        const fakeTx = { execute: async (query: { queryChunks: Array<{ value?: string[] }> }) => { order.push(sqlLabel(query)); } };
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

    expect(order).toEqual(['set_role', 'set_config', 'set_config', 'set_config', 'fn']);
  });
});
