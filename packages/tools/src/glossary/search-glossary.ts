import { defineTool } from '@abha/agents';
import { z } from 'zod';
import { stubGlossarySource, type GlossarySource } from './glossary-source.js';

export const SEARCH_GLOSSARY_INPUT = z.object({ term: z.string().min(1).max(100) }).strict();

/** §6A.3 (A2's tool list): "Matches misheard ASR terms to the glossary." No DB access - this tool never touches withTenant/RLS at all. */
export function createSearchGlossaryTool(source: GlossarySource = stubGlossarySource) {
  return defineTool({
    name: 'search_glossary',
    description: 'Matches a (possibly misheard) term to the curriculum glossary.',
    input: SEARCH_GLOSSARY_INPUT,
    access: 'read',
    async run(input) {
      return source.search(input.term);
    },
  });
}
