import { describe, expect, it } from 'vitest';
import { loadWorkerEnv } from './env.js';

describe('loadWorkerEnv', () => {
  it('loads a valid environment with NODE_ENV defaulted', () => {
    expect(loadWorkerEnv({ DATABASE_URL: 'postgres://x' }).NODE_ENV).toBe('development');
  });

  it('throws on a missing DATABASE_URL', () => {
    expect(() => loadWorkerEnv({})).toThrow(/invalid environment/);
  });
});
