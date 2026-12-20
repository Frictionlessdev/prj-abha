import type { AgentRunContext } from './types.js';

export interface CreateRunContextOptions {
  schoolId: string;
  sectionId: string;
  date: string;
  pseudoId?: string;
  trigger: { kind: 'job' | 'turn'; ref: string };
}

/**
 * Builds the one `AgentRunContext` a run uses throughout, frozen so it
 * cannot be mutated after construction. Model arguments can never override
 * scope - not because this module strips anything from them, but because
 * `defineTool`'s forbidden-identifier check (registry.ts) means a tool's
 * input schema can never legitimately accept a scope-shaped field in the
 * first place, and `toOutputFormatSchema` forces `additionalProperties:
 * false` on every object, so an extra one the model invents is rejected by
 * schema validation before it ever reaches a tool's `run()`.
 */
export function createRunContext(opts: CreateRunContextOptions): Readonly<AgentRunContext> {
  return Object.freeze({
    schoolId: opts.schoolId,
    sectionId: opts.sectionId,
    date: opts.date,
    pseudoId: opts.pseudoId,
    trigger: Object.freeze({ ...opts.trigger }),
  });
}
