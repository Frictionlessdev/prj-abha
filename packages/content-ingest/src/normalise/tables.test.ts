import { describe, expect, it } from 'vitest';
import { detectTables } from './tables.js';
import type { RawPage, RawTextItem } from '../pdf/extract.js';

function item(str: string, overrides: Partial<RawTextItem> = {}): RawTextItem {
  return { str, fontSize: 12, x: 0, y: 0, width: str.length * 6, hasEOL: false, ...overrides };
}

const PAGE_HEIGHT = 800;

describe('detectTables', () => {
  it('reconstructs a numbered-row table into a clean Markdown table', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [
        item('Table 1.1: Test results', { fontSize: 13, x: 50, y: 500 }),
        item('S.No.', { x: 0, y: 480 }),
        item('Name', { x: 50, y: 480 }),
        item('Score', { x: 150, y: 480 }),
        item('1.', { x: 0, y: 460 }),
        item('Alice', { x: 50, y: 460 }),
        item('90', { x: 150, y: 460 }),
        item('2.', { x: 0, y: 440 }),
        item('Bob', { x: 50, y: 440 }),
        item('85', { x: 150, y: 440 }),
      ],
    };

    const tables = detectTables(page);
    expect(tables).toHaveLength(1);
    expect(tables[0]?.lowConfidence).toBe(false);
    expect(tables[0]?.markdown).toBe(
      ['| S.No. | Name | Score |', '| --- | --- | --- |', '| 1. | Alice | 90 |', '| 2. | Bob | 85 |'].join('\n'),
    );
  });

  it('flags a table low-confidence when no numbered data row can be found', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [
        item('Table 2.1: Unclear structure', { fontSize: 13, x: 50, y: 500 }),
        item('A', { x: 0, y: 480 }),
        item('B', { x: 100, y: 480 }),
        item('C', { x: 0, y: 460 }),
        item('D', { x: 100, y: 460 }),
      ],
    };

    const tables = detectTables(page);
    expect(tables).toHaveLength(1);
    expect(tables[0]?.lowConfidence).toBe(true);
  });

  it('finds no tables when there is no "Table N.N:" caption on the page', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [item('Just a regular paragraph.', { x: 0, y: 400 })],
    };
    expect(detectTables(page)).toHaveLength(0);
  });

  it('stops the table region at the next heading, not consuming unrelated later content', () => {
    const page: RawPage = {
      pageNumber: 1,
      height: PAGE_HEIGHT,
      items: [
        item('Table 1.1: Test results', { fontSize: 13, x: 50, y: 500 }),
        item('1.', { x: 0, y: 480 }),
        item('Alice', { x: 50, y: 480 }),
        item('9.2 A Later Section', { fontSize: 16.3, x: 0, y: 400 }),
        item('Unrelated body text.', { x: 0, y: 380 }),
      ],
    };
    const tables = detectTables(page);
    expect(tables[0]?.markdown).not.toContain('Unrelated');
  });
});
