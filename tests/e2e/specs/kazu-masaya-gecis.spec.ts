import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';

/**
 * From the writing stage of the road map to the desk (ADR-0048): a student without a draft starts to write there and is not
 * sent back to the map, and what the journey knows is not asked again. Everybody else finds the start screen as it was.
 */
const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const SORU = 'Kira uyarlamasında bilgilendirme neyi değiştiriyor?';
const yolculuk = (soru = SORU, duzey = 'yl') => ({
  duzey,
  yariyil: 3,
  durumSoruldu: true,
  tamam: Object.fromEntries(
    ['danisman', 'konu', 'dersler', 'yeterlik', 'oneri', 'izinler', 'veri', 'izleme'].map((id) => [id, true]),
  ),
  isler: { 'kur.oneri': true, 'kur.veri': true, 'kur.kaynak': true },
  alanlar: { 'konu.soru': soru, 'izinler.veri': 'yayin', 'izinler.kaynaklar': 'yayin' },
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
});
async function kur(page: Page, y: object | null, adres = '/kazu/yol') {
  await page.addInitScript(
    (v) => {
      if (sessionStorage.getItem('kuruldu')) return;
      sessionStorage.setItem('kuruldu', '1');
      if (v) localStorage.setItem('kazu.yol.v1', v);
    },
    y && JSON.stringify(y),
  );
  await page.goto(adres, HAZIR);
}
const metin = (p: Page) => p.getByRole('textbox', { name: 'Metin', exact: true });
const basla = (p: Page) => p.getByRole('button', { name: 'Yazmaya başla' });
const masayaGit = (p: Page) =>
  p.getByRole('region', { name: 'Şimdi' }).getByRole('link', { name: 'Yazım masasını aç' }).click();
const yeniEkran = (p: Page) => p.getByRole('heading', { level: 1, name: 'Tezinizi yazmaya başlayın' });

test('the writing stage leads a student without a draft into the text, not back to the map', async ({
  page,
}) => {
  await kur(page, yolculuk());
  await masayaGit(page);
  await expect(yeniEkran(page)).toBeVisible();
  // One primary action, and the map is the way back.
  await expect(page.locator('.kazu-giris .kazu-birincil')).toHaveCount(1);
  await expect(page.locator('.kazu-giris .kazu-birincil')).toHaveText('Yazmaya başla');
  await expect(page.getByRole('link', { name: 'Yol haritama dön' })).toHaveAttribute('href', '/kazu/yol');
  await expect(page.getByText('Yüksek lisans tezi')).toBeVisible();
  await expect(page.getByText(SORU)).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0);

  await basla(page).click();
  await expect(metin(page)).toBeFocused();
  await expect(metin(page)).toContainText('Giriş');
  await page.keyboard.insertText('İlk cümlem.');
  // The question of the journey is on the claim card already.
  const kart = page.getByRole('complementary', { name: 'Kazu' });
  await kart.getByRole('button', { name: /İddia kartı/ }).click();
  await expect(kart.getByLabel('Araştırma sorunuz ne?')).toHaveValue(SORU);

  // A reload goes on with the draft; so does the map, which now opens it at once.
  await expect
    .poll(async () => {
      await page.waitForTimeout(1500);
      await page.goto('/kazu#devam', HAZIR);
      await page.reload(HAZIR);
      return metin(page).textContent();
    })
    .toContain('İlk cümlem.');
});

test('another kind of text is one tap away, and the way back leads to the map', async ({ page }) => {
  await kur(page, yolculuk('', 'dr'));
  await page.goto('/kazu#devam', HAZIR);
  await expect(yeniEkran(page)).toBeVisible();
  await expect(page.getByText('Doktora tezi')).toBeVisible();
  await expect(page.getByText('Araştırma sorunuz')).toHaveCount(0);
  await page.getByRole('button', { name: 'Tez dışında bir metin yazacağım' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ne yazıyoruz?' })).toBeFocused();
  await page.getByRole('radio', { name: 'Makale' }).check();
  await expect(basla(page)).toHaveClass(/kazu-birincil/);
  await page.goto('/kazu#devam', HAZIR);
  await page.reload(HAZIR);
  await page.getByRole('link', { name: 'Yol haritama dön' }).click();
  await expect(page.getByRole('region', { name: 'Şimdi' })).toBeVisible();
});

for (const [ad, y, adres] of [
  ['a new visitor', null, '/kazu#devam'],
  ['a journey that cannot be read', { bozuk: 1 }, '/kazu#devam'],
  ['a student who opens the desk by its own address', yolculuk(), '/kazu'],
] as const)
  test(`${ad} finds the start screen as it was`, async ({ page }) => {
    await kur(page, y, adres);
    await expect(basla(page)).toBeEnabled();
    await expect(page.getByRole('heading', { level: 1, name: 'Ne yazıyoruz?' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Tez', exact: true })).toBeChecked();
    await expect(page.getByRole('link', { name: 'Tez yol haritamı aç' })).toHaveClass(/kazu-birincil/);
  });

test('a draft begun in another tab meanwhile is not replaced without a yes', async ({ context }) => {
  const a = await context.newPage();
  await kur(a, yolculuk());
  await masayaGit(a);
  await expect(basla(a)).toBeEnabled();
  const b = await context.newPage();
  await b.goto('/kazu#devam', HAZIR);
  await basla(b).click();
  await expect(metin(b)).toBeFocused();
  await b.keyboard.insertText('Öbür sekmenin cümlesi.');
  await b.waitForTimeout(2000);
  const sorulan: string[] = [];
  // Taking the desk over is allowed, replacing the draft is not.
  a.on('dialog', (d) => {
    sorulan.push(d.message());
    void (d.message().includes('kayıtlı bir taslağınız var') ? d.dismiss() : d.accept());
  });
  await basla(a).click();
  await expect.poll(() => sorulan.at(-1) ?? '').toContain('kayıtlı bir taslağınız var');
  await a.goto('/kazu', HAZIR);
  await a.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
  await expect(metin(a)).toContainText('Öbür sekmenin cümlesi.');
});

for (const w of WIDTHS)
  test(`the way from the map to the desk at ${w} px`, async ({ page }, info) => {
    await page.setViewportSize({ width: w, height: w < 500 ? 667 : 900 });
    await kur(page, yolculuk());
    await page.goto('/kazu#devam', HAZIR);
    await expect(yeniEkran(page)).toBeVisible();
    // The one action needs no scrolling, not even on a small phone.
    await expect(basla(page)).toBeInViewport({ ratio: 1 });
    await axeGate(page, info, `from the map ${w}`);
    if (process.env.KAZU_OLCUM) await page.screenshot({ path: `${process.env.KAZU_OLCUM}/gecis-${w}.png` });
  });
