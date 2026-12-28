// T0.6/D(PWA): hand-written over next-pwa (unmaintained) or Serwist (more
// than this shell needs). Precaches only the offline fallback page per
// locale; network-first for navigations; NEVER caches /api/* - no student
// data (or anything else) from an API response ever sits in this cache.

const CACHE_NAME = 'abha-shell-v1';
const OFFLINE_URLS = ['/en/offline', '/hi/offline'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_URLS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const locale = url.pathname.split('/')[1] || 'en';
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(`/${locale}/offline`)) ?? (await cache.match('/en/offline'));
      }),
    );
  }
});
