import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.js';

const GOOD_ENV = { DEMO_MODE: '0', PROVIDER_MODE: 'replay' };

describe('loadEnv', () => {
  it('parses a valid environment', () => {
    expect(loadEnv(GOOD_ENV)).toEqual({ DEMO_MODE: '0', PROVIDER_MODE: 'replay', ALLOW_OVERSPEND: '0' });
  });

  it('ALLOW_OVERSPEND defaults to "0" when absent', () => {
    expect(loadEnv(GOOD_ENV).ALLOW_OVERSPEND).toBe('0');
  });

  it('ALLOW_OVERSPEND can be set explicitly to "1"', () => {
    expect(loadEnv({ ...GOOD_ENV, ALLOW_OVERSPEND: '1' }).ALLOW_OVERSPEND).toBe('1');
  });

  it('throws naming DEMO_MODE when it is missing', () => {
    const { DEMO_MODE: _omit, ...rest } = GOOD_ENV;
    expect(() => loadEnv(rest)).toThrow(/DEMO_MODE/);
  });

  it('throws naming PROVIDER_MODE when it is missing', () => {
    const { PROVIDER_MODE: _omit, ...rest } = GOOD_ENV;
    expect(() => loadEnv(rest)).toThrow(/PROVIDER_MODE/);
  });

  it('throws naming BOTH when both are missing - no silent default for either', () => {
    expect(() => loadEnv({})).toThrow(/DEMO_MODE/);
    try {
      loadEnv({});
      expect.unreachable();
    } catch (err) {
      expect(String(err)).toMatch(/DEMO_MODE/);
      expect(String(err)).toMatch(/PROVIDER_MODE/);
    }
  });

  it('rejects an invalid PROVIDER_MODE value', () => {
    expect(() => loadEnv({ ...GOOD_ENV, PROVIDER_MODE: 'prod' })).toThrow(/PROVIDER_MODE/);
  });

  it('rejects an invalid DEMO_MODE value', () => {
    expect(() => loadEnv({ ...GOOD_ENV, DEMO_MODE: 'yes' })).toThrow(/DEMO_MODE/);
  });
});
