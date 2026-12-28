import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Never run the locale middleware against API, static or PWA asset paths.
  matcher: ['/((?!api|_next|_vercel|manifest\\.webmanifest|sw\\.js|icons|.*\\..*).*)'],
};
