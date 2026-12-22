import { describe, expect, it } from 'vitest';
import { createSearchGlossaryTool } from './search-glossary.js';
import type { GlossarySearchResult, GlossarySource } from './glossary-source.js';

describe('createSearchGlossaryTool', () => {
  it('T10.2/D2: the default stub returns empty matches with an explanatory note (no real glossary data until T1.2)', async () => {
    const tool = createSearchGlossaryTool();
    const result = (await tool.run({ term: 'photosynthesis' }, null as never)) as GlossarySearchResult;
    expect(result).toEqual({ matches: [], note: 'glossary not yet available' });
  });

  it('accepts an injected real source, for when T1.2 provides one', async () => {
    const fakeSource: GlossarySource = {
      async search(term) {
        return { matches: [{ term, definition: 'a fake definition' }] };
      },
    };
    const tool = createSearchGlossaryTool(fakeSource);
    const result = (await tool.run({ term: 'photosynthesis' }, null as never)) as GlossarySearchResult;
    expect(result.matches).toEqual([{ term: 'photosynthesis', definition: 'a fake definition' }]);
  });
});
