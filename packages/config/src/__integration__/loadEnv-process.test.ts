/**
 * Proves loadEnv() actually fails loud end to end - a real spawned Node
 * process, not an in-process function call - and that it actually succeeds
 * with a valid environment. No network, no DB.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const FIXTURE = path.join(ROOT, 'packages/config/src/__integration__/run-load-env.fixture.ts');

function runFixture(env: Record<string, string | undefined>) {
  return spawnSync('node', ['--import', 'tsx', FIXTURE], {
    cwd: ROOT,
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
}

describe('loadEnv, as a real child process', () => {
  it('fails loudly (non-zero exit, named variables) with a stripped environment', () => {
    const result = runFixture({ DEMO_MODE: undefined, PROVIDER_MODE: undefined });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/DEMO_MODE/);
    expect(result.stderr).toMatch(/PROVIDER_MODE/);
  });

  it('succeeds with a valid environment', () => {
    const result = runFixture({ DEMO_MODE: '0', PROVIDER_MODE: 'replay' });
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/^OK /);
  });
});
