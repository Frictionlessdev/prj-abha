import { describe, expect, it } from 'vitest';
import { DigestFacts, GradeResult, SectionInsights } from './agent.js';
import { invalidGradeResultFixtures, validGradeResultFixture } from '../fixtures/gradeResult.js';
import { invalidDigestFactsFixtures, validDigestFactsFixture } from '../fixtures/digestFacts.js';
import { invalidSectionInsightsFixtures, validSectionInsightsFixture } from '../fixtures/sectionInsights.js';

describe('GradeResult', () => {
  it('parses the valid fixture', () => {
    expect(GradeResult.parse(validGradeResultFixture)).toEqual(validGradeResultFixture);
  });

  it.each(Object.entries(invalidGradeResultFixtures))('rejects %s', (_name, fixture) => {
    expect(() => GradeResult.parse(fixture)).toThrow();
  });
});

describe('DigestFacts', () => {
  it('parses the valid fixture', () => {
    expect(DigestFacts.parse(validDigestFactsFixture)).toEqual(validDigestFactsFixture);
  });

  it.each(Object.entries(invalidDigestFactsFixtures))('rejects %s', (_name, fixture) => {
    expect(() => DigestFacts.parse(fixture)).toThrow();
  });
});

describe('SectionInsights', () => {
  it('parses the valid fixture', () => {
    expect(SectionInsights.parse(validSectionInsightsFixture)).toEqual(validSectionInsightsFixture);
  });

  it.each(Object.entries(invalidSectionInsightsFixtures))('rejects %s', (_name, fixture) => {
    expect(() => SectionInsights.parse(fixture)).toThrow();
  });
});
