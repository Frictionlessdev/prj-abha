/**
 * `pnpm smoke` - trivial local-only HTTP page showing component health
 * (Postgres + S3) so the dev container's wiring is visually confirmable in a
 * browser. Ad-hoc founder-requested spike, not tied to any Sprint 1 task ID -
 * safe to delete once apps/web exists and has its own health check.
 */
import { createServer } from 'node:http';
import { Client } from 'pg';
import { HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';

export interface ComponentHealth {
  name: string;
  ok: boolean;
  detail: string;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** Pure: given an already-connected client, confirm the DB actually answers. */
export async function checkPostgres(client: Pick<Client, 'query'>): Promise<ComponentHealth> {
  try {
    await client.query('SELECT 1');
    return { name: 'Postgres', ok: true, detail: 'connected, SELECT 1 succeeded' };
  } catch (err) {
    return { name: 'Postgres', ok: false, detail: errorMessage(err) };
  }
}

/** Pure: HeadBucket is a cheap, non-mutating reachability + auth check. */
export async function checkS3(client: Pick<S3Client, 'send'>, bucket: string): Promise<ComponentHealth> {
  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    return { name: 'S3', ok: true, detail: `s3://${bucket} reachable` };
  } catch (err) {
    return { name: 'S3', ok: false, detail: errorMessage(err) };
  }
}

export interface TableState {
  name: string;
  rowCount: number;
}

export interface DbState {
  tableCount: number;
  tables: TableState[];
}

/** Double-quotes a Postgres identifier, escaping embedded quotes. */
function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

/**
 * Connects as whatever DATABASE_URL's role is (the compose superuser, here)
 * - deliberately bypasses RLS, since this is an ops/debug view of total
 * row counts, not a scoped app session.
 */
export async function getDbState(client: Pick<Client, 'query'>): Promise<DbState> {
  const { rows: tableRows } = await client.query(
    "select table_name from information_schema.tables " +
      "where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name",
  );
  const tables: TableState[] = [];
  for (const row of tableRows as { table_name: string }[]) {
    const { rows: countRows } = await client.query(`select count(*)::text as n from ${quoteIdent(row.table_name)}`);
    tables.push({ name: row.table_name, rowCount: Number((countRows as { n: string }[])[0]?.n ?? 0) });
  }
  return { tableCount: tables.length, tables };
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c);
}

/**
 * Pure: renders the whole page from already-computed health results, plus
 * an optional DB-state table (omitted entirely if Postgres wasn't reachable
 * or the query failed - `dbStateError` carries that explanation instead).
 */
export function renderHealthPage(
  results: ComponentHealth[],
  dbState?: DbState,
  dbStateError?: string,
): string {
  const rows = results
    .map(
      (r) =>
        `    <tr><td>${escapeHtml(r.name)}</td>` +
        `<td style="color:${r.ok ? 'green' : 'red'};font-weight:bold">${r.ok ? 'OK' : 'FAIL'}</td>` +
        `<td>${escapeHtml(r.detail)}</td></tr>`,
    )
    .join('\n');

  let dbSection: string;
  if (dbState) {
    const tableRows = dbState.tables
      .map(
        (t) =>
          `    <tr><td>${escapeHtml(t.name)}</td>` +
          `<td style="text-align:right">${t.rowCount}</td></tr>`,
      )
      .join('\n');
    dbSection = `  <h2>Database state (${dbState.tableCount} tables)</h2>
  <table border="1" cellpadding="6" cellspacing="0">
    <tr><th>Table</th><th>Row count</th></tr>
${tableRows}
  </table>`;
  } else {
    dbSection = `  <h2>Database state</h2>
  <p>Unavailable${dbStateError ? `: ${escapeHtml(dbStateError)}` : ''}.</p>`;
  }

  return `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Abha smoke test</title></head>
<body>
  <h1>Abha dev-container smoke test</h1>
  <p>Ad-hoc health check, not a Sprint 1 deliverable. Reload to re-check.</p>
  <table border="1" cellpadding="6" cellspacing="0">
    <tr><th>Component</th><th>Status</th><th>Detail</th></tr>
${rows}
  </table>
${dbSection}
</body>
</html>
`;
}

const entry = process.argv[1] ?? '';
if (/smoke-page\.(ts|js|mjs|cjs)$/.test(entry)) {
  const port = Number(process.env.SMOKE_PORT ?? 4000);
  const pg = new Client({ connectionString: process.env.DATABASE_URL });
  const s3 = new S3Client({ region: process.env.AWS_REGION });

  void pg.connect().then(() => {
    const server = createServer((_req, res) => {
      void Promise.all([checkPostgres(pg), checkS3(s3, process.env.S3_BUCKET ?? '')]).then(
        async ([pgHealth, s3Health]) => {
          let dbState: DbState | undefined;
          let dbStateError: string | undefined;
          if (pgHealth.ok) {
            try {
              dbState = await getDbState(pg);
            } catch (err) {
              dbStateError = errorMessage(err);
            }
          } else {
            dbStateError = 'Postgres is not reachable';
          }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(renderHealthPage([pgHealth, s3Health], dbState, dbStateError));
        },
      );
    });
    server.listen(port, () => {
      process.stdout.write(`smoke page listening on http://localhost:${port}\n`);
    });
  });
}
