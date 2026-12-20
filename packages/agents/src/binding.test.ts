import { describe, expect, it } from 'vitest';
import { createRunContext } from './binding.js';

describe('createRunContext', () => {
  it('builds a context from the given options', () => {
    const ctx = createRunContext({
      schoolId: 'school-1',
      sectionId: 'section-1',
      date: '2026-12-20',
      pseudoId: 'student-1',
      trigger: { kind: 'turn', ref: 'turn-1' },
    });
    expect(ctx).toEqual({
      schoolId: 'school-1',
      sectionId: 'section-1',
      date: '2026-12-20',
      pseudoId: 'student-1',
      trigger: { kind: 'turn', ref: 'turn-1' },
    });
  });

  it('is frozen - cannot be mutated after construction', () => {
    const ctx = createRunContext({ schoolId: 's', sectionId: 'sec', date: 'd', trigger: { kind: 'job', ref: 'r' } });
    expect(Object.isFrozen(ctx)).toBe(true);
    expect(Object.isFrozen(ctx.trigger)).toBe(true);
    expect(() => {
      (ctx as { schoolId: string }).schoolId = 'other-school';
    }).toThrow();
  });

  it('leaves pseudoId unset for section-level (non-student-scoped) agents', () => {
    const ctx = createRunContext({ schoolId: 's', sectionId: 'sec', date: 'd', trigger: { kind: 'job', ref: 'r' } });
    expect(ctx.pseudoId).toBeUndefined();
  });
});
