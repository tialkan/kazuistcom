import { expect, test, type Page } from '@playwright/test';

/**
 * WCAG 2.4.11 (AA): what has the keyboard focus is not entirely covered. /kazu and /kazu/yol are a fixed layer over
 * the product shell and the panel lies over the page on a phone, which axe cannot judge.
 */

/** Name of the focused element and whether any part of it can be seen; null once the focus has left the page. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement;
    if (!a || a === document.body) return null;
    const r = a.getBoundingClientRect();
    const [left, right] = [Math.max(0, r.left), Math.min(innerWidth, r.right)];
    const [top, bottom] = [Math.max(0, r.top), Math.min(innerHeight, r.bottom)];
    let visible = false;
    for (let i = 1; i < 10 && right > left && bottom > top; i++)
      for (let j = 1; j < 10; j++)
        visible ||= a.contains(
          document.elementFromPoint(left + ((right - left) * i) / 10, top + ((bottom - top) * j) / 10),
        );
    return { name: (a.getAttribute('aria-label') ?? a.textContent ?? '').trim().slice(0, 40), visible };
  });

/** Goes through the whole page with Tab and returns what had the focus while nothing of it could be seen. */
async function hiddenStops(page: Page): Promise<string[]> {
  const hidden: string[] = [];
  for (let n = 0; n < 120; n++) {
    await page.keyboard.press('Tab');
    const f = await focused(page);
    if (!f) return hidden;
    if (!f.visible) hidden.push(f.name);
  }
  throw new Error('Tab never left the page');
}

for (const width of [375, 1440]) {
  test.describe(`focus at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('/kazu', async ({ page }) => {
      await page.goto('/kazu');
      await expect(page.getByRole('button', { name: 'Yazmaya başla' })).toBeVisible();
      expect(await hiddenStops(page)).toEqual([]);
    });

    test('/kazu/yol', async ({ page }) => {
      await page.goto('/kazu/yol');
      await expect(page.getByRole('button', { name: 'Yol haritamı çıkar' })).toBeVisible();
      expect(await hiddenStops(page)).toEqual([]);
    });

    test('/kazu with a draft and a footnote', async ({ page }) => {
      await page.goto('/kazu');
      await page.getByRole('button', { name: 'Yazmaya başla' }).click();
      await page.getByRole('textbox', { name: 'Metin', exact: true }).locator('p').first().click();
      await page.keyboard.type('Cümle.');
      await page.keyboard.press('ControlOrMeta+Alt+f');
      await page.keyboard.type('Kaynak.');
      await page.keyboard.press('Escape');
      expect(await hiddenStops(page)).toEqual([]);
    });
  });
}
