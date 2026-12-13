import { describe, expect, it } from 'vitest';
import { RevisionPlan } from './plan.js';
import { invalidRevisionPlanFixtures, validRevisionPlanFixture } from '../fixtures/plan.js';

describe('RevisionPlan', () => {
  it('parses the valid fixture', () => {
    expect(RevisionPlan.parse(validRevisionPlanFixture)).toEqual(validRevisionPlanFixture);
  });

  it.each(Object.entries(invalidRevisionPlanFixtures))('rejects %s', (_name, fixture) => {
    expect(() => RevisionPlan.parse(fixture)).toThrow();
  });
});
