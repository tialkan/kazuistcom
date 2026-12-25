import { expect, test } from '@playwright/test';
import { ANA_SAYFALAR } from '../adresler.ts';
import { axeGate, WIDTHS } from './_axe.ts';

/** axe on the main pages as they open, at the three gate widths. The rule itself is in _axe.ts. */
for (const width of WIDTHS) {
  test.describe(`axe at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const path of ANA_SAYFALAR) {
      test(`${path}`, async ({ page }, info) => {
        const res = await page.goto(path, { waitUntil: 'load' });
        expect(res?.status()).toBe(200);
        await axeGate(page, info, path);
      });
    }
  });
}
