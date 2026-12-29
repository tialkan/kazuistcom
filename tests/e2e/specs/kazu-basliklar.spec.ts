import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { parcalar } from './_docx.ts';
import { basliklar, kayitliBelge } from './_pano.ts';

/** Five heading levels on the /kazu desk: toolbar, keyboard, outline and the Word file. */
const metin = (page: Page) => page.getByRole('textbox', { name: 'Metin', exact: true });
const dugme = (page: Page, n: number) =>
  page.getByRole('toolbar').getByRole('button', { name: new RegExp(`Başlık ${n}$`) });

async function yeni(page: Page) {
  await page.goto('/kazu');
  await page.getByRole('radio', { name: 'Tez' }).click();
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await page.locator('.kazu-metin h2:has-text("Giriş") + p').click();
}

/** On a narrow screen the deeper levels stand behind "more". */
async function hepsi(page: Page) {
  const fazla = page.getByRole('toolbar').getByRole('button', { name: 'Daha fazla' });
  if (await fazla.isVisible()) await fazla.click();
}

async function bes(page: Page, yol: 'dugme' | 'tus') {
  for (const n of [1, 2, 3, 4, 5]) {
    await page.keyboard.type(`Düzey ${n}`);
    if (yol === 'dugme') await dugme(page, n).click();
    else await page.keyboard.press(`ControlOrMeta+Alt+${n}`);
    await expect(dugme(page, n)).toHaveAttribute('aria-pressed', 'true');
    // The toolbar hands the focus back on the next frame; no one types faster than that, Playwright does.
    await expect(metin(page)).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
  }
  await page.keyboard.type('Gövde.');
}

for (const yol of ['dugme', 'tus'] as const)
  test(`five levels are set with the ${yol === 'tus' ? 'keyboard' : 'toolbar'} and leave as Word headings`, async ({
    page,
  }) => {
    await yeni(page);
    await bes(page, yol);
    const b = await kayitliBelge(page, 'Gövde.');
    expect(basliklar(b)).toEqual(expect.arrayContaining([1, 2, 3, 4, 5].map((n) => `${n + 1}:Düzey ${n}`)));
    for (const n of [1, 2, 3, 4, 5])
      await expect(page.locator(`.kazu-metin h${n + 1}:has-text("Düzey ${n}")`)).toBeVisible();

    const bekle = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Word olarak indir' }).click();
    const p = parcalar(await readFile(await (await bekle).path()));
    const belge = p.get('word/document.xml') ?? '';
    const stil = p.get('word/styles.xml') ?? '';
    expect(belge).toContain('TOC \\h \\o &quot;1-5&quot;');
    for (const n of [1, 2, 3, 4, 5]) {
      expect(belge).toContain(`<w:pStyle w:val="Heading${n}"/>`);
      expect(belge).toContain(`<w:pStyle w:val="TOC${n}"/>`);
      expect(stil).toMatch(new RegExp(`w:styleId="Heading${n}"[\\s\\S]*?<w:outlineLvl w:val="${n - 1}"/>`));
    }
  });

test('Ctrl or Cmd, Alt and 0 turns a heading back into text, and the toolbar is one tab stop', async ({
  page,
}) => {
  await yeni(page);
  await page.keyboard.type('Başlık olmayacak');
  await page.keyboard.press('ControlOrMeta+Alt+4');
  await expect(page.locator('.kazu-metin h5')).toHaveCount(1);
  await page.keyboard.press('ControlOrMeta+Alt+0');
  await expect(page.locator('.kazu-metin h5')).toHaveCount(0);
  await expect(page.getByRole('toolbar').locator('button[tabindex="0"]')).toHaveCount(1);
});

test('the outline in the panel shows the depth of each level', async ({ page }) => {
  await yeni(page);
  await bes(page, 'tus');
  await page.getByRole('button', { name: /Yapı/ }).click();
  const sol = async (n: number) => {
    const satir = page.locator('.kazu-anahat li').filter({ hasText: `Düzey ${n}` });
    return (await satir.locator('span').boundingBox())?.x ?? Number.NaN;
  };
  const x = [await sol(1), await sol(2), await sol(3), await sol(4), await sol(5)];
  expect([...x].sort((a, b) => a - b)).toEqual(x);
  expect(new Set(x).size).toBe(5);
});

for (const width of WIDTHS)
  test(`the toolbar with five levels fits at ${width} px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 800 });
    await yeni(page);
    // Nothing hides beside the screen, and the label says what the button makes.
    await expect(dugme(page, 1)).toHaveText('Bölüm başlığı');
    for (const b of await page.getByRole('toolbar').getByRole('button').all())
      await expect(b).toBeInViewport({ ratio: 1 });
    await hepsi(page);
    await page.locator('.kazu-metin h2:has-text("Giriş") + p').click();
    await bes(page, 'tus');
    await axeGate(page, info, `desk with five levels at ${width}`);
    await info.attach(`levels ${width}.png`, { body: await page.screenshot(), contentType: 'image/png' });
    const kutu = await dugme(page, 1).boundingBox();
    expect(kutu?.width ?? 0).toBeGreaterThanOrEqual(width <= 768 ? 44 : 24);
    await expect(metin(page)).toBeVisible();
  });
