import { expect, test } from '@playwright/test';

test.describe('PWA installability', () => {
  test('the manifest is valid and reachable', async ({ page, request }) => {
    await page.goto('/en');
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBeTruthy();

    const res = await request.get(manifestHref!);
    expect(res.ok()).toBe(true);
    const manifest = await res.json();
    expect(manifest.name).toBe('Abha');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThan(0);
  });

  test('the service worker reaches "activated"', async ({ page }) => {
    await page.goto('/en');
    const state = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.register('/sw.js');
      const worker = reg.installing ?? reg.waiting ?? reg.active;
      if (!worker || worker.state === 'activated') return worker?.state;
      return new Promise<string>((resolve) => {
        worker.addEventListener('statechange', () => {
          if (worker.state === 'activated') resolve(worker.state);
        });
      });
    });
    expect(state).toBe('activated');
  });

  test('Chrome reports zero installability errors', async ({ page }) => {
    await page.goto('/en');
    const client = await page.context().newCDPSession(page);
    const { installabilityErrors } = await client.send('Page.getInstallabilityErrors');
    expect(installabilityErrors).toEqual([]);
  });

  test('the offline fallback is served when the network is cut', async ({ page, context }) => {
    await page.goto('/en');
    // Register the SW and let it precache before going offline.
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
    });

    await context.setOffline(true);
    try {
      await page.goto('/en/some-page-that-is-offline', { waitUntil: 'load' }).catch(() => {});
      await expect(page.locator('h1')).toHaveText("You're offline");
    } finally {
      await context.setOffline(false);
    }
  });
});
