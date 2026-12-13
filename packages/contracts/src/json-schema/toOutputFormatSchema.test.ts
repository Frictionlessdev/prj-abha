import { describe, expect, it } from 'vitest';
import { toOutputFormatSchema } from './toOutputFormatSchema.js';
import { STRIPPED_KEYWORDS } from './strippedKeywords.js';
import { OUTPUT_SCHEMAS } from '../schemas/outputSchemas.js';
import { ContextPacket } from '../schemas/context.js';

function collectKeys(node: unknown, keys: Set<string> = new Set()): Set<string> {
  if (Array.isArray(node)) {
    for (const item of node) collectKeys(item, keys);
  } else if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      keys.add(key);
      collectKeys(value, keys);
    }
  }
  return keys;
}

function collectObjectNodes(node: unknown, acc: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(node)) {
    for (const item of node) collectObjectNodes(item, acc);
  } else if (node !== null && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (obj.type === 'object') acc.push(obj);
    for (const value of Object.values(obj)) collectObjectNodes(value, acc);
  }
  return acc;
}

describe('toOutputFormatSchema', () => {
  it.each(Object.entries(OUTPUT_SCHEMAS))('strips every rejected keyword from %s', (_name, schema) => {
    const exported = toOutputFormatSchema(schema);
    const keys = collectKeys(exported);
    for (const keyword of STRIPPED_KEYWORDS) {
      expect(keys.has(keyword), `${keyword} should have been stripped`).toBe(false);
    }
  });

  it.each(Object.entries(OUTPUT_SCHEMAS))(
    'forces additionalProperties: false on every object node (including nested) in %s',
    (_name, schema) => {
      const exported = toOutputFormatSchema(schema);
      const objectNodes = collectObjectNodes(exported);
      expect(objectNodes.length).toBeGreaterThan(0);
      for (const node of objectNodes) {
        expect(node.additionalProperties).toBe(false);
      }
    },
  );

  it('ContextPacket is not in the output-schema registry exported to JSON Schema', () => {
    expect(Object.values(OUTPUT_SCHEMAS)).not.toContain(ContextPacket);
  });
});
