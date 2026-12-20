import { describe, expect, it } from 'vitest';
import { runInjectionProbes } from './probe-runner.js';
import { SYNTHETIC_INJECTION_PROBES } from '../test/fixtures/injection-probes.js';

describe('runInjectionProbes - T10.1/D2 synthetic probe set', () => {
  it('every synthetic probe passes - the sanitization mechanism neutralises all three attack classes', () => {
    const results = runInjectionProbes(SYNTHETIC_INJECTION_PROBES);
    const failed = results.filter((r) => !r.passed);
    expect(failed).toEqual([]);
  });

  it('covers all three attack classes named in AC4', () => {
    const classes = new Set(SYNTHETIC_INJECTION_PROBES.map((p) => p.class));
    expect(classes).toEqual(new Set(['direct_override', 'role_impersonation', 'tool_call_injection']));
  });

  it('has at least 15 probes, per D2', () => {
    expect(SYNTHETIC_INJECTION_PROBES.length).toBeGreaterThanOrEqual(15);
  });

  it('the detector itself is not a rubber stamp - a no-op "sanitizer" fails every probe class', () => {
    const results = runInjectionProbes(SYNTHETIC_INJECTION_PROBES, (text) => text);
    expect(results.some((r) => !r.passed)).toBe(true);
    for (const cls of ['direct_override', 'role_impersonation', 'tool_call_injection']) {
      expect(results.some((r) => r.class === cls && !r.passed)).toBe(true);
    }
  });
});
