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

/** Pure: renders the whole page from already-computed health results. */
export function renderHealthPage(results: ComponentHealth[]): string {
  const rows = results
    .map(
      (r) =>
        `    <tr><td>${escapeHtml(r.name)}</td>` +
        `<td style="color:${r.ok ? 'green' : 'red'};font-weight:bold">${r.ok ? 'OK' : 'FAIL'}</td>` +
        `<td>${escapeHtml(r.detail)}</td></tr>`,
    )
    .join('\n');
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
        (results) => {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(renderHealthPage(results));
        },
      );
    });
    server.listen(port, () => {
      process.stdout.write(`smoke page listening on http://localhost:${port}\n`);
    });
  });
}
