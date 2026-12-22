export interface GlossaryMatch {
  term: string;
  definition: string;
}

export interface GlossarySearchResult {
  matches: GlossaryMatch[];
  note?: string;
}

export interface GlossarySource {
  search(term: string): Promise<GlossarySearchResult>;
}

/**
 * T10.2/D2: T1.2 (glossary generation) hasn't run yet, so there is no real
 * glossary data to query. This default source always returns an empty
 * result with an explanatory note rather than throwing or faking data -
 * T1.2 later provides a real, table-backed `GlossarySource` that swaps in
 * without changing `search_glossary`'s tool shape at all.
 */
export const stubGlossarySource: GlossarySource = {
  async search(_term: string): Promise<GlossarySearchResult> {
    return { matches: [], note: 'glossary not yet available' };
  },
};
