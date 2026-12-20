/**
 * Validates that a string is well-formed Devanagari Unicode, as a guard
 * against legacy/custom-encoded fonts that pdfjs-dist decodes into glyph
 * sequences that look like Devanagari but aren't - confirmed on the real
 * Hindi "Jigyasa" PDFs (hhcu101/103/107.pdf all produce malformed output,
 * e.g. stray virama/matra combinations that don't form valid conjuncts).
 *
 * This is a syntactic check, not a semantic/dictionary one: it can't tell
 * "correct Hindi" from "nonsense Hindi", only "well-formed Unicode
 * Devanagari" from "glyph soup". That's the right bar here - we want to
 * fail loudly on exactly the corruption observed, not silently accept it.
 */

const DEVANAGARI_RANGE = /^[ऀ-ॿ\s।॥.,:;!?()'"–—-]*$/;
/** A vowel sign (matra) or virama must always be preceded by a consonant/independent vowel. */
const DANGLING_COMBINING_MARK = /(^|[\s।॥])[ऀ-ःऺ-ॏ॑-ॗॢॣ]/u;
/** Two viramas in a row, or a virama directly followed by whitespace, never occurs in valid text. */
const BROKEN_CONJUNCT = /्(्|\s|$)/u;
/** Two dependent vowel signs (matras) back to back - a syllable has at most one. */
const STACKED_VOWEL_SIGNS = /[ा-ौॕ-ॗॢॣ]{2,}/u;

export interface DevanagariCheck {
  wellFormed: boolean;
  reason?: string;
}

export function checkDevanagari(text: string): DevanagariCheck {
  const trimmed = text.trim();
  if (trimmed === '') return { wellFormed: false, reason: 'empty' };
  if (!DEVANAGARI_RANGE.test(trimmed)) {
    return { wellFormed: false, reason: 'contains characters outside the Devanagari Unicode block' };
  }
  if (DANGLING_COMBINING_MARK.test(trimmed)) {
    return { wellFormed: false, reason: 'combining mark with no preceding base character' };
  }
  if (BROKEN_CONJUNCT.test(trimmed)) {
    return { wellFormed: false, reason: 'virama not forming a valid conjunct' };
  }
  if (STACKED_VOWEL_SIGNS.test(trimmed)) {
    return { wellFormed: false, reason: 'two vowel signs with no consonant between them' };
  }
  return { wellFormed: true };
}
