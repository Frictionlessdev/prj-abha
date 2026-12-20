import { describe, expect, it } from 'vitest';
import { checkDevanagari } from './devanagari.js';

describe('checkDevanagari', () => {
  it('accepts well-formed Devanagari text', () => {
    expect(checkDevanagari('विज्ञान').wellFormed).toBe(true);
    expect(checkDevanagari('प्रकाश संश्लेषण').wellFormed).toBe(true);
    expect(checkDevanagari('द्रव्य की कणीय प्रकृति').wellFormed).toBe(true);
  });

  it('rejects empty or whitespace-only text', () => {
    expect(checkDevanagari('').wellFormed).toBe(false);
    expect(checkDevanagari('   ').wellFormed).toBe(false);
  });

  it('rejects text with a dangling combining mark at the start of a word', () => {
    // Real corruption observed on the NCERT Hindi PDFs (hhcu101.pdf chapter 1 title).
    const result = checkDevanagari('विज्ञान के अन् िेषी संसञार');
    expect(result.wellFormed).toBe(false);
    expect(result.reason).toMatch(/combining mark/);
  });

  it('rejects text with two stacked vowel signs and no consonant between them', () => {
    // Real corruption observed on hhcu107.pdf chapter 7's title extraction.
    const result = checkDevanagari('द्रव्य कीी कीणीीय प्र कीृ ति');
    expect(result.wellFormed).toBe(false);
    expect(result.reason).toMatch(/vowel sign/);
  });

  it('rejects a virama not forming a valid conjunct', () => {
    expect(checkDevanagari('विज्ञान ् है').wellFormed).toBe(false);
  });

  it('rejects text outside the Devanagari Unicode block', () => {
    expect(checkDevanagari('hello world').wellFormed).toBe(false);
  });
});
