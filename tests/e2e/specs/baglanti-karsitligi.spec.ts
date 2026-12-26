import { expect, test, type Page } from '@playwright/test';

/** axe does not look at the hover state. Every link drawn as a button keeps 4.5:1 while the mouse is over it. */
const oran = (p: Page, secici: string, no: number) =>
  p
    .locator(secici)
    .nth(no)
    .evaluate((e) => {
      const t = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      if (!t) throw new Error('no canvas');
      const rgb = (c: string) => {
        t.clearRect(0, 0, 1, 1);
        t.fillStyle = c;
        t.fillRect(0, 0, 1, 1);
        return [...t.getImageData(0, 0, 1, 1).data];
      };
      const isik = (c: number[]) => {
        const [r = 0, g = 0, b = 0] = c.slice(0, 3).map((v) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      let zemin = [255, 255, 255, 255];
      for (let x: Element | null = e; x; x = x.parentElement) {
        const c = rgb(getComputedStyle(x).backgroundColor);
        if (c[3] === 255) {
          zemin = c;
          break;
        }
      }
      const a = isik(rgb(getComputedStyle(e).color));
      const b = isik(zemin);
      return { ad: e.textContent, oran: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) };
    });

const DUGMELER = 'a.kazu-birincil, a.kazu-ikincil, a.kz-dugme, a.kzw-basla, a.kzw-yol';
for (const yol of ['/', '/kazu', '/kazu/yol', '/fiyatlar', '/kaydettiklerim', '/boyle-bir-sayfa-yok'])
  test(`button-like links of ${yol} keep their contrast under the mouse`, async ({ page }) => {
    await page.goto(yol);
    const n = await page.locator(DUGMELER).count();
    for (let i = 0; i < n; i++) {
      const d = page.locator(DUGMELER).nth(i);
      if (!(await d.isVisible())) continue;
      await d.hover();
      await expect
        .poll(async () => (await oran(page, DUGMELER, i)).oran, { message: (await d.textContent()) ?? '' })
        .toBeGreaterThanOrEqual(4.5);
    }
  });
