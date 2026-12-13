import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TENANT_ROOT, TENANT_TABLES } from './tables';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rls = readFileSync(path.join(ROOT, 'migrations/0001_roles_rls.sql'), 'utf8');

describe('0001_roles_rls.sql (unit, text-level, no DB)', () => {
  it('enables and forces RLS on every tenant table and the tenant root', () => {
    for (const table of [...TENANT_ROOT, ...TENANT_TABLES]) {
      expect(rls, `${table}: ENABLE ROW LEVEL SECURITY`).toMatch(
        new RegExp(`ALTER TABLE ${table}\\s+ENABLE ROW LEVEL SECURITY`),
      );
      expect(rls, `${table}: FORCE ROW LEVEL SECURITY`).toMatch(
        new RegExp(`ALTER TABLE ${table}\\s+FORCE\\s+ROW LEVEL SECURITY`),
      );
    }
  });

  it('includes every tenant table in the school_isolation policy loop', () => {
    for (const table of TENANT_TABLES) {
      expect(rls, `${table} missing from school_isolation loop`).toMatch(
        new RegExp(`'${table}'`),
      );
    }
  });

  it('gives the tenant root its own self_row policy, not school_isolation', () => {
    expect(rls).toMatch(/CREATE POLICY self_row ON school/);
  });

  it('creates abha_app as NOLOGIN NOSUPERUSER NOBYPASSRLS', () => {
    expect(rls).toMatch(/CREATE ROLE abha_app NOLOGIN NOSUPERUSER NOBYPASSRLS/);
  });

  it('never grants UPDATE or DELETE on consent_record', () => {
    const grantLine = rls.match(/GRANT [A-Z, ]+ ON consent_record TO abha_app;/)?.[0] ?? '';
    expect(grantLine).not.toMatch(/UPDATE/);
    expect(grantLine).not.toMatch(/DELETE/);
    expect(rls).toMatch(/REVOKE UPDATE, DELETE ON consent_record FROM abha_app/);
  });

  it('attaches an append-only trigger to consent_record', () => {
    expect(rls).toMatch(/CREATE TRIGGER consent_record_append_only/);
    expect(rls).toMatch(/BEFORE UPDATE OR DELETE ON consent_record/);
  });
});
