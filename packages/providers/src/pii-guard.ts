import type Anthropic from '@anthropic-ai/sdk';

export type PiiCheckResult = { ok: true } | { ok: false; reason: string };

/**
 * T0.4/D6 (founder-approved, 20 Dec): a minimal hook point, not the full
 * guard - T7.3 builds the real pseudonymisation + roster-name scrubber
 * (FR-IDC-04) and either extends or replaces this. Ships with:
 * - a basic Indian mobile number regex (phone numbers are structurally
 *   detectable without any roster data)
 * - an empty, injectable roster-name checker (blocks nothing by default -
 *   T7.3 supplies the real one)
 */
export interface PiiGuard {
  check(messages: Anthropic.Messages.MessageParam[]): PiiCheckResult;
}

/** Optional +91 prefix, then a 10-digit number starting 6-9 (the valid Indian mobile prefix range), with an optional single space/hyphen before any digit (covers contiguous, 5+5, and 3-3-4 groupings). */
const INDIAN_MOBILE_PATTERN = /(?:\+?91[\s-]?)?[6-9](?:[\s-]?\d){9}\b/;

/**
 * T10.1/D1 gateway obligation: scans `tool_use.input` and `tool_result.content`
 * too, not just plain text blocks - a tool call's arguments or a tool's
 * result can carry student text just as easily as a chat message can.
 */
function extractBlockText(block: unknown): string {
  if (block === null || typeof block !== 'object') return '';
  const b = block as Record<string, unknown>;
  if (typeof b.text === 'string') return b.text;
  if (b.type === 'tool_use') return JSON.stringify(b.input ?? '');
  if (b.type === 'tool_result') {
    if (typeof b.content === 'string') return b.content;
    if (Array.isArray(b.content)) return b.content.map(extractBlockText).join(' ');
    return '';
  }
  return '';
}

function extractText(messages: Anthropic.Messages.MessageParam[]): string {
  return messages
    .map((m) => {
      if (typeof m.content === 'string') return m.content;
      return (m.content ?? []).map(extractBlockText).join(' ');
    })
    .join(' ');
}

export function createDefaultPiiGuard(rosterNames: string[] = []): PiiGuard {
  return {
    check(messages) {
      const text = extractText(messages);
      if (INDIAN_MOBILE_PATTERN.test(text)) {
        return { ok: false, reason: 'message text matches an Indian mobile number pattern' };
      }
      for (const name of rosterNames) {
        if (name.trim() !== '' && text.includes(name)) {
          return { ok: false, reason: 'message text matches a roster name' };
        }
      }
      return { ok: true };
    },
  };
}
