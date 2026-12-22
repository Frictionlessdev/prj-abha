import { describe, expect, it } from 'vitest';
import { findForbiddenArgs } from '@abha/agents';
import { toOutputFormatSchema } from '@abha/contracts';
import type { Db } from '@abha/db';
import { createSharedTools } from './registry.js';

/**
 * AC2 (extended from T10.1's own static test, per the approved plan):
 * none of this task's 7 shared tools may take a tenant/school/section/
 * student/pseudo-ID or date argument - scoped binding supplies all of
 * these from `AgentRunContext`. `defineTool()` already throws at
 * definition time if a tool fails this (so `createSharedTools` itself
 * would have thrown already if any did) - this test is the explicit,
 * named proof the Done-when check asks for, run over every tool actually
 * exported, not just each file's own definition-time check in isolation.
 */
describe('createSharedTools - AC2 static check', () => {
  const tools = createSharedTools(undefined as unknown as Db);

  it('builds exactly the 7 tools this task scopes (list_concepts, search_glossary, search_ncert, get_transcript_window, get_pacing, get_section_mastery, get_lesson_coverage)', () => {
    expect(tools.map((t) => t.name).sort()).toEqual(
      [
        'get_lesson_coverage',
        'get_pacing',
        'get_section_mastery',
        'get_transcript_window',
        'list_concepts',
        'search_glossary',
        'search_ncert',
      ].sort(),
    );
  });

  it.each(tools.map((t) => [t.name, t] as const))('%s: no forbidden identifier in its input schema', (_name, tool) => {
    expect(findForbiddenArgs(toOutputFormatSchema(tool.input))).toEqual([]);
  });

  it('every tool is read-only (access: "read") - none of these writes anything', () => {
    for (const tool of tools) {
      expect(tool.access).toBe('read');
    }
  });
});
