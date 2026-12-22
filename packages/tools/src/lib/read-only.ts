import { sanitizeUntrusted } from '@abha/agents';
import { withTenant, type Db } from '@abha/db';
import type { AgentRunContext } from '@abha/agents';

/**
 * §6A.5 item 3: oversized tool results are cut down, with a note. A row cap
 * (not a byte cap - the harness's own `truncateToolResult` handles the byte
 * cap on the final wrapped text) keeps any one shared tool from returning
 * an unbounded result set before that byte-level truncation even runs.
 */
const DEFAULT_ROW_CAP = 20;

export interface ReadOnlyResult<T> {
  rows: T[];
  truncated: boolean;
}

/**
 * Every DB-backed shared tool goes through this: always scoped via
 * `withTenant` (rule 12 - tenant comes from context, never a tool
 * argument), always row-capped, and any text field is run through the
 * harness's own untrusted-data sanitiser (FR-AGT-01 AC4) before it can
 * reach a prompt - transcript and NCERT text both flow through here.
 *
 * `list_concepts`/`search_ncert` query global, un-RLS'd content tables
 * (`concept`/`content_chunk` - no `school_id` column, no `FORCE ROW LEVEL
 * SECURITY`, confirmed in `packages/db/src/schema/content.ts`), so the
 * `withTenant` wrap is not strictly load-bearing for them the way it is
 * for every other tool here - kept anyway for one uniform code path
 * instead of two, since it is harmless on a table RLS never filters.
 */
export async function runReadOnly<T>(
  db: Db,
  ctx: AgentRunContext,
  fn: (tx: Db) => Promise<T[]>,
  opts: { rowCap?: number; sanitizeFields?: (row: T) => T } = {},
): Promise<ReadOnlyResult<T>> {
  const rowCap = opts.rowCap ?? DEFAULT_ROW_CAP;
  const rows = await withTenant(db, { schoolId: ctx.schoolId }, fn);
  const truncated = rows.length > rowCap;
  const capped = truncated ? rows.slice(0, rowCap) : rows;
  const sanitized = opts.sanitizeFields ? capped.map(opts.sanitizeFields) : capped;
  return { rows: sanitized, truncated };
}

/** Runs `sanitizeUntrusted` over one string field of every row - the common case for tools returning transcript/NCERT text. */
export function sanitizeTextField<T, K extends keyof T>(row: T, field: K): T {
  const value = row[field];
  if (typeof value !== 'string') return row;
  return { ...row, [field]: sanitizeUntrusted(value) };
}
