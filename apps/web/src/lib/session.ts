import { cookies, headers } from 'next/headers';
import { SessionUser } from '@abha/contracts';

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

/** T0.6/D5: role comes from the real session cookie via the API's own GET /me - never a dev query param. Returns null on 401, same as the API does. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieHeader = (await cookies()).toString();
  const res = await fetch(`${API_URL}/me`, {
    headers: { cookie: cookieHeader, 'x-request-id': (await headers()).get('x-request-id') ?? '' },
    cache: 'no-store',
  });
  if (res.status !== 200) return null;
  const result = SessionUser.safeParse(await res.json());
  return result.success ? result.data : null;
}
