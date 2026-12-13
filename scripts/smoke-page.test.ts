import { describe, expect, it, beforeEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { checkPostgres, checkS3, getDbState, renderHealthPage, type ComponentHealth, type DbState } from './smoke-page.js';

describe('checkPostgres', () => {
  it('reports ok when the query succeeds', async () => {
    const client = {
      query: async () => ({ rows: [{ '?column?': 1 }], command: 'SELECT', rowCount: 1, oid: 0, fields: [] }),
    };
    expect(await checkPostgres(client)).toEqual({
      name: 'Postgres',
      ok: true,
      detail: 'connected, SELECT 1 succeeded',
    });
  });

  it('reports not ok with the error message when the query fails', async () => {
    const client = { query: async () => Promise.reject(new Error('connection terminated')) };
    const result = await checkPostgres(client);
    expect(result.ok).toBe(false);
    expect(result.detail).toBe('connection terminated');
  });
});

describe('checkS3', () => {
  const s3Mock = mockClient(S3Client);

  beforeEach(() => {
    s3Mock.reset();
  });

  it('reports ok when HeadBucket succeeds', async () => {
    s3Mock.on(HeadBucketCommand).resolves({});
    const client = new S3Client({ region: 'ap-south-1' });
    const result = await checkS3(client, 'prj-abha-s3-dev');
    expect(result).toEqual({ name: 'S3', ok: true, detail: 's3://prj-abha-s3-dev reachable' });
  });

  it('reports not ok with the error message when HeadBucket fails', async () => {
    s3Mock.on(HeadBucketCommand).rejects(new Error('Forbidden'));
    const client = new S3Client({ region: 'ap-south-1' });
    const result = await checkS3(client, 'prj-abha-s3-dev');
    expect(result).toEqual({ name: 'S3', ok: false, detail: 'Forbidden' });
  });
});

describe('getDbState', () => {
  it('lists every public table with its row count', async () => {
    const calls: string[] = [];
    const client = {
      query: async (sql: string) => {
        calls.push(sql);
        if (sql.includes('information_schema.tables')) {
          return { rows: [{ table_name: 'school' }, { table_name: 'student' }] };
        }
        if (sql.includes('"school"')) return { rows: [{ n: '1' }] };
        if (sql.includes('"student"')) return { rows: [{ n: '0' }] };
        throw new Error(`unexpected query: ${sql}`);
      },
    };

    const state = await getDbState(client as unknown as Parameters<typeof getDbState>[0]);

    expect(state).toEqual({
      tableCount: 2,
      tables: [
        { name: 'school', rowCount: 1 },
        { name: 'student', rowCount: 0 },
      ],
    });
    expect(calls).toHaveLength(3);
  });

  it('quotes table identifiers so a query cannot be injected via a table name', async () => {
    const queried: string[] = [];
    const client = {
      query: async (sql: string) => {
        queried.push(sql);
        if (sql.includes('information_schema.tables')) {
          return { rows: [{ table_name: 'weird"name' }] };
        }
        return { rows: [{ n: '0' }] };
      },
    };
    await getDbState(client as unknown as Parameters<typeof getDbState>[0]);
    expect(queried[1]).toContain('"weird""name"');
  });
});

describe('renderHealthPage', () => {
  it('shows OK in green-ish styling for a healthy component', () => {
    const results: ComponentHealth[] = [{ name: 'Postgres', ok: true, detail: 'connected' }];
    const html = renderHealthPage(results);
    expect(html).toContain('Postgres');
    expect(html).toContain('OK');
    expect(html).toContain('color:green');
    expect(html).not.toContain('FAIL');
  });

  it('shows FAIL in red-ish styling for an unhealthy component', () => {
    const results: ComponentHealth[] = [{ name: 'S3', ok: false, detail: 'Forbidden' }];
    const html = renderHealthPage(results);
    expect(html).toContain('FAIL');
    expect(html).toContain('color:red');
  });

  it('escapes HTML special characters in the detail column', () => {
    const results: ComponentHealth[] = [
      { name: 'Postgres', ok: false, detail: '<script>alert(1)</script> & "quoted"' },
    ];
    const html = renderHealthPage(results);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&amp;');
    expect(html).toContain('&quot;quoted&quot;');
  });

  it('renders one row per component, in order', () => {
    const results: ComponentHealth[] = [
      { name: 'Postgres', ok: true, detail: 'connected' },
      { name: 'S3', ok: false, detail: 'Forbidden' },
    ];
    const html = renderHealthPage(results);
    expect(html.indexOf('Postgres')).toBeLessThan(html.indexOf('S3'));
  });

  it('renders the table count and a row per table when dbState is given', () => {
    const dbState: DbState = {
      tableCount: 2,
      tables: [
        { name: 'school', rowCount: 1 },
        { name: 'student', rowCount: 0 },
      ],
    };
    const html = renderHealthPage([{ name: 'Postgres', ok: true, detail: 'connected' }], dbState);
    expect(html).toContain('2 tables');
    expect(html).toContain('school');
    expect(html).toContain('student');
    expect(html).not.toContain('Unavailable');
  });

  it('shows the unavailable message with its reason when dbState is omitted', () => {
    const html = renderHealthPage(
      [{ name: 'Postgres', ok: false, detail: 'connection refused' }],
      undefined,
      'Postgres is not reachable',
    );
    expect(html).toContain('Database state');
    expect(html).toContain('Unavailable: Postgres is not reachable');
  });

  it('escapes table names in the database-state section', () => {
    const dbState: DbState = { tableCount: 1, tables: [{ name: '<script>', rowCount: 0 }] };
    const html = renderHealthPage([], dbState);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
