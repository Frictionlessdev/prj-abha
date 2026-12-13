import { z } from 'zod';
import { STRIPPED_KEYWORDS } from './strippedKeywords.js';

const STRIPPED_SET: ReadonlySet<string> = new Set(STRIPPED_KEYWORDS);

function sanitize(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(sanitize);
  }
  if (node !== null && typeof node === 'object') {
    const input = node as Record<string, unknown>;
    const output: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input)) {
      if (STRIPPED_SET.has(key)) continue;
      output[key] = sanitize(value);
    }
    if (output.type === 'object' && !('additionalProperties' in output)) {
      output.additionalProperties = false;
    }
    return output;
  }
  return node;
}

/**
 * Converts a zod schema (one of the six *output* schemas - never
 * ContextPacket, which is tutor input, not a model output) into a JSON
 * Schema safe to send as `output_config.format`: strips the keywords
 * Claude's structured outputs API rejects (T0.3/D2) and forces
 * `additionalProperties: false` on every object, including nested ones.
 * The original zod schema still enforces every limit at runtime after the
 * response comes back - this exporter only controls what the API sees.
 */
export function toOutputFormatSchema(schema: z.ZodType): Record<string, unknown> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  return sanitize(jsonSchema) as Record<string, unknown>;
}
