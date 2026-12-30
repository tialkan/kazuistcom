import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { ayrilanMetinleri, kayitliMetin, kayitliyaYaz } from './_kazu-depo.ts';

/**
 * A reload, a tab the phone threw away, back and forward: the student lands in the text, not on a start screen that
 * looks as if the work were gone. The start screen names the draft first, and an unreadable record is said to be so.
 */
const CUMLE = 'Birinci söz ikinci söz';
const metin = (p: Page) => p.getByRole('textbox', { name: 'Metin', exact: true });
const devam = (p: Page) => p.getByRole('button', { name: 'Kaldığınız yerden devam edin' });
const kaydedildi = (p: Page) => expect(p.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');

async function yaz(page: Page, baslik = '') {
  await page.goto('/kazu');
  if (baslik) await page.getByLabel('Çalışmanın geçici başlığı').fill(baslik);
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await page.locator('.kazu-metin h2:has-text("Giriş") + p').click();
  await page.keyboard.type(CUMLE);
  await kaydedildi(page);
  await expect.poll(() => kayitliMetin(page)).toContain(CUMLE);
}

test('the desk has an address, and a reload stays in the text where the cursor was', async ({ page }) => {
  await yaz(page);
  await expect(page).toHaveURL(/\/kazu#masa$/);
  // between the second and the third word
  for (let i = 0; i < ' söz'.length + ' ikinci'.length; i++) await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(1300);
  await page.reload();
  await expect(metin(page)).toContainText(CUMLE);
  await expect(metin(page)).toBeFocused();
  await expect(devam(page)).toHaveCount(0);
  await page.keyboard.type(' yeni');
  await expect(metin(page)).toContainText('Birinci söz yeni ikinci söz');
});

test('back shows the start screen with the draft first, forward the text, and nothing is lost', async ({
  page,
}) => {
  await yaz(page, 'Kira uyarlaması');
  await page.keyboard.type(' son');
  await page.goBack();
  await expect(page).toHaveURL(/\/kazu$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.getByText('Kira uyarlaması', { exact: true })).toBeVisible();
  await page.goForward();
  await expect(metin(page)).toContainText(`${CUMLE} son`);
  await expect(page).toHaveURL(/#masa$/);
});

test('from another page, back returns to the text', async ({ page }) => {
  await yaz(page);
  await page.goto('/kazu/yol');
  await page.goBack();
  await expect(metin(page)).toContainText(CUMLE);
});

test('a new tab on the address of the desk opens the text, and #devam still works', async ({
  page,
  context,
}) => {
  await yaz(page);
  await page.close();
  for (const adres of ['/kazu#masa', '/kazu#devam']) {
    const p = await context.newPage();
    await p.goto(adres);
    await expect(metin(p)).toContainText(CUMLE);
    await expect(p).toHaveURL(/#masa$/);
    await p.close();
  }
});

test('the start screen is not shown while the text is on its way, even before any script runs', async ({
  page,
}) => {
  await page.route('**/_next/static/**/*.js', (r) => r.abort());
  await page.goto('/kazu#masa');
  await expect(page.getByText('Metniniz açılıyor.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ne yazıyoruz?' })).toBeHidden();
  await page.goto('/kazu');
  await expect(page.getByRole('heading', { name: 'Ne yazıyoruz?' })).toBeVisible();
  await expect(page.getByText('Metniniz açılıyor.')).toBeHidden();
});

test('back pressed before the page is ready still counts', async ({ page }) => {
  await yaz(page);
  await page.goto('/kazu');
  await devam(page).click();
  await expect(metin(page)).toBeVisible();
  let birak = () => {};
  const bekle = new Promise<void>((r) => (birak = r));
  await page.route('**/_next/static/**/*.js', async (r) => {
    await bekle;
    await r.continue();
  });
  await page.reload({ waitUntil: 'commit' });
  // The page's own history: page.goBack asks the browser, which may still be handing the tab to the reloaded document.
  await page.evaluate(() => history.back());
  birak();
  await expect(devam(page)).toBeVisible();
  await expect(metin(page)).toHaveCount(0);
});

test('the draft comes first: title or question, words, day; a new work is second and asks first', async ({
  page,
}) => {
  await yaz(page);
  const kelime = /(\d+) kelime/.exec((await page.locator('.kazu-durum__kelime').textContent()) ?? '')?.[1];
  await page.goto('/kazu');
  const kart = page.locator('.kazu-giris__yol');
  await expect(kart).toContainText('Tez, adı yok');
  await expect(kart).toContainText(`${kelime} kelime`);
  await expect(kart).toContainText(/Son kayıt: \d+ \S+ \d{4}/);
  await expect(page.locator('.kazu-birincil')).toHaveText('Kaldığınız yerden devam edin');
  // Above the choice of what to write.
  const y = async (s: ReturnType<Page['locator']>) => (await s.boundingBox())?.y ?? Number.NaN;
  expect(await y(devam(page))).toBeLessThan(await y(page.getByRole('radiogroup')));
  await expect(page.getByRole('button', { name: 'Yazmaya başla' })).toHaveCount(0);

  const indirme = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Yedeği indir' }).click();
  expect((await indirme).suggestedFilename()).toMatch(/^kazuist-yedek-.*\.json$/);

  let soru = '';
  page.once('dialog', (d) => {
    soru = d.message();
    void d.dismiss();
  });
  await page.getByRole('button', { name: 'Yeni çalışma başlat' }).click();
  await expect.poll(() => soru).toContain(`Tez, adı yok, ${kelime} kelime`);
  expect(soru).toContain('silinecek');
  expect(soru).toContain('Yedeği indir');
  await devam(page).click();
  await expect(metin(page)).toContainText(CUMLE);
});

test('an untitled draft is named by its research question', async ({ page }) => {
  await yaz(page);
  await page.getByRole('button', { name: /İddia kartı/ }).click();
  await page.getByLabel('Araştırma sorunuz ne?').fill('Kira artışı hangi koşulda uyarlanır?');
  await expect.poll(() => kayitliMetin(page)).toContain('hangi koşulda');
  await page.goto('/kazu');
  await expect(page.locator('.kazu-giris__yol')).toContainText('Kira artışı hangi koşulda uyarlanır?');
});

for (const [ad, veri] of [
  ['not JSON', 'bozuk{'],
  ['a record without a text', '{"tur":"tez","baslik":"x"}'],
] as const)
  test(`an unreadable record (${ad}) is said to be so, and no empty page is shown`, async ({
    page,
  }, info) => {
    await yaz(page);
    await page.goto('/kazu');
    await kayitliyaYaz(page, veri);
    await page.goto('/kazu/yol');
    await page.goto('/kazu#masa');
    await expect(page.getByRole('alert').filter({ hasText: 'açılamıyor' })).toBeVisible();
    await axeGate(page, info, 'start screen with an unreadable record');
    await expect(metin(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Yeni çalışma başlat' })).toBeVisible();
    expect(await kayitliMetin(page)).toBe(veri);
  });

test('a draft that was saved and cannot be found is not passed off as none', async ({ page }) => {
  await yaz(page);
  await page.goto('/kazu');
  await page.evaluate(
    () =>
      new Promise<void>((coz) => {
        const r = indexedDB.open('kazuist-kazu');
        r.onsuccess = () => {
          const tx = r.result.transaction('taslak', 'readwrite');
          tx.objectStore('taslak').clear();
          tx.oncomplete = () => {
            r.result.close();
            coz();
          };
        };
      }),
  );
  await page.goto('/kazu/yol');
  await page.goto('/kazu#masa');
  await expect(page.getByRole('alert').filter({ hasText: 'okunamıyor' })).toBeVisible();
  await expect(metin(page)).toHaveCount(0);
});

test('a new desk with nothing typed yet comes back with its title', async ({ page }) => {
  await page.goto('/kazu');
  await page.getByLabel('Çalışmanın geçici başlığı').fill('Kira uyarlaması');
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await kaydedildi(page);
  await page.reload();
  await expect(metin(page)).toBeVisible();
  await expect(page.getByLabel('Çalışmanın geçici başlığı')).toHaveValue('Kira uyarlaması');
});

test('a new work over an unreadable record keeps that record aside', async ({ page }) => {
  await yaz(page);
  await page.goto('/kazu');
  await kayitliyaYaz(page, '{"tur":"tez","baslik":"eski"}');
  await page.goto('/kazu/yol');
  await page.goto('/kazu');
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Yeni çalışma başlat' }).click();
  await expect(metin(page)).toBeVisible();
  await kaydedildi(page);
  expect(JSON.stringify(await ayrilanMetinleri(page))).toContain('eski');
});

test('a jump inside the page leaves the desk where it is, and #devam does not scroll', async ({ page }) => {
  await yaz(page);
  await page.evaluate(() => (location.hash = 'icerik'));
  await expect(page).toHaveURL(/#masa$/);
  await expect(metin(page)).toContainText(CUMLE);
  await page.setViewportSize({ width: 375, height: 500 });
  await page.goto('/kazu/yol');
  await page.goto('/kazu#devam');
  await expect(metin(page)).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('back while the desk is still on its way keeps the start screen', async ({ page }) => {
  await yaz(page);
  await page.goto('/kazu');
  await expect(devam(page)).toBeEnabled();
  let birak = () => {};
  const bekle = new Promise<void>((r) => (birak = r));
  let istek = false;
  await page.route('**/_next/static/**/*.js', async (r) => {
    istek = true;
    await bekle;
    await r.continue();
  });
  await page.evaluate(() => {
    history.pushState(null, '', '#masa');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect.poll(() => istek).toBe(true);
  await page.goBack();
  birak();
  await page.waitForLoadState('networkidle');
  await expect(devam(page)).toBeVisible();
  await expect(metin(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/kazu$/);
});

test('nothing jumps on the start screen of a returning student, and the page reports no error', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const hatalar: string[] = [];
  page.on('pageerror', (e) => hatalar.push(e.message));
  // WebKit reports the viewport key it does not know as an error; nothing is wrong with the page.
  page.on('console', (m) =>
    m.type() === 'error' && !m.text().includes('interactive-widget') ? hatalar.push(m.text()) : null,
  );
  await yaz(page);
  await page.addInitScript(() => {
    const w = window as unknown as { kayma: number };
    w.kayma = 0;
    // Only Chromium reports layout shifts.
    if (PerformanceObserver.supportedEntryTypes.includes('layout-shift'))
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) w.kayma += (e as unknown as { value: number }).value;
      }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/kazu');
  await expect(devam(page)).toBeEnabled();
  expect(await page.evaluate(() => (window as unknown as { kayma: number }).kayma)).toBeLessThan(0.02);
  await page.getByRole('link', { name: 'Tez yol haritamı aç' }).click();
  await expect(page).toHaveURL(/\/kazu\/yol$/);
  await page.goBack();
  await expect(devam(page)).toBeEnabled();
  expect(hatalar).toEqual([]);
});

for (const width of WIDTHS)
  test(`the start screen with a draft fits at ${width} px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 800 });
    await yaz(page, 'Kira uyarlaması');
    await page.goto('/kazu');
    await expect(devam(page)).toBeInViewport();
    await axeGate(page, info, `start screen with a draft at ${width}`);
    await info.attach(`start ${width}.png`, { body: await page.screenshot(), contentType: 'image/png' });
  });
