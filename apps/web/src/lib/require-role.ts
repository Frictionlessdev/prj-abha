import type { Role, SessionUser } from '@abha/contracts';
import { redirect } from '../i18n/navigation';
import { getCurrentUser } from './session';

/** T0.6/D5: redirects to the locale home when there's no session or the wrong role - the same guard T7.1's real sessions flow through unchanged. */
export async function requireRoleOrRedirect(locale: string, allowed: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || !allowed.includes(user.role)) {
    return redirect({ href: '/', locale });
  }
  return user;
}
