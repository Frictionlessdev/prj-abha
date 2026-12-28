import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string): string => readFileSync(path.join(ROOT, rel), 'utf8');

interface PackageJson {
  packageManager?: string;
  engines?: { node?: string };
  scripts?: Record<string, string>;
}
const pkg = JSON.parse(read('package.json')) as PackageJson;
const scripts = pkg.scripts ?? {};

describe('repo config guard (T0.1)', () => {
  it('pins pnpm to an exact semver via packageManager (D1)', () => {
    expect(pkg.packageManager).toMatch(/^pnpm@\d+\.\d+\.\d+(\+sha\d+\.[0-9a-f]+)?$/);
  });

  it('pins engines.node to Node 22', () => {
    expect(pkg.engines?.node).toBe('>=22 <23');
    expect(read('.nvmrc').trim()).toBe('22');
  });

  it('verify runs lint, then typecheck, then test (D1)', () => {
    const verify = scripts.verify ?? '';
    const lint = verify.indexOf('pnpm lint');
    const typecheck = verify.indexOf('pnpm typecheck');
    const test = verify.indexOf('pnpm test');
    expect(lint).toBeGreaterThanOrEqual(0);
    expect(typecheck).toBeGreaterThan(lint);
    expect(test).toBeGreaterThan(typecheck);
    // must short-circuit: a lint failure must fail verify
    expect(verify).not.toMatch(/;|\|\|/);
  });

  it.each(['e2e', 'eval', 'demo:reset'])(
    'placeholder "%s" routes through scripts/placeholder.ts with its own name (D4/Q4)',
    (name) => {
      expect(scripts[name]).toBe(`tsx scripts/placeholder.ts ${name}`);
    },
  );

  it('dev is a real command now that T0.6 built apps/api, apps/worker and apps/web (was a placeholder from T0.1/Q4)', () => {
    expect(scripts.dev).toContain('pnpm --filter @abha/api dev');
    expect(scripts.dev).toContain('pnpm --filter @abha/worker dev');
    expect(scripts.dev).toContain('pnpm --filter @abha/web dev');
  });

  it('db:migrate and db:seed are real commands now that T0.2 implemented packages/db', () => {
    expect(scripts['db:migrate']).toBe('pnpm --filter @abha/db migrate');
    expect(scripts['db:seed']).toBe('pnpm --filter @abha/db seed');
  });

  it('prepare wires the commit-msg hook via core.hooksPath (D3)', () => {
    expect(scripts.prepare).toBe('git config core.hooksPath scripts/git-hooks');
  });

  it('s3:check runs scripts/s3-check.ts (Q1)', () => {
    expect(scripts['s3:check']).toBe('tsx scripts/s3-check.ts');
  });

  it('.env.example contains only the agreed placeholders and no secrets', () => {
    const entries = Object.fromEntries(
      read('.env.example')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l !== '' && !l.startsWith('#'))
        .map((l) => {
          const i = l.indexOf('=');
          return [l.slice(0, i), l.slice(i + 1)];
        }),
    );
    expect(entries).toEqual({
      AWS_REGION: 'ap-south-1',
      AWS_ACCESS_KEY_ID: '',
      AWS_SECRET_ACCESS_KEY: '',
      S3_BUCKET: 'prj-abha-s3-dev',
      DATABASE_URL: 'postgres://postgres:postgres@localhost:5432/abha',
      DEMO_MODE: '0',
      PROVIDER_MODE: 'replay',
      ALLOW_OVERSPEND: '0',
      // T0.6 (apps/api, apps/web)
      PORT: '3001',
      SESSION_SECRET: '',
      API_URL: 'http://localhost:3001',
      // T0.4 (optional - live/record provider modes only)
      ANTHROPIC_API_KEY: '',
    });
    // placeholders only - never a real-looking key value or a session token
    expect(read('.env.example')).not.toMatch(/AWS_SESSION_TOKEN|AKIA[0-9A-Z]{16}/);
    // every secret-shaped key must be left EMPTY here, never pre-filled
    for (const key of ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'SESSION_SECRET', 'ANTHROPIC_API_KEY']) {
      expect(entries[key], `${key} must be an empty placeholder in .env.example`).toBe('');
    }
  });

  it('docker-compose.yml has postgres + app and no MinIO (D2/D7/D8)', () => {
    const compose = read('docker-compose.yml');
    expect(compose).toMatch(/postgres:16/);
    expect(compose).toMatch(/pg_isready/);
    expect(compose).toMatch(/127\.0\.0\.1:5432:5432/);
    // checks for an actual minio service/image, not the word in the D2 comment banner
    expect(compose).not.toMatch(/image:\s*minio/i);
  });

  it('app service authenticates via long-lived AWS access keys from the environment (Q1, revised)', () => {
    const compose = read('docker-compose.yml');
    // Access keys are passed through from the host/.env into the container.
    expect(compose).toMatch(/AWS_ACCESS_KEY_ID:\s*\$\{AWS_ACCESS_KEY_ID\}/);
    expect(compose).toMatch(/AWS_SECRET_ACCESS_KEY:\s*\$\{AWS_SECRET_ACCESS_KEY\}/);
    // No more reliance on a mounted host SSO profile.
    expect(compose).not.toMatch(/\.aws:ro/);
    expect(compose).not.toMatch(/AWS_PROFILE/);
  });

  it('CI never runs s3:check (Q2)', () => {
    const ci = read('.github/workflows/ci.yml');
    expect(ci).not.toMatch(/^\s*(-\s*)?(run:\s*)?pnpm s3:check\s*$/m);
    expect(ci).toMatch(/pnpm verify/);
  });
});
