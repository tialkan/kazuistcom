import { expect, test } from '@playwright/test';

/**
 * WebKit (27.2 under Playwright, and the WebKit of macOS) sometimes never ends the load of a reloaded page when a font the
 * page preloads is asked for again and answered with 304: `load` does not fire and the page stays "loading". The cause lies
 * in the engine. What is guarded here is that a font is never asked for again, in every browser, and the reload itself where
 * WebKit runs.
 */
const SAYFALAR = ['/', '/kazu', '/kazu/yol', '/kazu/konu'];

test('a font is kept for good and has one address', async ({ page, request }) => {
  const istenen = new Set<string>();
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/fonts/')) istenen.add(u.pathname + u.search);
  });
  for (const yol of SAYFALAR) await page.goto(yol, { waitUntil: 'networkidle' });
  expect(istenen.size).toBeGreaterThan(1);
  // The preload and the style sheet name the same address, otherwise a font is downloaded twice.
  expect(new Set([...istenen].map((x) => x.split('?')[0])).size).toBe(istenen.size);
  for (const x of istenen)
    expect((await request.get(x)).headers()['cache-control'], x).toBe('public, max-age=31536000, immutable');
});

test('a reloaded page finishes loading', async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== 'webkit', 'the defect is in WebKit');
  test.setTimeout(180_000);
  for (const yol of SAYFALAR)
    for (let i = 0; i < 12; i++) {
      const c = await browser.newContext(baseURL ? { baseURL } : {});
      const page = await c.newPage();
      await page.goto('/hukuki/gizlilik');
      await page.goto(yol);
      await page.waitForTimeout(500);
      await page.reload({ timeout: 10_000 });
      await c.close();
    }
});
