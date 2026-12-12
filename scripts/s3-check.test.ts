import { describe, expect, it, beforeEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  HEALTHCHECK_PREFIX,
  S3CheckError,
  bytesEqual,
  describeAwsError,
  makeHealthcheckKey,
  readConfig,
  runRoundTrip,
  runS3Check,
  type S3CheckConfig,
} from './s3-check.js';

const GOOD_ENV = {
  AWS_REGION: 'ap-south-1',
  AWS_ACCESS_KEY_ID: 'AKIAFAKEFAKEFAKEFAKE',
  AWS_SECRET_ACCESS_KEY: 'fake-secret-access-key-for-tests-only',
  S3_BUCKET: 'prj-abha-s3-dev',
};
const CONFIG: S3CheckConfig = { region: 'ap-south-1', bucket: 'prj-abha-s3-dev' };

/** Minimal stand-in for the SDK's streaming body. */
function body(bytes: Uint8Array) {
  return { transformToByteArray: () => Promise.resolve(bytes) } as never;
}

function awsError(name: string, message = name): Error {
  const err = new Error(message);
  err.name = name;
  return err;
}

const s3Mock = mockClient(S3Client);

beforeEach(() => {
  s3Mock.reset();
});

/** Records the order of commands actually sent to the mocked client. */
function callOrder(): string[] {
  return s3Mock.calls().map((c) => (c.args[0] as { constructor: { name: string } }).constructor.name);
}

/** Echoes back whatever was put, so the byte compare passes. */
function echoPutIntoGet(): void {
  let stored: Uint8Array = new Uint8Array();
  s3Mock.on(PutObjectCommand).callsFake((input: { Body: Uint8Array }) => {
    stored = input.Body;
    return {};
  });
  s3Mock.on(GetObjectCommand).callsFake(() => ({ Body: body(stored) }));
  s3Mock.on(DeleteObjectCommand).resolves({});
}

describe('readConfig', () => {
  it('accepts a complete ap-south-1 config', () => {
    expect(readConfig(GOOD_ENV)).toEqual(CONFIG);
  });

  it.each(['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'S3_BUCKET'])('fails clearly when %s is missing', (name) => {
    const env: Record<string, string | undefined> = { ...GOOD_ENV, [name]: undefined };
    expect(() => readConfig(env)).toThrow(S3CheckError);
    expect(() => readConfig(env)).toThrow(new RegExp(`Missing required environment variable.*${name}`));
  });

  it('treats whitespace-only values as missing', () => {
    expect(() => readConfig({ ...GOOD_ENV, S3_BUCKET: '   ' })).toThrow(/S3_BUCKET/);
  });

  it('rejects any region other than ap-south-1', () => {
    expect(() => readConfig({ ...GOOD_ENV, AWS_REGION: 'us-east-1' })).toThrow(
      /AWS_REGION must be "ap-south-1" but is "us-east-1"/,
    );
  });
});

describe('makeHealthcheckKey', () => {
  it('lives under _healthcheck/', () => {
    expect(makeHealthcheckKey().startsWith(HEALTHCHECK_PREFIX)).toBe(true);
  });

  it('is unique across calls, even at the same instant', () => {
    const now = new Date('2025-01-01T00:00:00.000Z');
    const keys = new Set(Array.from({ length: 50 }, () => makeHealthcheckKey(now)));
    expect(keys.size).toBe(50);
  });

  it('contains no ":" characters', () => {
    expect(makeHealthcheckKey(new Date('2025-01-01T12:34:56.789Z'), 'id')).not.toContain(':');
  });
});

describe('bytesEqual', () => {
  it('compares length and content', () => {
    expect(bytesEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(bytesEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(bytesEqual(new Uint8Array([1]), new Uint8Array([1, 2]))).toBe(false);
  });
});

describe('runRoundTrip (mocked S3, no network)', () => {
  it('does put -> get -> delete in that order, on the same key', async () => {
    echoPutIntoGet();
    const client = new S3Client({ region: 'ap-south-1' });
    const result = await runRoundTrip(client, CONFIG.bucket, '_healthcheck/fixed.txt');

    expect(result.key).toBe('_healthcheck/fixed.txt');
    expect(callOrder()).toEqual(['PutObjectCommand', 'GetObjectCommand', 'DeleteObjectCommand']);
    for (const call of s3Mock.calls()) {
      expect(call.args[0].input).toMatchObject({ Bucket: CONFIG.bucket, Key: '_healthcheck/fixed.txt' });
    }
  });

  it('still deletes the object when get fails, and rethrows the get error', async () => {
    s3Mock.on(PutObjectCommand).resolves({});
    s3Mock.on(GetObjectCommand).rejects(awsError('InternalError', 'get blew up'));
    s3Mock.on(DeleteObjectCommand).resolves({});
    const client = new S3Client({ region: 'ap-south-1' });

    await expect(runRoundTrip(client, CONFIG.bucket, '_healthcheck/k.txt')).rejects.toThrow('get blew up');
    expect(callOrder()).toEqual(['PutObjectCommand', 'GetObjectCommand', 'DeleteObjectCommand']);
  });

  it('fails on a byte mismatch and still deletes', async () => {
    s3Mock.on(PutObjectCommand).resolves({});
    s3Mock.on(GetObjectCommand).resolves({ Body: body(new TextEncoder().encode('something else')) });
    s3Mock.on(DeleteObjectCommand).resolves({});
    const client = new S3Client({ region: 'ap-south-1' });

    await expect(runRoundTrip(client, CONFIG.bucket, '_healthcheck/k.txt')).rejects.toThrow(/Byte mismatch/);
    expect(callOrder()).toContain('DeleteObjectCommand');
  });

  it('does not attempt get/delete when put fails', async () => {
    s3Mock.on(PutObjectCommand).rejects(awsError('AccessDenied'));
    const client = new S3Client({ region: 'ap-south-1' });

    await expect(runRoundTrip(client, CONFIG.bucket, '_healthcheck/k.txt')).rejects.toThrow();
    expect(callOrder()).toEqual(['PutObjectCommand']);
  });
});

describe('describeAwsError', () => {
  it.each(['InvalidAccessKeyId', 'SignatureDoesNotMatch', 'CredentialsProviderError', 'InvalidClientTokenId'])(
    '%s becomes an access-key credential instruction',
    (name) => {
      const msg = describeAwsError(awsError(name), CONFIG);
      expect(msg).toMatch(/access key credentials are missing or invalid/);
      expect(msg).toContain('AWS_ACCESS_KEY_ID');
      expect(msg).toContain('AWS_SECRET_ACCESS_KEY');
    },
  );

  it('detects an invalid signature from the message alone', () => {
    const msg = describeAwsError(new Error('The request signature we calculated does not match'), CONFIG);
    expect(msg).toContain('AWS_ACCESS_KEY_ID');
  });

  it('AccessDenied becomes a clear permissions message', () => {
    const msg = describeAwsError(awsError('AccessDenied', 'Access Denied'), CONFIG);
    expect(msg).toMatch(/Access denied to bucket "prj-abha-s3-dev"/);
  });

  it('NoSuchBucket becomes a clear bucket-not-found message', () => {
    expect(describeAwsError(awsError('NoSuchBucket'), CONFIG)).toMatch(/Bucket "prj-abha-s3-dev" not found in ap-south-1/);
  });
});

describe('runS3Check (end to end against the mock)', () => {
  function io() {
    const out = { stdout: '', stderr: '' };
    return {
      out,
      io: { stdout: (t: string) => (out.stdout += t), stderr: (t: string) => (out.stderr += t) },
    };
  }

  it('returns 0 and reports OK on a successful round trip', async () => {
    echoPutIntoGet();
    const { out, io: sink } = io();
    const code = await runS3Check(GOOD_ENV, sink, () => new S3Client({ region: 'ap-south-1' }));
    expect(code).toBe(0);
    expect(out.stdout).toMatch(/s3:check OK/);
  });

  it('returns 1 with no S3 calls when an env var is missing', async () => {
    const { out, io: sink } = io();
    const code = await runS3Check({ ...GOOD_ENV, S3_BUCKET: undefined }, sink, () => new S3Client({ region: 'ap-south-1' }));
    expect(code).toBe(1);
    expect(out.stderr).toMatch(/S3_BUCKET/);
    expect(s3Mock.calls()).toHaveLength(0);
  });

  it('returns 1 with the access-key hint when credentials are invalid', async () => {
    s3Mock.on(PutObjectCommand).rejects(awsError('InvalidAccessKeyId'));
    const { out, io: sink } = io();
    const code = await runS3Check(GOOD_ENV, sink, () => new S3Client({ region: 'ap-south-1' }));
    expect(code).toBe(1);
    expect(out.stderr).toContain('AWS_ACCESS_KEY_ID');
  });
});
