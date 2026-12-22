import { describe, expect, it } from 'vitest';
import { buildNcertQuery, SEARCH_NCERT_INPUT } from './search-ncert.js';

/** Collects only the literal SQL text drizzle will send - never the bound parameter values, which travel as separate, non-`StringChunk` entries. */
function literalSqlText(sqlObj: { queryChunks: unknown[] }): string {
  let out = '';
  for (const chunk of sqlObj.queryChunks) {
    const c = chunk as { constructor: { name: string }; value?: unknown[]; queryChunks?: unknown[] };
    if (c.constructor.name === 'StringChunk' && Array.isArray(c.value)) {
      out += c.value.join('');
    } else if (c.queryChunks) {
      out += literalSqlText(c as { queryChunks: unknown[] });
    }
  }
  return out;
}

describe('buildNcertQuery', () => {
  it('a SQL-injection-shaped query string never appears in the literal SQL text - it only ever travels as a bound parameter', () => {
    const malicious = "'; DROP TABLE content_chunk; --";
    const { where } = buildNcertQuery(malicious);
    expect(literalSqlText(where as { queryChunks: unknown[] })).not.toContain(malicious);
    expect(literalSqlText(where as { queryChunks: unknown[] })).not.toContain('DROP TABLE');
  });

  it('builds a tsquery condition with no concept filter when conceptIds is omitted', () => {
    const { where } = buildNcertQuery('photosynthesis');
    const text = literalSqlText(where as { queryChunks: unknown[] });
    expect(text).toContain('@@');
    expect(text).toContain("websearch_to_tsquery('simple',");
    expect(text).not.toContain('&&');
  });

  it('adds a concept-overlap filter when conceptIds is given', () => {
    const { where } = buildNcertQuery('photosynthesis', ['CBSE8.SCI.CH01.C01']);
    const text = literalSqlText(where as { queryChunks: unknown[] });
    expect(text).toContain('&&');
  });

  it('empty query string is still a well-formed, parameterised query, not an error', () => {
    expect(() => buildNcertQuery('')).not.toThrow();
  });
});

describe('SEARCH_NCERT_INPUT', () => {
  it('rejects an empty query string at the schema level', () => {
    expect(SEARCH_NCERT_INPUT.safeParse({ query: '' }).success).toBe(false);
  });

  it('rejects a query string over the length cap', () => {
    expect(SEARCH_NCERT_INPUT.safeParse({ query: 'x'.repeat(201) }).success).toBe(false);
  });

  it('rejects more than 20 conceptIds', () => {
    expect(SEARCH_NCERT_INPUT.safeParse({ query: 'x', conceptIds: Array.from({ length: 21 }, () => 'CBSE8.SCI.CH01.C01') }).success).toBe(false);
  });

  it('rejects extra keys (strict)', () => {
    expect(SEARCH_NCERT_INPUT.safeParse({ query: 'x', extra: 1 }).success).toBe(false);
  });
});
