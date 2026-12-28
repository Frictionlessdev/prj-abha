import { describe, expect, it } from 'vitest';
import { loadApiEnv } from './env.js';

const VALID = { DATABASE_URL: 'postgres://x', SESSION_SECRET: 'a'.repeat(16) };

describe('loadApiEnv', () => {
  it('loads a valid environment with defaults applied', () => {
    const env = loadApiEnv(VALID);
    expect(env.PORT).toBe(3001);
    expect(env.DEMO_MODE).toBe(false);
    expect(env.NODE_ENV).toBe('development');
  });

  it('throws on a missing DATABASE_URL', () => {
    const { DATABASE_URL: _drop, ...rest } = VALID;
    expect(() => loadApiEnv(rest)).toThrow(/invalid environment/);
  });

  it('throws on a SESSION_SECRET shorter than 16 chars', () => {
    expect(() => loadApiEnv({ ...VALID, SESSION_SECRET: 'short' })).toThrow();
  });

  it('parses DEMO_MODE=true (and =1) as boolean true', () => {
    expect(loadApiEnv({ ...VALID, DEMO_MODE: 'true' }).DEMO_MODE).toBe(true);
    expect(loadApiEnv({ ...VALID, DEMO_MODE: '1' }).DEMO_MODE).toBe(true);
    expect(loadApiEnv({ ...VALID, DEMO_MODE: 'false' }).DEMO_MODE).toBe(false);
  });

  it('coerces a numeric PORT string', () => {
    expect(loadApiEnv({ ...VALID, PORT: '4000' }).PORT).toBe(4000);
  });
});
