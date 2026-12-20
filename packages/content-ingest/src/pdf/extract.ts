import { readFile } from 'node:fs/promises';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

/** One positioned text run as pdfjs-dist reports it, trimmed to what layout.ts needs. */
export interface RawTextItem {
  str: string;
  /** Font size in PDF points - `transform[0]` for unrotated text. */
  fontSize: number;
  /** Baseline x in PDF points (origin bottom-left of the page). */
  x: number;
  /** Baseline y in PDF points (origin bottom-left of the page) - larger is higher on the page. */
  y: number;
  /** Rendered width in PDF points - used by layout.ts to detect word gaps. */
  width: number;
  hasEOL: boolean;
}

export interface RawPage {
  pageNumber: number;
  /** Page height in points - callers need this to flip y into a top-down margin band check. */
  height: number;
  items: RawTextItem[];
}

export interface RawDocument {
  numPages: number;
  pages: RawPage[];
}

/**
 * Thin wrapper around pdfjs-dist's text extraction. No layout interpretation
 * here (reading order, headings, headers/footers) - that's layout.ts, kept
 * separate so it can be unit-tested against synthetic RawPage fixtures
 * without going through a real PDF.
 */
export async function extractPdf(filePath: string): Promise<RawDocument> {
  const data = new Uint8Array(await readFile(filePath));
  const doc = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;

  const pages: RawPage[] = [];
  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();

    const items: RawTextItem[] = [];
    for (const item of content.items) {
      if (!('str' in item) || !('transform' in item)) continue;
      if (item.str === '') continue;
      const fontSize = Math.abs(item.transform[0]);
      items.push({
        str: item.str,
        fontSize,
        x: item.transform[4],
        y: item.transform[5],
        width: typeof item.width === 'number' ? item.width : item.str.length * fontSize * 0.5,
        hasEOL: Boolean(item.hasEOL),
      });
    }

    pages.push({ pageNumber, height: viewport.height, items });
  }

  return { numPages: doc.numPages, pages };
}
