import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

/**
 * What a page asks for before its first screen is counted. Lighthouse puts LCP on a phone at the end of these
 * downloads: one more small script moves react-dom one round trip back, which is 150 ms on every run (measured on
 * /kazu/yol, December 2026: 2320 to 2470). The budgets stand just above the size of that day. When one is exceeded, look
 * first for a module that the first screen does not need, or for a chunk of a few hundred bytes; raise the number only
 * with a Lighthouse run beside it.
 */
const BUTCE = {
  '/': { betik: 10, js: 155, css: 9, html: 10.5 },
  '/kazu': { betik: 10, js: 152, css: 12, html: 9 },
  '/kazu/yol': { betik: 11, js: 160, css: 12, html: 11 },
  '/kazu/konu': { betik: 10, js: 149.5, css: 12, html: 11 },
};

const kB = (b: Buffer | string) => gzipSync(b).length / 1000;

for (const [yol, butce] of Object.entries(BUTCE))
  test(`the first load of ${yol} stays within its budget`, async ({ page, request }) => {
    const html = await (await request.get(yol)).text();
    const { js, css } = await page.evaluate((h) => {
      const d = new DOMParser().parseFromString(h, 'text/html');
      const al = (s: string, a: string) => [
        ...new Set([...d.querySelectorAll(s)].map((e) => e.getAttribute(a) ?? '')),
      ];
      return {
        js: [
          ...new Set([
            ...al('script[src]:not([nomodule])', 'src'),
            ...al('link[rel="preload"][as="script"], link[rel="modulepreload"]', 'href'),
          ]),
        ],
        css: al('link[rel="stylesheet"]', 'href'),
      };
    }, html);
    // Not a page that lost its scripts.
    expect(js.length).toBeGreaterThan(4);
    expect(css.length).toBeGreaterThan(0);
    const boylar = async (adlar: string[]) =>
      Promise.all(
        adlar.map(async (u) => {
          const c = await request.get(u);
          expect(c.ok(), u).toBe(true);
          return { ad: u.split('/').pop() ?? u, kB: kB(await c.body()) };
        }),
      );
    const topla = (b: { kB: number }[]) => b.reduce((t, x) => t + x.kB, 0);
    const [betikler, stiller] = [await boylar(js), await boylar(css)];
    const liste = betikler.map((x) => `${x.ad} ${x.kB.toFixed(1)}`).join(', ');
    expect.soft(js.length, `scripts: ${liste}`).toBeLessThanOrEqual(butce.betik);
    expect.soft(topla(betikler), `kB of scripts: ${liste}`).toBeLessThanOrEqual(butce.js);
    expect.soft(topla(stiller), 'kB of style sheets').toBeLessThanOrEqual(butce.css);
    expect.soft(kB(html), 'kB of the document').toBeLessThanOrEqual(butce.html);
  });
