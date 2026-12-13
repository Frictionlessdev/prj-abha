import { describe, expect, it } from 'vitest';
import { LessonExtraction } from './extraction.js';
import { invalidLessonExtractionFixtures, validLessonExtractionFixture } from '../fixtures/extraction.js';

describe('LessonExtraction', () => {
  it('parses the valid fixture', () => {
    expect(LessonExtraction.parse(validLessonExtractionFixture)).toEqual(validLessonExtractionFixture);
  });

  it.each(Object.entries(invalidLessonExtractionFixtures))('rejects %s', (_name, fixture) => {
    expect(() => LessonExtraction.parse(fixture)).toThrow();
  });
});
