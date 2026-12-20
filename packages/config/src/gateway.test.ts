import { describe, expect, it } from 'vitest';
import { INFERENCE_GEO, LLM_FALLBACKS_ENABLED } from './gateway.js';

describe('gateway flags', () => {
  it('server-side fallbacks default off (T0.8 not run yet)', () => {
    expect(LLM_FALLBACKS_ENABLED).toBe(false);
  });

  it('inference_geo is explicit, not left to an implicit SDK default', () => {
    expect(INFERENCE_GEO).toBe('global');
  });
});
