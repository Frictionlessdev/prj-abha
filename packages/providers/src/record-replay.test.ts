import { describe, expect, it } from 'vitest';
import { MODEL_IDS } from '@abha/config';
import { computeRequestHash, createInMemoryFixtureStore, type RecordedComplete } from './record-replay.js';

describe('computeRequestHash', () => {
  it('is stable for the same logical request regardless of object key order', () => {
    const a = computeRequestHash({ model: 'x', max_tokens: 1, messages: [] });
    const b = computeRequestHash({ max_tokens: 1, messages: [], model: 'x' });
    expect(a).toBe(b);
  });

  it('ignores undefined fields so an omitted optional and an explicit undefined hash the same', () => {
    const a = computeRequestHash({ model: 'x', extra: undefined });
    const b = computeRequestHash({ model: 'x' });
    expect(a).toBe(b);
  });

  it('differs for different requests', () => {
    const a = computeRequestHash({ model: 'x', max_tokens: 1 });
    const b = computeRequestHash({ model: 'x', max_tokens: 2 });
    expect(a).not.toBe(b);
  });

  it('T10.1/D1: a request with tools omitted hashes byte-identically to one with tools: undefined (every pre-T10.1 recording still replays)', () => {
    const withoutField = computeRequestHash({ model: 'x', max_tokens: 1 });
    const withUndefinedField = computeRequestHash({ model: 'x', max_tokens: 1, tools: undefined, toolChoice: undefined });
    expect(withoutField).toBe(withUndefinedField);
  });

  it('T10.1/D1: adding tools changes the hash', () => {
    const without = computeRequestHash({ model: 'x', max_tokens: 1 });
    const withTools = computeRequestHash({ model: 'x', max_tokens: 1, tools: [{ name: 'get_hint' }] });
    expect(without).not.toBe(withTools);
  });
});

describe('createInMemoryFixtureStore', () => {
  it('round-trips a write through read', async () => {
    const store = createInMemoryFixtureStore();
    const fixture: RecordedComplete = {
      kind: 'complete',
      outputText: 'hello',
      model: MODEL_IDS.small,
      stopReason: 'end_turn',
      usage: { inputTokens: 10, outputTokens: 5, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 },
    };
    await store.write('abc123', fixture);
    expect(await store.read('abc123')).toEqual(fixture);
  });

  it('returns null for a hash with no fixture (a replay miss)', async () => {
    const store = createInMemoryFixtureStore();
    expect(await store.read('nonexistent')).toBeNull();
  });
});
