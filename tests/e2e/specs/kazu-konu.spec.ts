import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page, type Route } from '@playwright/test';
import { asamaAc, yedegiAc } from './_kazu-yol.ts';
import { axeGate, WIDTHS } from './_axe.ts';

/**
 * Finding a topic (/kazu/konu): seven questions without AI, on a phone and with a keyboard only, nothing lost between two
 * tabs or after leaving, nothing sent anywhere, and the question handed to the road map only when the student says so.
 */
const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const KONU = 'kazu.konu.v1';
const YOL = 'kazu.yol.v1';
const TELEFON = { width: 375, height: 667 };
const SORULAR = [
  'Sizi ne şaşırttı?',
  'Bu kimin sorunu?',
  'Bunun nesi anlaşılamıyor?',
  'En yakın iki çalışma',
  'Hangi kaynağa ya da veriye ulaşabilirsiniz?',
  'Süreniz ve bilginiz yeter mi?',
  'Şimdi tek soruya indirin',
] as const;
const ALANLAR = ['sasirtan', 'kim', 'tartisma', 'yakin1', 'yakin2', 'kaynak', 'sure', 'soru'] as const;
/** As long as the page of the advisor allows without a note (konu.ts, SAYFALIK). */
const UZUN = 'Grup ödevinde öğretmenlerin değerlendirmeyi nasıl yaptığını merak ediyorum. '
  .repeat(4)
  .slice(0, 299);

const baslik = (p: Page) => p.getByRole('heading', { level: 1 });
const ileri = (p: Page) => p.getByRole('button', { name: /^Kaydet, / });
const kutu = (p: Page, n = 0) => p.locator('.konu-ic textarea').nth(n);
const kayit = (p: Page, anahtar = KONU) => p.evaluate((k) => localStorage.getItem(k) ?? '', anahtar);
const koy = (p: Page, anahtar: string, v: unknown) =>
  p.evaluate(([k, x]) => localStorage.setItem(k, x), [anahtar, JSON.stringify(v)] as const);
const aday = (id: string, metin: (alan: string) => string) => ({
  id,
  cevap: Object.fromEntries(ALANLAR.map((a) => [a, metin(a)])),
  is: {},
  denetim: {},
});
const konuKaydi = (adaylar: object[], adim: number, id = 'a') => ({
  surum: 1,
  adaylar,
  kalanlar: [],
  konum: { aday: id, adim },
});
const yolculuk = (soru?: string) => ({
  duzey: 'yl',
  yariyil: 2,
  durumSoruldu: true,
  tamam: { danisman: true },
  isler: {},
  alanlar: { 'konu.sinir': 'Yalnız bir okul', ...(soru ? { 'konu.soru': soru } : {}) },
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
});
const boy = (p: Page) => p.locator('.kazu').evaluate((e) => e.scrollHeight);

async function ac(context: BrowserContext, sagir = false) {
  const p = await context.newPage();
  if (sagir)
    await p.addInitScript(() =>
      window.addEventListener('storage', (e) => e.stopImmediatePropagation(), { capture: true }),
    );
  await p.goto('/kazu/konu', HAZIR);
  await expect(
    ileri(p)
      .or(baslik(p).filter({ hasText: 'Aday' }))
      .first(),
  ).toBeEnabled();
  return p;
}

test('seven questions with the keyboard on a phone; no AI and no word leaves the browser', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize(TELEFON);
  const istekler: { url: string; method: string; govde: string }[] = [];
  page.on('request', (r) => istekler.push({ url: r.url(), method: r.method(), govde: r.postData() ?? '' }));
  await page.goto('/kazu/konu');
  await expect(ileri(page)).toBeEnabled();
  let n = 0;
  for (const [i, soru] of SORULAR.entries()) {
    // The heading says where one is, and after a step it is where the focus is.
    await expect(baslik(page)).toHaveAccessibleName(`Soru ${i + 1} / 7 ${soru}`);
    if (i) await expect(baslik(page)).toBeFocused();
    else await baslik(page).focus();
    if (i === 3) await expect(page.getByRole('link', { name: /DergiPark/ })).toBeVisible();
    expect(await boy(page), soru).toBeLessThanOrEqual(2 * TELEFON.height);
    if (i === 6) for (let k = 0; k < 6; k++) await page.keyboard.press('Tab');
    for (let k = 0; k < (i === 3 ? 2 : 1); k++) {
      await page.keyboard.press('Tab');
      await page.keyboard.type(`gizlisöz${n} cevabı`);
      n++;
    }
    await page.keyboard.press('Tab');
    await expect(ileri(page)).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(baslik(page)).toHaveText('Aday konularınız');
  await expect(baslik(page)).toBeFocused();
  await expect(page.getByRole('radio')).toBeChecked();
  for (let k = 0; k < 4; k++) await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.getByRole('checkbox').first()).toBeChecked();
  expect(await boy(page)).toBeLessThanOrEqual(2 * TELEFON.height);
  const inen = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Danışmana götüreceğim sayfayı indir' }).click();
  expect((await inen).suggestedFilename()).toBe('Danışman görüşmesi konu adayım.docx');
  await expect(page.getByText('Word dosyası indirildi.')).toBeVisible();

  expect(n).toBe(8);
  const own = new URL(baseURL ?? page.url()).origin;
  expect(istekler.length).toBeGreaterThan(3);
  for (const r of istekler) {
    if (r.url.startsWith('blob:')) continue;
    expect(new URL(r.url).origin, r.url).toBe(own);
    expect(r.method, r.url).toBe('GET');
    expect(new URL(r.url).pathname).not.toMatch(/^\/api\/v1\//);
    expect(decodeURIComponent(r.url) + r.govde).not.toContain('gizlisöz');
  }
});

test('"nothing comes to mind" gives a small job, and a student who leaves goes on where they were', async ({
  page,
}) => {
  await page.goto('/kazu/konu');
  await expect(ileri(page)).toBeEnabled();
  // Looking at the page stores nothing.
  expect(await kayit(page)).toBe('');
  // An empty answer does not go on; it leads to the job.
  await ileri(page).click();
  await expect(page.getByRole('heading', { name: 'O zaman küçük bir iş' })).toBeFocused();
  await expect(page.getByText('son on tezin adına bakın')).toBeVisible();
  await expect(baslik(page)).toContainText('Soru 1 / 7');
  await page.getByRole('button', { name: 'Bu işi sonra yapacağım, geç' }).click();
  await expect(baslik(page)).toContainText('Soru 2 / 7');
  await kutu(page).fill('Yarıda kalan cümle');
  await page.reload();
  await expect(baslik(page)).toContainText('Soru 2 / 7');
  await expect(kutu(page)).toHaveValue('Yarıda kalan cümle');
  await page.locator('summary', { hasText: 'Yazdıklarım: 1 / 7' }).click();
  await expect(page.getByRole('listitem').first()).toContainText('Yapılacak iş');
  await page.getByRole('button', { name: 'Araştırma sorum' }).click();
  await expect(page.getByRole('listitem').nth(1)).toContainText('Yarıda kalan cümle');
});

test('the question goes to the road map when asked, and never over another one without a yes', async ({
  page,
}) => {
  await page.goto('/kazu/konu', HAZIR);
  await koy(page, KONU, konuKaydi([aday('a', (x) => `${x} sözü?`)], 7));
  await page.reload(HAZIR);
  const yaz = page.getByRole('button', { name: 'Bu soruyu yol haritama yaz' });
  await yaz.click();
  await expect(page.getByText('Bu tarayıcıda yol haritanız yok.')).toBeVisible();
  expect(await kayit(page)).toContain('"secilen":"a"');
  await expect(page.getByRole('link', { name: 'Yol haritamı kur' })).toHaveAttribute('href', '/kazu/yol');
  expect(await kayit(page, YOL)).toBe('');

  // The road map is set up later; the candidate has waited.
  await koy(page, YOL, yolculuk('Eski soru?'));
  await page.reload(HAZIR);
  await yaz.click();
  const sor = page.getByRole('group', { name: /Yol haritanızda başka bir soru yazılı/ });
  await expect(sor).toBeFocused();
  await expect(sor).toContainText('Eski soru?');
  await sor.getByRole('button', { name: 'Eskisi kalsın' }).click();
  await expect(yaz).toBeFocused();
  expect(await kayit(page, YOL)).toContain('Eski soru?');
  await yaz.click();
  await sor.getByRole('button', { name: 'Yerine bunu yaz' }).click();
  await expect(page.getByText('Soru yol haritanıza yazıldı.')).toBeVisible();
  // The other answers are shown first; saying no writes nothing.
  const obur = page.getByRole('group', {
    name: 'Öbür cevaplarınız da yol haritanızdaki boş yerlere yazılsın mı?',
  });
  await expect(obur).toContainText('sasirtan sözü?');
  await expect(obur).not.toContainText('kim sözü?');
  await obur.getByRole('button', { name: 'Yazma' }).click();
  await expect(obur).toHaveCount(0);
  await expect(yaz).toBeFocused();
  await page.locator('summary', { hasText: 'Ayrı kalan yazılar: 1' }).click();
  await expect(page.getByText('Eski soru?')).toBeVisible();

  await page.getByRole('link', { name: 'Yol haritamı aç' }).click();
  await asamaAc(page, 'Tez konusu ve araştırma sorusu');
  await expect(page.getByLabel('Araştırma sorunuz')).toHaveValue('soru sözü?');
  await expect(page.getByLabel(/Neyi kapsam dışında/)).toHaveValue('Yalnız bir okul');
  // The page says that the backup does not hold the candidates; it does not.
  await yedegiAc(page);
  const inen = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Yedeği indir' }).click();
  const dosya = test.info().outputPath('yedek.json');
  await (await inen).saveAs(dosya);
  const yedek = readFileSync(dosya, 'utf8');
  expect(yedek).toContain('soru sözü?');
  expect(yedek).not.toContain('sasirtan sözü?');
});

test('an open road map takes the question over as another tab’s change', async ({ context }) => {
  const p = await ac(context);
  await koy(p, KONU, konuKaydi([aday('a', () => 'Aktarılan soru?')], 7));
  await koy(p, YOL, yolculuk());
  await p.reload(HAZIR);
  const yol = await context.newPage();
  await yol.goto('/kazu/yol', HAZIR);
  await asamaAc(yol, 'Tez konusu ve araştırma sorusu');
  await expect(yol.getByLabel('Araştırma sorunuz')).toHaveValue('');
  await p.getByRole('button', { name: 'Bu soruyu yol haritama yaz' }).click();
  await expect(yol.getByLabel('Araştırma sorunuz')).toHaveValue('Aktarılan soru?');
});

test('two tabs lose nothing: one follows the other, and one that heard nothing keeps both sentences', async ({
  context,
}) => {
  const a = await ac(context);
  await kutu(a).fill('Birinci sekmenin sözü');
  const b = await ac(context);
  await expect(kutu(b)).toHaveValue('Birinci sekmenin sözü');
  await kutu(b).fill('İkinci sekmede düzeltildi');
  await expect(kutu(a)).toHaveValue('İkinci sekmede düzeltildi');

  const sagir = await ac(context, true);
  await kutu(a).fill('Öbür sekmenin son sözü');
  await kutu(sagir).fill('Duymayan sekmenin sözü');
  await expect(kutu(sagir)).toHaveValue('Duymayan sekmenin sözü');
  await expect(sagir.getByText('Bu cevap başka bir sekmede de değişti.')).toBeVisible();
  for (const s of ['Öbür sekmenin son sözü', 'Duymayan sekmenin sözü']) expect(await kayit(a)).toContain(s);
  await sagir.locator('summary', { hasText: 'Ayrı kalan yazılar: 1' }).click();
  await sagir.getByRole('button', { name: 'Bunu kullan' }).click();
  await expect(kutu(sagir)).toHaveValue('Öbür sekmenin son sözü');
  await expect(kutu(a)).toHaveValue('Öbür sekmenin son sözü');
});

/** Holds back the scripts that are not in the page's own HTML: the page in use, loaded after the first question. */
async function sonrakiBetikler(p: Page, ne: (r: Route) => Promise<void>) {
  const ilkler = new Set<string>();
  await p.route('**/kazu/konu', async (r) => {
    const yanit = await r.fetch();
    for (const m of (await yanit.text()).matchAll(/static\/chunks\/([^"\\]+\.js)/g)) ilkler.add(m[1] ?? '');
    await r.fulfill({ response: yanit });
  });
  await p.route('**/_next/static/chunks/*.js', (r) =>
    ilkler.has(r.request().url().split('/').pop() ?? '') ? r.continue() : ne(r),
  );
}

test('the first question is read before the page in use arrives, and an open part and the focus stay', async ({
  page,
}) => {
  let birak = () => {};
  const bekle = new Promise<void>((r) => (birak = r));
  await sonrakiBetikler(page, async (r) => {
    await bekle;
    await r.continue();
  });
  await page.goto('/kazu/konu', HAZIR);
  await expect(baslik(page)).toContainText(SORULAR[0]);
  await expect(kutu(page)).toBeDisabled();
  const ornek = page.locator('.konu-ic details').first();
  await ornek.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(ornek).toHaveAttribute('open', '');
  const once = await boy(page);
  birak();
  await expect(kutu(page)).toBeEnabled();
  await expect(ornek).toHaveAttribute('open', '');
  await expect(ornek.locator('summary')).toBeFocused();
  expect(await boy(page)).toBe(once);
});

test('when the page in use does not arrive, the reader is told and can ask again', async ({ page }) => {
  let kes = true;
  await sonrakiBetikler(page, (r) => (kes ? r.abort() : r.continue()));
  await page.goto('/kazu/konu', HAZIR);
  const yeniden = page.locator('.konu-ic').getByRole('button', { name: 'Yeniden dene' });
  await expect(yeniden).toBeVisible();
  await expect(baslik(page)).toContainText(SORULAR[0]);
  kes = false;
  await yeniden.click();
  await expect(kutu(page)).toBeEnabled();
});

test('a record of a later version is given as a file before anything is written over it', async ({
  page,
}) => {
  await page.goto('/kazu/konu', HAZIR);
  await koy(page, KONU, { surum: 9, adaylar: 'yeni biçim' });
  await page.reload(HAZIR);
  await expect(page.getByText('açılamayan bir konu kaydı var')).toBeVisible();
  await kutu(page).fill('Beklerken yazılan');
  expect(await kayit(page)).toContain('yeni biçim');
  const inen = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Kaydı dosya olarak indir ve yeniden başla' }).click();
  const dosya = test.info().outputPath('kayit.json');
  await (await inen).saveAs(dosya);
  expect(readFileSync(dosya, 'utf8')).toContain('yeni biçim');
  await expect.poll(() => kayit(page)).toContain('Beklerken yazılan');
});

for (const width of WIDTHS)
  test(`three full candidates at ${width}px: axe, overflow and at most two screens of a phone`, async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: width === 375 ? 667 : 900 });
    await page.goto('/kazu/konu', HAZIR);
    await axeGate(page, info, 'first question');
    const ornek = page.locator('summary', { hasText: 'İyi ve zayıf örnek' });
    await expect(page.locator('details[open]')).toHaveCount(0);
    await ornek.click();
    await axeGate(page, info, 'examples open');
    for (const adim of [0, 3, 6, 7]) {
      await koy(
        page,
        KONU,
        konuKaydi(
          ['a', 'b', 'c'].map((id) => aday(id, () => UZUN)),
          adim,
        ),
      );
      await page.reload(HAZIR);
      await expect(baslik(page)).toContainText(adim === 7 ? 'Aday' : `Soru ${adim + 1} / 7`);
      if (adim === 3) await expect(page.getByRole('link', { name: /DergiPark/ })).toBeVisible();
      // The tallest state of a question: the small job is open too.
      if (adim === 3) await page.getByRole('button', { name: 'Aklıma bir şey gelmiyor' }).click();
      await axeGate(page, info, `step ${adim}`);
      if (width === 375) expect(await boy(page), `step ${adim}`).toBeLessThanOrEqual(1311);
    }
    await expect(page.getByRole('radio')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Başka bir aday ekle' })).toHaveCount(0);
    page.on('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: 'Bu adayı sil' }).click();
    await expect(page.getByRole('radio')).toHaveCount(2);
    await page.getByRole('button', { name: 'Başka bir aday ekle' }).click();
    await expect(baslik(page)).toContainText('Soru 1 / 7');
    await expect(kutu(page)).toHaveValue('');
  });

test('the other answers fill the empty places of the road map after they were shown, and no full one', async ({
  page,
}, info) => {
  await page.goto('/kazu/konu', HAZIR);
  await koy(page, KONU, konuKaydi([aday('a', (x) => `${x} sözü?`)], 7));
  const y = yolculuk();
  await koy(page, YOL, { ...y, alanlar: { ...y.alanlar, 'konu.kaynak': 'Kendi kaynağım' } });
  await page.reload(HAZIR);
  await page.getByRole('button', { name: 'Bu soruyu yol haritama yaz' }).click();
  const obur = page.getByRole('group', { name: /Öbür cevaplarınız/ });
  await expect(obur.locator('dt')).toHaveCount(2);
  await axeGate(page, info, 'answers offered');
  expect(await kayit(page, YOL)).not.toContain('sasirtan sözü?');
  await obur.getByRole('button', { name: 'Bunları yaz' }).click();
  await expect(page.getByText('Cevaplarınız yol haritanıza yazıldı.')).toBeVisible();
  const { alanlar } = JSON.parse(await kayit(page, YOL)) as { alanlar: Record<string, string> };
  expect(alanlar).toEqual({
    'konu.sinir': 'Yalnız bir okul',
    'konu.kaynak': 'Kendi kaynağım',
    'konu.soru': 'soru sözü?',
    'konu.gozlem': 'sasirtan sözü?\ntartisma sözü?',
    'konu.yakin': 'yakin1 sözü?\nyakin2 sözü?',
  });
});

test('a candidate chosen before there was a road map is offered there once', async ({ page }, info) => {
  await page.goto('/kazu/konu', HAZIR);
  await koy(page, KONU, { ...konuKaydi([aday('a', (x) => `${x} sözü?`)], 7), secilen: 'a' });
  await page.goto('/kazu/yol', HAZIR);
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  const teklif = page.getByRole('group', { name: /Konu bulmada seçtiğiniz aday/ });
  // Closed at first; what would be written is seen before the button that writes it.
  await expect(teklif.getByRole('button', { name: 'Bunları yaz' })).toHaveCount(0);
  await axeGate(page, info, 'candidate offered, closed');
  await teklif.getByRole('button', { name: 'Yazılacakları göster' }).click();
  await expect(teklif).toBeFocused();
  await expect(teklif.locator('dd').first()).toHaveText('soru sözü?');
  await axeGate(page, info, 'candidate offered');
  expect(await kayit(page, YOL)).not.toContain('soru sözü?');
  await teklif.getByRole('button', { name: 'Bunları yaz' }).click();
  await expect(teklif).toHaveCount(0);
  await expect.poll(() => kayit(page, YOL)).toContain('soru sözü?');
  await page.reload(HAZIR);
  await expect(page.getByRole('region', { name: 'Şimdi' })).toBeVisible();
  await expect(teklif).toHaveCount(0);
});

test('a long candidate is offered with the road map, small and without moving the page', async ({ page }) => {
  await page.setViewportSize(TELEFON);
  await page.goto('/kazu/konu', HAZIR);
  await koy(page, KONU, { ...konuKaydi([aday('a', () => UZUN)], 7), secilen: 'a' });
  await koy(page, YOL, yolculuk());
  await page.addInitScript(() => {
    const w = window as unknown as { kayma: number };
    w.kayma = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) w.kayma += (e as PerformanceEntry & { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/kazu/yol');
  const teklif = page.getByRole('group', { name: /Konu bulmada seçtiğiniz aday/ });
  await expect(teklif).toBeVisible();
  expect((await teklif.boundingBox())?.height).toBeLessThan(200);
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(() => (window as unknown as { kayma: number }).kayma)).toBeLessThan(0.01);
});

test('the back button goes to the question before, and the address holds only a number', async ({ page }) => {
  await page.goto('/kazu', HAZIR);
  await page.goto('/kazu/konu', HAZIR);
  await expect(ileri(page)).toBeEnabled();
  const adresler: string[] = [];
  for (let i = 0; i < 3; i++) {
    await kutu(page).fill(`Gizli cevap ${i}`);
    await ileri(page).click();
    await expect(baslik(page)).toContainText(`Soru ${i + 2} / 7`);
    adresler.push(new URL(page.url()).hash);
  }
  expect(adresler).toEqual(['#2', '#3', '#4']);
  await page.goBack();
  await expect(baslik(page)).toContainText('Soru 3 / 7');
  await expect(baslik(page)).toBeFocused();
  await expect(kutu(page)).toHaveValue('Gizli cevap 2');
  await page.reload();
  await expect(baslik(page)).toContainText('Soru 3 / 7');
  await page.goBack();
  await page.goBack();
  await expect(baslik(page)).toContainText('Soru 1 / 7');
  await page.goForward();
  await expect(baslik(page)).toContainText('Soru 2 / 7');
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/kazu$/);
});
