/**
 * `pnpm s3:check` - local-only S3 round-trip health check (Q1/Q2).
 *
 * Reads AWS_REGION / AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / S3_BUCKET
 * from the environment, requires AWS_REGION === 'ap-south-1', then does
 * put -> get (byte compare) -> delete on a unique key under `_healthcheck/`.
 * The delete ALWAYS runs once the put has succeeded, even if the get or
 * compare fails.
 *
 * Auth is a long-lived AWS access key pair (founder decision, supersedes the
 * original SSO-profile plan from Plane's T0.1/Q1); the default credential
 * chain picks AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY up from the
 * environment automatically. Never run in CI.
 *
 * All AWS SDK calls go through pure exported functions that take an S3Client,
 * so unit tests can mock @aws-sdk/client-s3 with aws-sdk-client-mock.
 */
import { randomUUID } from 'node:crypto';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

export const REQUIRED_REGION = 'ap-south-1';
export const HEALTHCHECK_PREFIX = '_healthcheck/';

export interface S3CheckConfig {
  region: string;
  bucket: string;
}

export class S3CheckError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'S3CheckError';
  }
}

/* ------------------------------------------------------------------ config */

export function readConfig(env: Readonly<Record<string, string | undefined>>): S3CheckConfig {
  const names = ['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'S3_BUCKET'] as const;
  const missing = names.filter((n) => !env[n] || env[n]?.trim() === '');
  if (missing.length > 0) {
    throw new S3CheckError(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Copy .env.example to .env and fill them in (see docs/DEV_CONTAINER.md).',
    );
  }
  const region = (env.AWS_REGION ?? '').trim();
  const bucket = (env.S3_BUCKET ?? '').trim();
  if (region !== REQUIRED_REGION) {
    throw new S3CheckError(
      `AWS_REGION must be "${REQUIRED_REGION}" but is "${region}". ` +
        'Abha data must stay in ap-south-1.',
    );
  }
  return { region, bucket };
}

/* --------------------------------------------------------------------- key */

export function makeHealthcheckKey(
  now: Date = new Date(),
  id: string = randomUUID(),
): string {
  const stamp = now.toISOString().replace(/[:.]/g, '-');
  return `${HEALTHCHECK_PREFIX}${stamp}-${id}.txt`;
}

/* ----------------------------------------------------------- error mapping */

interface AwsLikeError {
  name?: unknown;
  Code?: unknown;
  code?: unknown;
  message?: unknown;
  $metadata?: { httpStatusCode?: unknown };
}

function errorName(err: unknown): string {
  if (typeof err !== 'object' || err === null) return '';
  const e = err as AwsLikeError;
  for (const v of [e.name, e.Code, e.code]) {
    if (typeof v === 'string' && v !== '' && v !== 'Error') return v;
  }
  return '';
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && err !== null) {
    const m = (err as AwsLikeError).message;
    if (typeof m === 'string') return m;
  }
  return String(err);
}

const INVALID_CREDENTIAL_NAMES = new Set([
  'InvalidAccessKeyId',
  'SignatureDoesNotMatch',
  'CredentialsProviderError',
  'UnrecognizedClientException',
  'InvalidClientTokenId',
]);

/** Pure: turn an SDK/credential error into a clear, actionable message. */
export function describeAwsError(err: unknown, config: S3CheckConfig): string {
  if (err instanceof S3CheckError) return err.message;
  const name = errorName(err);
  const msg = errorMessage(err);
  const keyHint =
    'Check AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY in .env (see docs/DEV_CONTAINER.md).';

  if (
    INVALID_CREDENTIAL_NAMES.has(name) ||
    /invalid.*access.*key|signature.*not.*match|security.*token.*invalid/i.test(msg)
  ) {
    return `AWS access key credentials are missing or invalid. ${keyHint}`;
  }
  if (name === 'AccessDenied' || name === 'AccessDeniedException' || name === 'Forbidden') {
    return (
      `Access denied to bucket "${config.bucket}" with the configured access key. ` +
      'Check that this key has s3:PutObject/GetObject/DeleteObject on ' +
      `arn:aws:s3:::${config.bucket}/${HEALTHCHECK_PREFIX}*.`
    );
  }
  if (name === 'NoSuchBucket') {
    return (
      `Bucket "${config.bucket}" not found in ${config.region}. ` +
      'Check S3_BUCKET (expected prj-abha-s3-dev).'
    );
  }
  return `S3 check failed${name ? ` (${name})` : ''}: ${msg}`;
}

/* ------------------------------------------------------------ AWS wrappers */

export function createS3Client(config: S3CheckConfig): S3Client {
  // AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY are honoured by the default
  // credential provider chain directly from the environment.
  return new S3Client({ region: config.region });
}

export async function putObject(
  client: S3Client,
  bucket: string,
  key: string,
  body: Uint8Array,
): Promise<void> {
  await client.send(
    new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: 'text/plain' }),
  );
}

export async function getObjectBytes(
  client: S3Client,
  bucket: string,
  key: string,
): Promise<Uint8Array> {
  const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!res.Body) {
    throw new S3CheckError(`GetObject returned an empty body for s3://${bucket}/${key}.`);
  }
  return res.Body.transformToByteArray();
}

export async function deleteObject(client: S3Client, bucket: string, key: string): Promise<void> {
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/* -------------------------------------------------------------- round trip */

export interface RoundTripResult {
  key: string;
  bytes: number;
}

/**
 * put -> get (compare) -> delete. Delete always runs once put succeeded,
 * even if get/compare throws. If both get and delete fail, the get error wins
 * and the delete failure is appended so the leftover object is visible.
 */
export async function runRoundTrip(
  client: S3Client,
  bucket: string,
  key: string = makeHealthcheckKey(),
): Promise<RoundTripResult> {
  const payload = new TextEncoder().encode(`abha s3 healthcheck ${key}`);
  await putObject(client, bucket, key, payload);

  let primaryError: unknown;
  try {
    const got = await getObjectBytes(client, bucket, key);
    if (!bytesEqual(payload, got)) {
      throw new S3CheckError(
        `Byte mismatch for s3://${bucket}/${key}: wrote ${payload.length} bytes, read ${got.length}.`,
      );
    }
  } catch (err) {
    primaryError = err;
  } finally {
    try {
      await deleteObject(client, bucket, key);
    } catch (deleteErr) {
      if (primaryError === undefined) {
        primaryError = deleteErr;
      } else {
        console.error(
          `Also failed to delete s3://${bucket}/${key}: ${errorMessage(deleteErr)}`,
        );
      }
    }
  }
  if (primaryError !== undefined) throw primaryError;
  return { key, bytes: payload.length };
}

/* --------------------------------------------------------------------- CLI */

export interface CheckIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

/** Full check; returns an exit code. `makeClient` is injectable for tests. */
export async function runS3Check(
  env: Readonly<Record<string, string | undefined>>,
  io: CheckIo,
  makeClient: (config: S3CheckConfig) => S3Client = createS3Client,
): Promise<number> {
  let config: S3CheckConfig;
  try {
    config = readConfig(env);
  } catch (err) {
    io.stderr(`s3:check: ${errorMessage(err)}\n`);
    return 1;
  }
  const client = makeClient(config);
  try {
    const result = await runRoundTrip(client, config.bucket);
    io.stdout(
      `s3:check OK - put/get/delete of ${result.bytes} bytes at ` +
        `s3://${config.bucket}/${result.key} (${config.region}).\n`,
    );
    return 0;
  } catch (err) {
    io.stderr(`s3:check: ${describeAwsError(err, config)}\n`);
    return 1;
  } finally {
    client.destroy();
  }
}

const entry = process.argv[1] ?? '';
if (/s3-check\.(ts|js|mjs|cjs)$/.test(entry)) {
  void runS3Check(process.env, {
    stdout: (t) => process.stdout.write(t),
    stderr: (t) => process.stderr.write(t),
  }).then((code) => {
    process.exitCode = code;
  });
}
