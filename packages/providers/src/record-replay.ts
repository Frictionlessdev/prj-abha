import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LlmContentBlock, LlmUsage } from './llm.js';

/** Recursively sorts object keys so the same logical request always hashes the same, regardless of insertion order. */
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return Object.fromEntries(entries.map(([k, v]) => [k, canonicalize(v)]));
  }
  return value;
}

/**
 * SHA-256 of the canonical request shape - excludes `pseudoId` (not part of
 * the built SDK params at all) and any timestamp, so a replay is
 * deterministic across runs for the same logical request.
 */
export function computeRequestHash(params: unknown): string {
  const canonical = JSON.stringify(canonicalize(params));
  return createHash('sha256').update(canonical).digest('hex');
}

export interface RecordedComplete {
  kind: 'complete';
  outputText: string;
  model: string;
  stopReason: string | null;
  usage: LlmUsage;
  /** T10.1: present when the request used tools - the structured content (including tool_use blocks) a tool-calling caller needs. */
  content?: LlmContentBlock[];
}

export interface RecordedStream {
  kind: 'stream';
  textDeltas: string[];
  model: string;
  stopReason: string | null;
  usage: LlmUsage;
}

export type RecordedFixture = RecordedComplete | RecordedStream;

export interface FixtureStore {
  read(hash: string): Promise<RecordedFixture | null>;
  write(hash: string, fixture: RecordedFixture): Promise<void>;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FIXTURES_DIR = path.resolve(__dirname, '../fixtures/llm');

/**
 * Fixtures are committed, synthetic-only JSON files - never real student
 * text (enforced separately by an integration test that scans every
 * fixture for phone-number patterns).
 */
export function createFileFixtureStore(baseDir: string = DEFAULT_FIXTURES_DIR): FixtureStore {
  return {
    async read(hash) {
      try {
        const raw = await readFile(path.join(baseDir, `${hash}.json`), 'utf-8');
        return JSON.parse(raw) as RecordedFixture;
      } catch {
        return null;
      }
    },
    async write(hash, fixture) {
      await mkdir(baseDir, { recursive: true });
      await writeFile(path.join(baseDir, `${hash}.json`), JSON.stringify(fixture, null, 2));
    },
  };
}

/** In-memory fixture store for unit tests - no filesystem, no network either way. */
export function createInMemoryFixtureStore(seed: Record<string, RecordedFixture> = {}): FixtureStore {
  const store = new Map(Object.entries(seed));
  return {
    async read(hash) {
      return store.get(hash) ?? null;
    },
    async write(hash, fixture) {
      store.set(hash, fixture);
    },
  };
}
