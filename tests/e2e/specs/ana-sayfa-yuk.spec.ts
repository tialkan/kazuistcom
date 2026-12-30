import { expect, test, type Page } from '@playwright/test';

/** What the welcome scene downloads: the first paint on a phone waits for every byte that comes before it. */
async function indirilen(page: Page, yol: string) {
  const adlar: string[] = [];
  let yuklendi = -1;
  page.on('request', (r) => adlar.push(new URL(r.url()).pathname));
  page.on('load', () => (yuklendi = adlar.length));
  await page.goto(yol);
  // The scene has started: its own pictures are in.
  await expect(page.locator('.kzw-poz').first()).toBeAttached();
  await page.waitForLoadState('networkidle');
  return { hepsi: adlar, once: adlar.slice(0, yuklendi) };
}
const GOK = /\/karsilama\/gok/;

for (const [ad, width, height, gok, dag] of [
  ['a phone', 375, 667, '/karsilama/gok-dar.webp', '/karsilama/dag-dar.avif'],
  ['a tall phone', 390, 844, '/karsilama/gok-dar.webp', '/karsilama/dag-dar.avif'],
  ['a tablet', 768, 1024, '/karsilama/gok.webp', '/karsilama/dag.avif'],
  ['a phone on its side', 667, 375, '/karsilama/gok.webp', '/karsilama/dag.avif'],
  ['a desk', 1440, 900, '/karsilama/gok.webp', '/karsilama/dag.avif'],
] as const)
  for (const yol of ['/', '/lansman'])
    test(`${yol} on ${ad} downloads one sky, once`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const { hepsi, once } = await indirilen(page, yol);
      expect(hepsi.filter((a) => GOK.test(a))).toEqual([gok]);
      // Its colours are painted at once (karsilama.css); the picture leaves the line to the mountain.
      expect(once.filter((a) => GOK.test(a))).toEqual([]);
      // One mountain too, the smaller file; dag.webp is for browsers without AVIF.
      expect(hepsi.filter((a) => a.startsWith('/karsilama/dag'))).toEqual([dag]);
    });

test('the mountain stands in the same place whichever file it comes from', async ({ page }) => {
  for (const yol of ['/', '/lansman'])
    for (const [width, height, dosya] of [
      [375, 667, 'dag-dar.avif'],
      [430, 932, 'dag-dar.avif'],
      [768, 1024, 'dag.avif'],
      [1440, 900, 'dag.avif'],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(yol);
      const dag = page.locator('.kzw-dag');
      const olc = () =>
        dag.evaluate(async (i: HTMLImageElement) => {
          await i.decode();
          const r = i.getBoundingClientRect();
          return { dosya: i.currentSrc.split('/').pop(), ust: r.top, en: r.width, alt: r.bottom };
        });
      const avif = await olc();
      expect(avif.dosya).toBe(dosya);
      // The whole mountain is 60vh high; every file is a cut of it from the top, so its width says its scale (at most the screen's width).
      const bas = (yol === '/' ? 0.51 : 0.64) * height;
      expect(Math.abs(avif.ust - bas)).toBeLessThan(1);
      expect(Math.abs(avif.en - Math.min(width, (0.6 * height * 723) / 800))).toBeLessThan(1);
      // The cut edge is out of sight: under the screen, or behind the strip of links with room for the depth shift.
      const serit =
        yol === '/' ? await page.locator('.kzw-alt').evaluate((e) => e.getBoundingClientRect().top) : height;
      expect(avif.alt).toBeGreaterThan(serit + 11);
      // A browser without AVIF: the whole file in the same box.
      await dag.evaluate((i) => i.parentElement?.querySelectorAll('source').forEach((e) => e.remove()));
      expect(await olc()).toEqual({ ...avif, dosya: 'dag.webp' });
      expect(await dag.evaluate((i) => getComputedStyle(i).objectPosition)).toBe('50% 0%');
    }
});

test('scripts off: the sky is there', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) });
  const page = await c.newPage();
  for (const [width, dosya] of [
    [375, 'gok-dar.webp'],
    [1440, 'gok.webp'],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    const gok = page.waitForResponse((r) => GOK.test(r.url()));
    await page.goto('/');
    expect(new URL((await gok).url()).pathname).toBe(`/karsilama/${dosya}`);
  }
  await c.close();
});

test('nothing that is not seen comes before the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { hepsi, once } = await indirilen(page, '/');
  // The footer is hidden under the scene: its train and its mono type are never seen here.
  expect(hepsi.filter((a) => /alt-tren|KzMono/.test(a))).toEqual([]);
  // The sky, the pen, the sun, the clouds and Kazu come when the scene starts, after the page has loaded.
  expect(once.filter((a) => a.startsWith('/karsilama/'))).toEqual(['/karsilama/dag-dar.avif']);
  expect(hepsi).toContain('/karsilama/kalem.webp');
});

test('the train and the mono type are back on the next page', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => (document.documentElement.dataset.ayni = '1'));
  await page.getByRole('link', { name: 'Rehberler' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Rehberler' })).toBeVisible();
  await expect(page.locator('html[data-ayni]')).toBeAttached();
  const tren = page.locator('.kolaj-tren');
  await tren.scrollIntoViewIfNeeded();
  await expect(tren).toBeVisible();
  await expect.poll(() => tren.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  expect(
    await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--kz-font-mono')),
  ).toContain('KzMono');
});
