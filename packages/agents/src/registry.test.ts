import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { toOutputFormatSchema } from '@abha/contracts';
import { defineTool, findForbiddenArgs, findTool, toLlmToolDef } from './registry.js';

describe('findForbiddenArgs', () => {
  it('finds nothing in a clean schema', () => {
    expect(findForbiddenArgs(toOutputFormatSchema(z.object({ level: z.number() })))).toEqual([]);
  });

  it('finds a forbidden field at the top level', () => {
    expect(findForbiddenArgs(toOutputFormatSchema(z.object({ studentId: z.string() })))).toEqual(['studentId']);
  });

  it('finds a forbidden field nested in an object', () => {
    expect(findForbiddenArgs(toOutputFormatSchema(z.object({ nested: z.object({ pseudoId: z.string() }) })))).toEqual(['nested.pseudoId']);
  });

  it('finds a forbidden field inside an array', () => {
    expect(findForbiddenArgs(toOutputFormatSchema(z.object({ items: z.array(z.object({ userId: z.string() })) })))).toEqual(['items[].userId']);
  });

  it('finds a forbidden field inside a union branch', () => {
    const schema = z.object({ variant: z.union([z.object({ schoolId: z.string() }), z.object({ ok: z.boolean() })]) });
    expect(findForbiddenArgs(toOutputFormatSchema(schema))).toEqual(['variant.schoolId']);
  });

  it('matches tenant/section/roll variants too, not just student/pseudo', () => {
    const schema = z.object({ tenantId: z.string(), sectionId: z.string(), rollNumber: z.string() });
    expect(findForbiddenArgs(toOutputFormatSchema(schema)).sort()).toEqual(['rollNumber', 'sectionId', 'tenantId']);
  });

  it('T10.2/D5: matches a date field - exact, camelCase-suffixed, and snake_case-suffixed', () => {
    const schema = z.object({ date: z.string(), fromDate: z.string(), to_date: z.string() });
    expect(findForbiddenArgs(toOutputFormatSchema(schema)).sort()).toEqual(['date', 'fromDate', 'to_date'].sort());
  });

  it('T10.2/D5: does not false-positive on ordinary words ending in the substring "date"', () => {
    const schema = z.object({ update: z.boolean(), validate: z.boolean(), candidate: z.string() });
    expect(findForbiddenArgs(toOutputFormatSchema(schema))).toEqual([]);
  });
});

describe('defineTool', () => {
  it('constructs a valid tool', () => {
    const tool = defineTool({
      name: 'get_hint',
      description: 'Get a hint',
      input: z.object({ level: z.number() }),
      access: 'read',
      run: async (input) => ({ hint: `level ${input.level}` }),
    });
    expect(tool.name).toBe('get_hint');
  });

  it('rejects an input schema containing a forbidden identifier - AC2 enforced at definition time, not just by a separate test', () => {
    expect(() =>
      defineTool({
        name: 'bad_tool',
        description: 'bad',
        input: z.object({ studentId: z.string() }),
        access: 'read',
        run: async () => ({}),
      }),
    ).toThrow(/forbidden identifier/);
  });

  it('rejects an invalid tool name', () => {
    expect(() =>
      defineTool({ name: 'bad name!', description: 'x', input: z.object({}), access: 'read', run: async () => ({}) }),
    ).toThrow(/not a valid tool name/);
  });
});

describe('toLlmToolDef / findTool', () => {
  it('converts a tool to the wire LlmToolDef shape', () => {
    const tool = defineTool({ name: 'get_hint', description: 'Get a hint', input: z.object({ level: z.number() }), access: 'read', run: async () => ({}) });
    const def = toLlmToolDef(tool);
    expect(def.name).toBe('get_hint');
    expect(def.description).toBe('Get a hint');
    expect(def.inputSchema).toMatchObject({ type: 'object' });
  });

  it('finds a tool by name within a list, and returns undefined for an unknown name', () => {
    const tool = defineTool({ name: 'get_hint', description: 'x', input: z.object({}), access: 'read', run: async () => ({}) });
    expect(findTool([tool], 'get_hint')).toBe(tool);
    expect(findTool([tool], 'unknown')).toBeUndefined();
  });
});
