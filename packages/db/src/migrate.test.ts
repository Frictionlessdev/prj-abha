import { describe, expect, it } from 'vitest';
import { runMigrate } from './migrate';

function io() {
  const out = { stdout: '', stderr: '' };
  return { out, io: { stdout: (s: string) => (out.stdout += s), stderr: (s: string) => (out.stderr += s) } };
}

describe('runMigrate (unit, no DB)', () => {
  it('exits 1 with a clear message when DATABASE_URL is unset - never attempts a connection', async () => {
    const { out, io: sink } = io();
    const code = await runMigrate(undefined, sink);
    expect(code).toBe(1);
    expect(out.stderr).toMatch(/DATABASE_URL is not set/);
  });

  it('treats a whitespace-only DATABASE_URL as unset too', async () => {
    const { out, io: sink } = io();
    const code = await runMigrate('   ', sink);
    expect(code).toBe(1);
    expect(out.stderr).toMatch(/DATABASE_URL is not set/);
  });
});
