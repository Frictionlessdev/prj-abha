import { describe, expect, it } from 'vitest';
import { chunkDocument } from './chunker.js';
import type { RawPage, RawTextItem } from '../pdf/extract.js';

function words(n: number, label = 'word'): string {
  return Array.from({ length: n }, (_, i) => `${label}${i}`).join(' ');
}

function item(str: string, overrides: Partial<RawTextItem> = {}): RawTextItem {
  return { str, fontSize: 12, x: 0, y: 0, width: str.length * 6, hasEOL: false, ...overrides };
}

function heading(text: string, y: number): RawTextItem {
  return item(text, { fontSize: 16.3, y, x: 0 });
}

function body(text: string, y: number): RawTextItem {
  return item(text, { fontSize: 12, y, x: 0 });
}

const PAGE_HEIGHT = 800;

function page(items: RawTextItem[], pageNumber = 1): RawPage {
  return { pageNumber, height: PAGE_HEIGHT, items };
}

describe('chunkDocument', () => {
  it('starts a new chunk at a numbered section heading once the prior chunk has enough words', () => {
    const pages = [
      page([
        heading('1.1 First Section', 700),
        body(words(60), 650),
        heading('1.2 Second Section', 600),
        body(words(60), 550),
      ]),
    ];
    const chunks = chunkDocument(pages);
    expect(chunks).toHaveLength(2);
    expect(chunks[0]?.sectionTitle).toBe('1.1 First Section');
    expect(chunks[1]?.sectionTitle).toBe('1.2 Second Section');
  });

  it('merges a short numbered heading into the next chunk rather than leaving a near-empty row', () => {
    const pages = [
      page([
        heading('1.1 First Section', 700),
        body(words(10), 650), // well under MIN_CHUNK_WORDS
        heading('1.2 Second Section', 600),
        body(words(60), 550),
      ]),
    ];
    const chunks = chunkDocument(pages);
    expect(chunks).toHaveLength(1);
    // Last-heading-wins for a merged chunk - documented, accepted tradeoff.
    expect(chunks[0]?.sectionTitle).toBe('1.2 Second Section');
    expect(chunks[0]?.text).toContain('1.1 First Section');
  });

  it('does not treat a non-numbered heading-sized callout as a section boundary', () => {
    const pages = [
      page([
        heading('1.1 Real Section', 700),
        body(words(60), 650),
        item('Think like a scientist', { fontSize: 15, y: 600, x: 0 }), // callout, not numbered
        body(words(60), 550),
      ]),
    ];
    const chunks = chunkDocument(pages);
    // Single chunk: the callout never updates sectionTitle or forces a flush.
    expect(chunks).toHaveLength(1);
    expect(chunks[0]?.sectionTitle).toBe('1.1 Real Section');
    expect(chunks[0]?.text).toContain('Think like a scientist');
  });

  it('merges a multi-line wrapped heading into one section title', () => {
    const pages = [
      page([
        heading('1.1 How Much Solute Can a Fixed Amount of', 700),
        heading('Solvent Dissolve?', 680),
        body(words(60), 650),
      ]),
    ];
    const chunks = chunkDocument(pages);
    expect(chunks[0]?.sectionTitle).toBe('1.1 How Much Solute Can a Fixed Amount of Solvent Dissolve?');
  });

  it('force-flushes once word count passes the target max even with no new heading', () => {
    // Modeled as several wrapped lines (like a real paragraph), not one giant
    // line - the chunker only checks its word budget at block boundaries.
    const bodyLines = Array.from({ length: 12 }, (_, i) => body(words(50), 700 - i * 20));
    const pages = [page([heading('1.1 Long Section', 720), ...bodyLines])];
    const chunks = chunkDocument(pages);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.sectionTitle === '1.1 Long Section')).toBe(true);
  });

  it('keeps a detected table intact as a single atomic block within one chunk', () => {
    const pages = [
      page([
        heading('1.1 A Section', 700),
        body(words(60), 650),
        item('Table 1.1: Data', { fontSize: 13, y: 600, x: 0 }),
        item('1.', { y: 580, x: 0 }),
        item('Alice', { y: 580, x: 50 }),
        item('2.', { y: 560, x: 0 }),
        item('Bob', { y: 560, x: 50 }),
        body(words(60), 500),
      ]),
    ];
    const chunks = chunkDocument(pages);
    const tableChunk = chunks.find((c) => c.text.includes('| 1. | Alice |'));
    expect(tableChunk).toBeDefined();
    expect(tableChunk?.text).toContain('| 2. | Bob |');
  });

  it('assigns sequential 0-based ordinals and correct page ranges', () => {
    const pages = [
      page([heading('1.1 Section', 700), body(words(600), 650)], 1),
      page([body(words(10), 700)], 2),
    ];
    const chunks = chunkDocument(pages);
    expect(chunks.map((c) => c.ordinal)).toEqual(chunks.map((_, i) => i));
    expect(chunks.at(-1)?.pageTo).toBe(2);
  });

  it('leaves sectionTitle null for content before any heading', () => {
    const pages = [page([body(words(20), 700)])];
    const chunks = chunkDocument(pages);
    expect(chunks[0]?.sectionTitle).toBeNull();
  });
});
