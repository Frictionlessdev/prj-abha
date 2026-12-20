import type { z } from 'zod';

export type ValidateResult<T> = { ok: true; data: T } | { ok: false; message: string };

/**
 * Parses the model's raw text output (expected JSON, per `output_config.format`)
 * against the caller's zod schema. A parse or validation failure returns
 * `schema_invalid` - never partially-valid data under `ok: true`.
 */
export function validateOutput<T>(rawText: string, schema: z.ZodType<T>): ValidateResult<T> {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch (err) {
    return { ok: false, message: `model output was not valid JSON: ${(err as Error).message}` };
  }

  const result = schema.safeParse(parsedJson);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');
    return { ok: false, message: `model output failed schema validation: ${issues}` };
  }
  return { ok: true, data: result.data };
}
