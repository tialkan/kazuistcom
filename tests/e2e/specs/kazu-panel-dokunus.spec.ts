import { expect, test, type Page } from '@playwright/test';
import { kazuyuAc } from './_kazu-yol.ts';

/**
 * The panel under the text must not move while a finger or the mouse button is down: the press and the release have to
 * meet the same control (docs/istekler/tez-danismani-panel-ilk-dokunus.md). Real presses at a point; `click()` on a
 * locator would look for the control again between the two.
 */
const panel = (p: Page) => p.getByRole('complementary', { name: 'Kazu' });
const adim = (p: Page, n: number) =>
  panel(p)
    .getByRole('list', { name: 'Adımlar' })
    .getByRole('button')
    .nth(n - 1);
const boy = async (p: Page) => (await panel(p).boundingBox())?.height ?? 0;

async function masa(p: Page) {
  await p.goto('/kazu');
  await p.getByRole('button', { name: 'Yazmaya başla' }).click();
  await expect(p.getByRole('textbox', { name: 'Metin', exact: true })).toBeFocused();
  await kazuyuAc(p);
}

for (const [width, height] of [
  [375, 667],
  [768, 1024],
] as const)
  for (const arac of ['mouse', 'touch'] as const)
    test.describe(`${width} px, ${arac}`, () => {
      test.use({ viewport: { width, height }, hasTouch: arac === 'touch' });
      const bas = async (p: Page, x: number, y: number) => {
        if (arac === 'touch') return p.touchscreen.tap(x, y);
        await p.mouse.move(x, y);
        await p.mouse.down();
        const basili = await boy(p);
        // Long enough for a layout change to be drawn.
        await p.waitForTimeout(120);
        expect(await boy(p), 'the panel moved under the pressed button').toBe(basili);
        await p.mouse.up();
      };
      const dokun = async (p: Page, n: number) => {
        await adim(p, n).scrollIntoViewIfNeeded();
        const k = await adim(p, n).boundingBox();
        if (!k) throw new Error('no box');
        await bas(p, k.x + k.width / 2, k.y + k.height / 2);
        await expect(adim(p, n)).toHaveAttribute('aria-current', 'step');
      };

      test('the first press on a step opens it', async ({ page }) => {
        await masa(page);
        await dokun(page, 4);
      });

      test('one press is enough while a field of the panel has the focus', async ({ page }) => {
        await masa(page);
        await dokun(page, 2);
        const alan = panel(page).getByRole('textbox').first();
        await alan.click();
        await expect(alan).toBeFocused();
        await dokun(page, 4);
      });

      test('the panel takes the room while it is used and gives it back to the text', async ({ page }) => {
        await masa(page);
        // Opened from its line the panel is in use at once; the text gets the room back when it is touched.
        const metin = page.getByRole('textbox', { name: 'Metin', exact: true }).locator('p').first();
        await metin.click();
        await page.waitForTimeout(300);
        const once = await boy(page);
        await dokun(page, 4);
        await expect.poll(() => boy(page)).toBeGreaterThan(once + 40);
        await metin.click();
        await expect.poll(() => boy(page)).toBe(once);
      });
    });

test('by keyboard the panel grows as soon as the focus is in it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await masa(page);
  await page.getByRole('textbox', { name: 'Metin', exact: true }).locator('p').first().click();
  await page.waitForTimeout(300);
  const once = await boy(page);
  for (let i = 0; i < 40; i++) {
    if (await panel(page).evaluate((e) => e.contains(document.activeElement))) break;
    await page.keyboard.press('Escape');
    await page.keyboard.press('Tab');
  }
  expect(await panel(page).evaluate((e) => e.contains(document.activeElement))).toBe(true);
  await expect.poll(() => boy(page)).toBeGreaterThan(once + 40);
});

test('the field of study is at least 44 px high', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await masa(page);
  const k = await panel(page).getByRole('combobox').first().boundingBox();
  expect(k?.height).toBeGreaterThanOrEqual(44);
});
