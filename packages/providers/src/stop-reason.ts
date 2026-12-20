import type { LlmResult } from './llm.js';

/**
 * Checked before any content is read (PRD §8.3). Returns `null` to mean
 * "proceed, content is safe to use"; otherwise the typed failure the caller
 * returns directly - content is never read for a `refusal` or `max_tokens`
 * stop reason, so no truncated/refused text is ever passed on as data.
 */
export function checkStopReason(stopReason: string | null): LlmResult<never> | null {
  if (stopReason === 'refusal') {
    return { ok: false, kind: 'refusal', message: 'the model refused to answer' };
  }
  if (stopReason === 'max_tokens') {
    return { ok: false, kind: 'max_tokens', message: 'the response was truncated at max_tokens' };
  }
  return null;
}
