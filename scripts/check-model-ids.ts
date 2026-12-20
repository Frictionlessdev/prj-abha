/**
 * T0.5 DoD gate: no Claude model ID string may appear outside
 * packages/config/ (CLAUDE.md rule 5, NFR-MAINT-01). Scans source, config,
 * IaC and CI files; prints file:line for every match outside config and
 * exits non-zero if any are found.
 *
 * Pattern is broader than the three current literals - it also catches a
 * date-suffixed variant, per T0.5/D4.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

export const MODEL_ID_PATTERN = /claude-(haiku|sonnet|opus)-\d[\w-]*/g;

const EXCLUDED_DIR_NAMES = new Set([
  'node_modules',
  '.git',
  '.turbo',
  'dist',
  'coverage',
  '.venv',
  'migrations', // packages/db migration SQL/snapshots, not source
  // Meta-tooling that BUILDS the app (the CrewAI engineering-team crew and
  // its own LLM config) - not part of the application rule 5 governs.
  'tooling',
]);

const ALLOWED_PREFIX = 'packages/config/';
const EXCLUDED_FILE_PATTERNS = [
  /^docs\//, // PRD/CLAUDE.md reference the IDs in prose - not code
  /pnpm-lock\.yaml$/,
  // This scanner's own test needs literal example strings to scan for.
  /^scripts\/check-model-ids\.test\.ts$/,
  // T0.4: recorded LLM response fixtures - the "model" field is data (what
  // a response claimed its model was), not code choosing a model string.
  // Scoped to this one path, not a bare "fixtures" name-exclude, so
  // packages/contracts/src/fixtures/ (unrelated, T0.3) stays scanned.
  /^packages\/providers\/fixtures\//,
];

export interface ModelIdMatch {
  file: string;
  line: number;
  text: string;
}

function* walk(dir: string, root: string): Generator<string> {
  for (const entry of readdirSync(dir)) {
    if (EXCLUDED_DIR_NAMES.has(entry)) continue;
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      yield* walk(full, root);
    } else {
      yield path.relative(root, full).split(path.sep).join('/');
    }
  }
}

/** Pure: returns every match found outside packages/config/, given a repo root. */
export function findDisallowedModelIdMatches(root: string): ModelIdMatch[] {
  const matches: ModelIdMatch[] = [];
  for (const relPath of walk(root, root)) {
    if (relPath.startsWith(ALLOWED_PREFIX)) continue;
    if (EXCLUDED_FILE_PATTERNS.some((p) => p.test(relPath))) continue;
    let content: string;
    try {
      content = readFileSync(path.join(root, relPath), 'utf8');
    } catch {
      continue; // binary or unreadable - not a source file we care about
    }
    const lines = content.split('\n');
    lines.forEach((lineText, idx) => {
      const found = lineText.match(MODEL_ID_PATTERN);
      if (found) {
        for (const text of found) {
          matches.push({ file: relPath, line: idx + 1, text });
        }
      }
    });
  }
  return matches;
}

const entry = process.argv[1] ?? '';
if (/check-model-ids\.(ts|js|mjs|cjs)$/.test(entry)) {
  const root = path.resolve(path.dirname(entry), '..');
  const matches = findDisallowedModelIdMatches(root);
  if (matches.length > 0) {
    process.stderr.write('check-model-ids: model ID literals found outside packages/config/:\n');
    for (const m of matches) {
      process.stderr.write(`  ${m.file}:${m.line}: ${m.text}\n`);
    }
    process.exitCode = 1;
  } else {
    process.stdout.write('check-model-ids: OK - no model ID literals outside packages/config/\n');
  }
}
