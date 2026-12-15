import { describe, expect, it } from 'vitest';
import { MODEL_IDS, OFFLINE_ONLY_TIERS, resolveModelId } from './models.js';

describe('MODEL_IDS', () => {
  it('has exactly 3 model IDs, one per tier', () => {
    expect(Object.keys(MODEL_IDS).sort()).toEqual(['mid', 'offline', 'small']);
  });

  it('none of them carry a date suffix', () => {
    for (const id of Object.values(MODEL_IDS)) {
      expect(id).toMatch(/^claude-(haiku|sonnet|opus)-5-5$/);
    }
  });

  it('resolveModelId maps each tier to the right ID', () => {
    expect(resolveModelId('small')).toBe('claude-haiku-5-5');
    expect(resolveModelId('mid')).toBe('claude-sonnet-5-5');
    expect(resolveModelId('offline')).toBe('claude-opus-5-5');
  });

  it('offline is the only offline-only tier - never resolved for a student turn', () => {
    expect(OFFLINE_ONLY_TIERS).toEqual(['offline']);
    expect(OFFLINE_ONLY_TIERS).not.toContain('small');
    expect(OFFLINE_ONLY_TIERS).not.toContain('mid');
  });
});
