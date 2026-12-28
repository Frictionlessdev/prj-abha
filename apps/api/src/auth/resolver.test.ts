import { describe, expect, it } from 'vitest';
import type { FastifyRequest } from 'fastify';
import { cookieSessionResolver, SESSION_COOKIE_NAME } from './resolver.js';

function fakeRequest(opts: { raw?: string; unsignValid?: boolean; unsignValue?: string | null }): FastifyRequest {
  return {
    cookies: opts.raw !== undefined ? { [SESSION_COOKIE_NAME]: opts.raw } : {},
    unsignCookie: () =>
      opts.unsignValid
        ? { valid: true, renew: false, value: opts.unsignValue ?? null }
        : { valid: false, renew: false, value: null },
  } as unknown as FastifyRequest;
}

describe('cookieSessionResolver', () => {
  it('resolves null when there is no cookie at all', async () => {
    const request = fakeRequest({});
    expect(await cookieSessionResolver.resolve(request)).toBeNull();
  });

  it('resolves null for an invalid (tampered/unsigned) cookie', async () => {
    const request = fakeRequest({ raw: 'tampered.sig', unsignValid: false });
    expect(await cookieSessionResolver.resolve(request)).toBeNull();
  });

  it('resolves null for a validly-signed but malformed-JSON value', async () => {
    const request = fakeRequest({ raw: 'x.sig', unsignValid: true, unsignValue: 'not json' });
    expect(await cookieSessionResolver.resolve(request)).toBeNull();
  });

  it('resolves null for valid JSON that does not match the SessionUser shape', async () => {
    const request = fakeRequest({ raw: 'x.sig', unsignValid: true, unsignValue: JSON.stringify({ role: 'not-a-real-role' }) });
    expect(await cookieSessionResolver.resolve(request)).toBeNull();
  });

  it('resolves the real SessionUser for a validly-signed, well-formed cookie', async () => {
    const user = { role: 'teacher' as const, displayName: 'Demo Teacher' };
    const request = fakeRequest({ raw: 'x.sig', unsignValid: true, unsignValue: JSON.stringify(user) });
    expect(await cookieSessionResolver.resolve(request)).toEqual(user);
  });
});
