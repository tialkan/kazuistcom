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

for (const [ad, width, height, dosya] of [
  ['a phone', 375, 667, '/karsilama/gok-dar.webp'],
  ['a tall phone', 390, 844, '/karsilama/gok-dar.webp'],
  ['a tablet', 768, 1024, '/karsilama/gok.webp'],
  ['a phone on its side', 667, 375, '/karsilama/gok.webp'],
  ['a desk', 1440, 900, '/karsilama/gok.webp'],
] as const)
  for (const yol of ['/', '/lansman'])
    test(`${yol} on ${ad} downloads one sky, once`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const { hepsi } = await indirilen(page, yol);
      expect(hepsi.filter((a) => GOK.test(a))).toEqual([dosya]);
      // One mountain too, the smaller file; dag.webp is for browsers without AVIF.
      expect(hepsi.filter((a) => a.startsWith('/karsilama/dag'))).toEqual(['/karsilama/dag.avif']);
    });

test('the mountain stands in the same place without AVIF', async ({ page }) => {
  for (const yol of ['/', '/lansman'])
    for (const [width, height] of [
      [375, 667],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto(yol);
      const dag = page.locator('.kzw-dag');
      const olc = () =>
        dag.evaluate(async (i: HTMLImageElement) => {
          await i.decode();
          const r = i.getBoundingClientRect();
          return { dosya: i.currentSrc.split('/').pop(), en: r.width, olcek: r.width / i.naturalWidth };
        });
      const avif = await olc();
      await dag.evaluate((i) => i.parentElement?.querySelector('source')?.remove());
      const webp = await olc();
      expect(avif.dosya).toBe('dag.avif');
      // Same scale from the same top edge; the lowest 128 of its 800 rows fall outside the box.
      expect(webp).toEqual({ ...avif, dosya: 'dag.webp' });
      expect(await dag.evaluate((i) => getComputedStyle(i).objectPosition)).toBe('50% 0%');
      // The cut edge stays under the screen.
      expect(await dag.evaluate((i) => i.getBoundingClientRect().bottom - innerHeight)).toBeGreaterThan(0);
    }
});

test('nothing that is not seen comes before the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { hepsi, once } = await indirilen(page, '/');
  // The footer is hidden under the scene: its train and its mono type are never seen here.
  expect(hepsi.filter((a) => /alt-tren|KzMono/.test(a))).toEqual([]);
  // The pen, the sun, the clouds and Kazu come when the scene starts, after the page has loaded.
  expect(once.filter((a) => a.startsWith('/karsilama/')).sort()).toEqual([
    '/karsilama/dag.avif',
    '/karsilama/gok-dar.webp',
  ]);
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
