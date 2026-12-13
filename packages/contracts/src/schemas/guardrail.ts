import { z } from 'zod';

/** PRD §8.6 - the guardrail's verdict on a tutor turn (FR-TUT-05). Exported to JSON Schema. */
export const GuardrailVerdict = z.object({
  intent: z.enum([
    'learning',
    'direct_answer_request',
    'homework_paste',
    'off_topic',
    'unsafe',
    'personal_data',
  ]),
  matchedHomeworkIds: z.array(z.string()),
  confidence: z.number(),
  action: z.enum(['allow', 'hint_mode', 'redirect', 'fixed_safety_response']),
});

export type GuardrailVerdict = z.infer<typeof GuardrailVerdict>;
