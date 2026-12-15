import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { findDisallowedModelIdMatches } from './check-model-ids.js';

let tmpRoot: string | undefined;

function makeFixture(files: Record<string, string>): string {
  tmpRoot = mkdtempSync(path.join(os.tmpdir(), 'check-model-ids-'));
  for (const [relPath, content] of Object.entries(files)) {
    const full = path.join(tmpRoot, relPath);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return tmpRoot;
}

afterEach(() => {
  if (tmpRoot) rmSync(tmpRoot, { recursive: true, force: true });
  tmpRoot = undefined;
});

describe('findDisallowedModelIdMatches', () => {
  it('passes a clean tree with model IDs only inside packages/config/', () => {
    const root = makeFixture({
      'packages/config/src/models.ts': "export const MODEL_IDS = { small: 'claude-haiku-5-5' };",
      'apps/api/src/handler.ts': "import { MODEL_IDS } from '@abha/config';",
    });
    expect(findDisallowedModelIdMatches(root)).toEqual([]);
  });

  it('fails a planted model ID outside packages/config/', () => {
    const root = makeFixture({
      'apps/api/src/bad.ts': "const model = 'claude-sonnet-5-5';",
    });
    const matches = findDisallowedModelIdMatches(root);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({ file: 'apps/api/src/bad.ts', text: 'claude-sonnet-5-5' });
  });

  it('also catches a date-suffixed variant', () => {
    const root = makeFixture({
      'apps/api/src/bad.ts': "const model = 'claude-opus-5-5-20260615';",
    });
    const matches = findDisallowedModelIdMatches(root);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.text).toBe('claude-opus-5-5-20260615');
  });

  it('ignores docs/ (prose referencing the IDs is not code)', () => {
    const root = makeFixture({
      'docs/PRD.md': 'Use claude-haiku-5-5 for the small tier.',
    });
    expect(findDisallowedModelIdMatches(root)).toEqual([]);
  });

  it('reports the correct line number', () => {
    const root = makeFixture({
      'apps/api/src/bad.ts': "const a = 1;\nconst b = 2;\nconst model = 'claude-haiku-5-5';",
    });
    expect(findDisallowedModelIdMatches(root)[0]?.line).toBe(3);
  });
});
