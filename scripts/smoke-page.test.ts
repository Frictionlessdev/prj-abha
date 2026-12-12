import { describe, expect, it, beforeEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { checkPostgres, checkS3, renderHealthPage, type ComponentHealth } from './smoke-page.js';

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
});
