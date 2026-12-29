/**
 * Without an account the backup file is the only way to another device, also for a student who has nothing but a topic:
 * found on one device, saved from the topic page, opened in an empty browser.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';

const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const KONU = 'kazu.konu.v1';
const AYRI = 'kazu.konu.ayrilan.v1';
const SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

const baslik = (p: Page) => p.getByRole('heading', { level: 1 });
const ileri = (p: Page) => p.getByRole('button', { name: /^Kaydet, / });
const kutu = (p: Page) => p.locator('.konu-ic textarea').first();
const kayit = (p: Page, k = KONU) => p.evaluate((x) => localStorage.getItem(x) ?? '', k);
const dosyaAc = (p: Page) => p.locator('.kazu-yedekten input');
const aday = (id: string, soru: string) => ({ id, cevap: { soru }, is: {}, denetim: {} });
const konu = (adaylar: object[], adim = 7) => ({
  surum: 1,
  adaylar,
  kalanlar: [],
  konum: { aday: 'a', adim },
});
const yedek = (ek: object) => ({
  name: 'yedek.json',
  mimeType: 'application/json',
  buffer: Buffer.from(
    JSON.stringify({
      bicim: 'kazuist-yedek',
      surum: 1,
      tarih: '2026-12-01T10:00:00.000Z',
      baslik: '',
      taslak: null,
      yolculuk: null,
      ...ek,
    }),
  ),
});
async function indir(p: Page, ad: string) {
  const inen = p.waitForEvent('download');
  await p.getByRole('button', { name: 'Yedeği indir' }).click();
  const yol = test.info().outputPath(ad);
  await (await inen).saveAs(yol);
  return yol;
}
/** Another device: a browser that has never been here, unless `ilk` says what it holds. */
async function cihaz(browser: Browser, baseURL: string | undefined, ilk: Record<string, unknown> = {}) {
  const c = await browser.newContext({ baseURL: baseURL ?? '', locale: 'tr-TR' });
  const p = await c.newPage();
  if (Object.keys(ilk).length) {
    await p.goto('/hukuki/cerezler', HAZIR);
    await p.evaluate(
      (v) => {
        for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x);
      },
      Object.fromEntries(
        Object.entries(ilk).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]),
      ),
    );
  }
  await p.goto('/kazu/konu', HAZIR);
  await expect(dosyaAc(p)).toBeAttached({ timeout: 15_000 });
  return p;
}

test('a topic found on one device goes on in an empty browser, with no draft and no request', async ({
  browser,
  baseURL,
}) => {
  const a = await cihaz(browser, baseURL);
  // Nothing to lose yet: no word about backups, but a file can be opened.
  await expect(a.getByRole('button', { name: 'Yedeği indir' })).toHaveCount(0);
  const giden: string[] = [];
  for (const m of ['Parkta boş bank yok.', 'Belediye plancısının.']) {
    await kutu(a).fill(m);
    await ileri(a).click();
  }
  await expect(baslik(a)).toContainText('Soru 3 / 7');
  await a.evaluate((k) => {
    localStorage.setItem(k, '["{açılamayan kayıt"]');
    localStorage.setItem('kazu.yz.kural.v1', '{"cevap":"izin","tarih":"2026-12-01"}');
  }, AYRI);
  a.on('request', (r) => r.method() !== 'GET' && giden.push(r.url()));
  await expect(a.locator('.kazu-yedek')).toContainText('Henüz yedek indirmediniz.');
  const dosya = await indir(a, 'yedek.json');
  await expect(a.locator('.kazu-yedek')).toContainText('Son yedek: bugün.');
  // The university's rule and the consent about AI stay out of the file, as before.
  expect(readFileSync(dosya, 'utf8')).not.toContain('"cevap":"izin"');
  expect(giden).toEqual([]);

  const b = await cihaz(browser, baseURL);
  b.on('dialog', () => expect('a question').toBe('not asked in an empty browser'));
  await dosyaAc(b).setInputFiles(dosya);
  // Where the student was on the other device.
  await expect(baslik(b)).toContainText('Soru 3 / 7');
  await expect(b.getByText('Yedekteki aday konularınız bu tarayıcıya alındı')).toBeVisible();
  expect(await kayit(b)).toContain('Belediye plancısının.');
  expect(await kayit(b, AYRI)).toContain('{açılamayan kayıt');
  await b.getByRole('button', { name: 'Önceki soru' }).click();
  await expect(kutu(b)).toHaveValue('Belediye plancısının.');
  await b.reload(HAZIR);
  await expect(kutu(b)).toHaveValue('Belediye plancısının.');
});

test('candidates that are here are never replaced: it asks, adds, and sets a different answer aside', async ({
  browser,
  baseURL,
}) => {
  const p = await cihaz(browser, baseURL, { [KONU]: konu([aday('a', 'Buradaki soru?')]) });
  await expect(p.getByRole('radio')).toHaveCount(1);
  const once = await kayit(p);
  const dosya = yedek({ konu: konu([aday('a', 'Yedekteki soru?'), aday('b', 'Öbür aday?')]) });
  let sorulan = '';
  p.once('dialog', (d) => {
    sorulan = d.message();
    void d.dismiss();
  });
  await dosyaAc(p).setInputFiles(dosya);
  await expect.poll(() => sorulan).toContain('1 Aralık 2026');
  expect(await kayit(p)).toBe(once);
  p.once('dialog', (d) => void d.accept());
  await dosyaAc(p).setInputFiles(dosya);
  await expect(p.getByRole('radio')).toHaveCount(2);
  await expect(p.locator('.konu-adaylar')).toContainText('Buradaki soru?');
  await p.locator('summary', { hasText: 'Ayrı kalan yazılar: 1' }).click();
  await expect(p.getByText('Yedekteki soru?')).toBeVisible();
  await expect(p.getByText('yedekten gelen')).toBeVisible();
});

test('a file with candidates this page cannot read changes nothing, and an older file opens as before', async ({
  browser,
  baseURL,
}) => {
  const p = await cihaz(browser, baseURL, { [KONU]: konu([aday('a', 'Buradaki soru?')]) });
  const once = await kayit(p);
  const yolculuk = {
    duzey: 'yl',
    yariyil: 2,
    tamam: {},
    isler: {},
    alanlar: { 'konu.soru': 'Yoldaki soru?' },
    yeterlikTarihi: '',
    duzeltmeTarihi: '',
    yorumlar: {},
  };
  await dosyaAc(p).setInputFiles(yedek({ yolculuk, konu: { surum: 9, adaylar: [] } }));
  await expect(p.getByText('Bu yedek başka bir sürümle yazılmış')).toBeVisible();
  expect(await kayit(p)).toBe(once);
  expect(await kayit(p, 'kazu.yol.v1')).toBe('');
  await dosyaAc(p).setInputFiles(yedek({ yolculuk }));
  await expect(p.getByText('Yedekteki tez yol haritası açıldı.')).toBeVisible();
  expect(await kayit(p, 'kazu.yol.v1')).toContain('Yoldaki soru?');
  expect(await kayit(p)).toBe(once);
});

test('Safari is told about its seven days on the topic page too', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ baseURL: baseURL ?? '', userAgent: SAFARI });
  const p = await c.newPage();
  await p.goto('/kazu/konu', HAZIR);
  await expect(ileri(p)).toBeEnabled();
  await kutu(p).fill('Bir şey');
  await expect(p.locator('.kazu-yedek')).toContainText('Safari, 7 gün açmadığınız sitelerin verisini siler.');
});

for (const w of WIDTHS)
  test(`the backup on the topic page at ${w} px`, async ({ browser, baseURL }, info) => {
    const p = await cihaz(browser, baseURL);
    await p.setViewportSize({ width: w, height: w === 375 ? 667 : 900 });
    await dosyaAc(p).scrollIntoViewIfNeeded();
    await p.screenshot({ path: info.outputPath(`bos-${w}.png`) });
    await dosyaAc(p).setInputFiles(yedek({ konu: konu([aday('a', 'Yedekteki soru?')]) }));
    await expect(baslik(p)).toHaveText('Aday konularınız');
    await expect(baslik(p)).toBeFocused();
    await axeGate(p, info, `konu yedeği, ${w}`);
    await p.locator('.konu-yedek').scrollIntoViewIfNeeded();
    await p.screenshot({ path: info.outputPath(`liste-${w}.png`) });
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
  });
