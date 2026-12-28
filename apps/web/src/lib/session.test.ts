import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/headers', () => ({
  cookies: async () => ({ toString: () => 'abha_session=abc.sig' }),
  headers: async () => ({ get: () => 'req-1' }),
}));

describe('getCurrentUser', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('returns the real user and forwards the cookie header on 200', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 200, json: async () => ({ role: 'teacher', displayName: 'Demo Teacher' }) });
    vi.stubGlobal('fetch', fetchMock);

    const { getCurrentUser } = await import('./session.js');
    const user = await getCurrentUser();

    expect(user).toEqual({ role: 'teacher', displayName: 'Demo Teacher' });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/me'),
      expect.objectContaining({ headers: expect.objectContaining({ cookie: 'abha_session=abc.sig' }) }),
    );
  });

  it('returns null on a 401', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 401, json: async () => ({ error: 'unauthenticated' }) }));
    const { getCurrentUser } = await import('./session.js');
    expect(await getCurrentUser()).toBeNull();
  });

  it('returns null if the response body does not match SessionUser', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 200, json: async () => ({ role: 'not-a-role' }) }));
    const { getCurrentUser } = await import('./session.js');
    expect(await getCurrentUser()).toBeNull();
  });
});
