import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** The first screen says what Kazuist is and whom it is for, without scrolling (council decision H5). */
for (const [width, height] of [
  [375, 667],
  [768, 1024],
  [1440, 900],
] as const)
  test(`home says what it is and for whom on the first screen, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toHaveText(/tez/i);
    const soz = page.locator('.kzw-soz');
    await expect(soz).toContainText(/yüksek lisans ve doktora/i);
    // Both are on the screen, whole, with nothing drawn over them.
    for (const oge of [h1, soz]) {
      await expect(oge).toBeInViewport({ ratio: 1 });
      const ustte = await oge.evaluate((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return [...r.getClientRects()].every((k) =>
          [k.left + 2, k.right - 2].every((x) => {
            const u = document.elementFromPoint(x, (k.top + k.bottom) / 2);
            return !!u && (e.contains(u) || u.contains(e));
          }),
        );
      });
      expect(ustte).toBe(true);
    }
    // The text has a plain ground of its own: contrast must not depend on the picture behind it.
    const zemin = await soz.evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(zemin).toMatch(/^rgb\(/);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    expect(violations.map((v) => `${v.id} ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

test('the texts about the product neither write for the student nor call it an advisor', async ({ page }) => {
  await page.goto('/');
  const tanim = (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
  const metinler = [await page.title(), tanim, await page.locator('.kzw').innerText()];
  await page.goto('/rehberler');
  metinler.push(await page.locator('.kabuk-alt__marka').innerText());
  metinler.push(await (await page.request.get('/manifest.webmanifest')).text());
  metinler.push(await (await page.request.get('/llms.txt')).text());
  for (const m of metinler) {
    expect(m).not.toMatch(/yazdır/i);
    expect(m).not.toMatch(/yazım danışman|sanal danışman|tez danışmanlığı/i);
    expect(m).not.toMatch(/Hukuk kaynağını bulun/);
  }
});
