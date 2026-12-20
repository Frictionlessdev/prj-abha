/**
 * T0.4/D1: server-side fallbacks (`fallbacks: 'default'` + the
 * `server-side-fallback-2026-07-01` beta on Sonnet/Opus) are unverified on
 * our account - default OFF until T0.8's Day-1 provider check confirms
 * they work. Flip this, don't hardcode `true` at a call site.
 */
export const LLM_FALLBACKS_ENABLED = false;

/**
 * T0.4/D3 (OQ-02, open): there is no India/APAC `inference_geo` option from
 * Anthropic yet - only 'global' (default) or 'us'. Explicit here so the
 * choice is never an implicit SDK default. Revisit when a better option
 * ships.
 */
export const INFERENCE_GEO = 'global';
