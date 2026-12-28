import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { simdikiAsama } from './_kazu-yol.ts';
import { adresiDogrula } from './_eposta.ts';

/**
 * The account copy of the /kazu draft and the thesis journey (ADR-0042) against the real API and PostgreSQL. A second
 * browser context is a second device of the same student. Production hides the feature until the legal texts are
 * ready, so the server under test needs KAZUIST_KAZU_HESAP=1 (CI sets it).
 */
const password = `kalite-${Math.random().toString(36).slice(2)}-Parola1`;
const adres = () => `kalite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.invalid`;

async function oturum(page: Page, uc: 'sign-up' | 'sign-in', email: string, baseURL: string | undefined) {
  const r = await page.request.post(`/api/auth/${uc}/email`, {
    headers: {
      origin: new URL(baseURL ?? 'http://localhost:3300').origin,
      'x-real-ip': `203.0.113.${Math.floor(Math.random() * 250) + 1}`,
    },
    data: { email, password, ...(uc === 'sign-up' ? { name: 'Kalite Deneme' } : {}) },
  });
  expect(r.status(), await r.text()).toBe(200);
  if (uc === 'sign-up') await adresiDogrula(page, email, baseURL);
}
async function ikinciCihaz(browser: Browser, email: string, baseURL: string | undefined): Promise<Page> {
  const page = await (await browser.newContext({ baseURL, locale: 'tr-TR' })).newPage();
  await oturum(page, 'sign-in', email, baseURL);
  return page;
}
const metin = (page: Page) => page.getByRole('textbox', { name: 'Metin' });
const kaydedildi = (page: Page) => page.getByText('Hesabınıza kaydedildi.');
async function sakla(page: Page) {
  await page.getByRole('button', { name: 'Hesabımda sakla' }).click();
  await page.getByRole('button', { name: 'Hesabıma kaydet' }).click();
  await expect(kaydedildi(page)).toBeVisible();
}
/** Text at the start of the draft; autosave sends it some seconds later. */
async function basaYaz(page: Page, ek: string) {
  await metin(page).click();
  await page.keyboard.press('ControlOrMeta+Home');
  await page.keyboard.type(ek);
}
async function ihlalYok(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual(
    [],
  );
}

test('a draft moves to another device; when both changed the student chooses and can go back', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(90_000);
  const email = adres();
  await page.goto('/kazu');
  await page.getByLabel('Çalışmanın geçici başlığı').fill('Kira uyarlaması');
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await basaYaz(page, 'Ilk cihaz. ');

  // Signed out: nothing is lost, the page says what to do.
  await page.getByRole('button', { name: 'Hesabımda sakla' }).click();
  await ihlalYok(page);
  await page.getByRole('button', { name: 'Hesabıma kaydet' }).click();
  await expect(page.getByRole('link', { name: 'Giriş yapın', exact: true })).toHaveAttribute(
    'href',
    '/giris?sonra=%2Fkazu',
  );

  await oturum(page, 'sign-up', email, baseURL);
  await page.reload();
  await page.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
  await sakla(page);

  const iki = await ikinciCihaz(browser, email, baseURL);
  await iki.goto('/kazu');
  await iki.getByRole('button', { name: 'Hesabımdaki çalışmayı aç' }).click();
  await iki.getByRole('button', { name: /Kira uyarlaması/ }).click();
  await expect(metin(iki)).toContainText('Ilk cihaz.');
  await basaYaz(iki, 'Okulda. ');
  await expect.poll(async () => JSON.stringify(await belge(iki)), { timeout: 15_000 }).toContain('Okulda. ');

  await basaYaz(page, 'Evde. ');
  const soru = page.getByRole('alert').filter({ hasText: 'başka bir sekmede ya da cihazda da değişti' });
  await expect(soru).toBeVisible({ timeout: 15_000 });
  await ihlalYok(page);
  expect(JSON.stringify(await belge(page))).not.toContain('Evde. ');

  await soru.getByRole('button', { name: 'Hesaptakini aç' }).click();
  await expect(metin(page)).toContainText('Okulda.');
  await expect(metin(page)).not.toContainText('Evde.');
  await page.getByRole('button', { name: 'Öbür metne dön' }).click();
  await expect(metin(page)).toContainText('Evde.');
  await expect.poll(async () => JSON.stringify(await belge(page)), { timeout: 15_000 }).toContain('Evde. ');

  page.on('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Hesabımdan kaldır' }).click();
  await expect(page.getByRole('button', { name: 'Hesabımda sakla' })).toBeVisible();
  expect(await (await page.request.get('/api/v1/kazu-documents')).json()).toEqual([]);
  await expect(metin(page)).toContainText('Evde.');
});

/** The only document of the account, as the server holds it. */
async function belge(page: Page): Promise<unknown> {
  const [m] = (await (await page.request.get('/api/v1/kazu-documents')).json()) as { id: string }[];
  return m ? (await page.request.get(`/api/v1/kazu-documents/${m.id}`)).json() : null;
}

test('the thesis journey follows the student to another device', async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000);
  const email = adres();
  await oturum(page, 'sign-up', email, baseURL);
  await page.goto('/kazu/yol');
  await page.getByLabel('Kaçıncı yarıyıldasınız?').selectOption('2');
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await sakla(page);
  await simdikiAsama(page);
  await page.getByRole('checkbox').first().check();
  await expect
    .poll(async () => JSON.stringify(await belge(page)), { timeout: 15_000 })
    .toContain('"danisman.1":true');
  // The rows of the mapping, the earlier question and the first finding are fields like any other.
  await page.goto('/kazu/yol#oneri/yontem');
  await page.locator('summary', { hasText: 'Her soru için veri' }).click();
  await page.getByRole('button', { name: 'Soru ekle' }).click();
  await page.locator('#kazu-esleme-1-soru').fill('Ne değişti?');
  await page.goto('/kazu/yol#konu/soru');
  await page.getByLabel('Araştırma sorunuz').fill('Eski soru ne?');
  await page.getByLabel('Araştırma sorunuz').fill('Bambaşka ne var?');
  await page.goto('/kazu/yol#izinler/kaynak');
  await page.getByRole('checkbox', { name: /İnsandan/ }).check();
  await page.goto('/kazu/yol#veri/ulasilan');
  await page.locator('summary', { hasText: 'Verinin söylediği' }).click();
  await page.getByLabel('İlk parçada veri ne söylüyor?').fill('Yirmi kayıt.');
  const yeniler = [
    '"oneri.esleme.1.soru":"Ne değişti?"',
    '"konu.dayanak":"Eski soru ne?"',
    '"veri.bulgu":"Yirmi kayıt."',
  ];
  for (const x of yeniler)
    await expect.poll(async () => JSON.stringify(await belge(page)), { timeout: 15_000 }).toContain(x);

  const iki = await ikinciCihaz(browser, email, baseURL);
  await iki.goto('/kazu/yol');
  await iki.getByRole('button', { name: 'Hesabımdaki çalışmayı aç' }).click();
  await simdikiAsama(iki);
  const kayit = await iki.evaluate(() => localStorage.getItem('kazu.yol.v1') ?? '');
  for (const x of yeniler) expect(kayit).toContain(x);
  await expect(iki.getByRole('checkbox').first()).toBeChecked();
  await expect(kaydedildi(iki)).toBeVisible();
  await ihlalYok(iki);
});
