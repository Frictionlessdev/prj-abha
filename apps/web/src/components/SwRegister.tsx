'use client';

import { useEffect } from 'react';

/** Registers the service worker in production builds only - dev never caches anything, so a stale cache can't ever mask a code change while iterating. */
export function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js');
    }
  }, []);
  return null;
}
