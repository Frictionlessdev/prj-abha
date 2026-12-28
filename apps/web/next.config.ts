import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

// NOTE: apps/web must always be started with an explicit `-p` (see its
// package.json scripts). Next reads a bare `PORT` env var, and `PORT` in this
// monorepo belongs to apps/api - without the explicit flag, `pnpm dev` starts
// both apps on the same port and the web one dies with EADDRINUSE.
const nextConfig: NextConfig = {
  // Every packages/* workspace package (e.g. @abha/contracts) exports its
  // own TS source directly (`"main": "./src/index.ts"`) and, per its own
  // tsconfig's `moduleResolution: "Bundler"` override, writes its internal
  // relative imports with a literal `.js` extension that actually resolves
  // to a sibling `.ts` file - required so the SAME source also runs
  // correctly under tsx/vitest's real Node ESM loader, which demands an
  // explicit extension. Next's webpack resolver doesn't do that `.js` ->
  // `.ts`/`.tsx` fallback by default; this makes it match tsc's behaviour
  // instead of asking every other package to drop a convention they need.
  webpack(config) {
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.ts', '.tsx', '.js'],
    };
    return config;
  },
  async rewrites() {
    // Dev-only convenience: keeps the API same-origin so the session cookie is sent without CORS.
    return [{ source: '/api/:path*', destination: `${API_URL}/:path*` }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
