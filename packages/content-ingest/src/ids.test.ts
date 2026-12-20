import { describe, expect, it } from 'vitest';
import { chapterId, chunkId, subjectId } from './ids.js';

describe('ids', () => {
  it('derives the same chapter id for identical inputs', () => {
    expect(chapterId('SCI', 3)).toBe(chapterId('SCI', 3));
  });

  it('derives different chapter ids for different chapter numbers', () => {
    expect(chapterId('SCI', 3)).not.toBe(chapterId('SCI', 4));
  });

  it('derives different chapter ids for different subjects', () => {
    expect(chapterId('SCI', 3)).not.toBe(chapterId('MATH', 3));
  });

  it('derives the same chunk id for identical inputs', () => {
    expect(chunkId('SCI', 3, 5)).toBe(chunkId('SCI', 3, 5));
  });

  it('derives different chunk ids for different ordinals', () => {
    expect(chunkId('SCI', 3, 5)).not.toBe(chunkId('SCI', 3, 6));
  });

  it('derives the same subject id for identical inputs', () => {
    expect(subjectId('SCI')).toBe(subjectId('SCI'));
  });

  it('produces well-formed UUIDs', () => {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    expect(chapterId('SCI', 1)).toMatch(uuidPattern);
    expect(chunkId('SCI', 1, 0)).toMatch(uuidPattern);
    expect(subjectId('SCI')).toMatch(uuidPattern);
  });
});
