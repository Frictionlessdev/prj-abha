import type { z } from 'zod';
import { toOutputFormatSchema } from '@abha/contracts';
import type { LlmToolDef } from '@abha/providers';
import type { AgentRunContext, AgentTool, AgentToolAccess } from './types.js';

const TOOL_NAME_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * Identifier field names scoped binding must supply, never a tool argument
 * (rule 12; PRD §8.7: "must not contain student IDs"). Matched against
 * every property name at every depth of a tool's input schema - this is
 * the mechanism AC2's static test exercises.
 */
const FORBIDDEN_FIELD_PATTERN = /student|pseudo|school|tenant|section|user[-_]?id|roll/i;

/**
 * T10.2/D5: rule 12 also names `date` as scoped-binding-only ("pseudo_id,
 * section and date from the run context"), and this file's own `AgentTool`
 * doc comment already promised it ("must not contain student/tenant/
 * section/date identifiers") - but no pattern ever actually checked for it
 * until now. Deliberately case-sensitive and anchored to a camelCase/
 * snake_case word boundary (exact "date", or "...Date"/"..._date" at the
 * end of a field name) rather than a bare case-insensitive substring: a
 * naive `/date/i` would also reject ordinary words like "update",
 * "validate" or "candidate", which all end in the literal substring
 * "date" too.
 */
const FORBIDDEN_DATE_FIELD_PATTERN = /^date$|[a-z0-9]Date$|_date$/;

/**
 * Walks a JSON Schema (objects, arrays, anyOf/oneOf/allOf) recursively and
 * returns the dotted path of every property name matching the forbidden
 * pattern. Operates on JSON Schema rather than zod's own internals - much
 * simpler to walk generically, and `toOutputFormatSchema` already gives us
 * a sanitized JSON Schema for free.
 */
export function findForbiddenArgs(jsonSchema: unknown, path = ''): string[] {
  const found: string[] = [];

  function walk(node: unknown, currentPath: string): void {
    if (node === null || typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;

    if (obj.properties && typeof obj.properties === 'object') {
      for (const [key, value] of Object.entries(obj.properties as Record<string, unknown>)) {
        const fieldPath = currentPath ? `${currentPath}.${key}` : key;
        if (FORBIDDEN_FIELD_PATTERN.test(key) || FORBIDDEN_DATE_FIELD_PATTERN.test(key)) found.push(fieldPath);
        walk(value, fieldPath);
      }
    }
    if (obj.items !== undefined) walk(obj.items, `${currentPath}[]`);
    for (const key of ['anyOf', 'oneOf', 'allOf'] as const) {
      const branch = obj[key];
      if (Array.isArray(branch)) {
        for (const sub of branch) walk(sub, currentPath);
      }
    }
  }

  walk(jsonSchema, path);
  return found;
}

export interface DefineToolOptions<I, O> {
  name: string;
  description: string;
  input: z.ZodType<I>;
  access: AgentToolAccess;
  run(input: I, ctx: AgentRunContext): Promise<O>;
}

/**
 * Validates and constructs one `AgentTool`. Throws at definition time (not
 * at call time) if the tool's own input schema contains a forbidden
 * identifier field - a tool that could never pass AC2 should never be
 * constructible in the first place, not just fail a separate test.
 */
export function defineTool<I, O>(opts: DefineToolOptions<I, O>): AgentTool<I, O> {
  if (!TOOL_NAME_PATTERN.test(opts.name)) {
    throw new Error(`defineTool: "${opts.name}" is not a valid tool name (/^[a-zA-Z0-9_-]{1,64}$/)`);
  }

  const jsonSchema = toOutputFormatSchema(opts.input);
  const forbidden = findForbiddenArgs(jsonSchema);
  if (forbidden.length > 0) {
    throw new Error(
      `defineTool: "${opts.name}" input schema contains forbidden identifier field(s): ${forbidden.join(', ')} - ` +
        'scoped binding supplies these from AgentRunContext, never a model-supplied argument (rule 12)',
    );
  }

  return { name: opts.name, description: opts.description, input: opts.input, access: opts.access, run: opts.run };
}

/** Converts an `AgentTool`'s zod input schema into the `LlmToolDef` shape `packages/providers` needs on the wire. */
export function toLlmToolDef(tool: AgentTool<unknown, unknown>): LlmToolDef {
  return {
    name: tool.name,
    description: tool.description,
    inputSchema: toOutputFormatSchema(tool.input),
  };
}

/** Looks a tool up by name within one agent's own `spec.tools` - the allow-list itself, not a separate global registry (PRD §6A.5 item 1). */
export function findTool(tools: AgentTool<unknown, unknown>[], name: string): AgentTool<unknown, unknown> | undefined {
  return tools.find((t) => t.name === name);
}
