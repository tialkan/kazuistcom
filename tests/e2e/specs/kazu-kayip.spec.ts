/**
 * Roadmap 1.4, "nothing written is lost": two tabs, a closing tab, a full storage and a change of device, each with
 * every typed word accounted for. Also the protections around them.
 */
import { readFileSync } from 'node:fs';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { adresiDogrula } from './_eposta.ts';
import { ayrilanMetinleri, kayitliMetin } from './_kazu-depo.ts';

const metin = (p: Page) => p.getByRole('textbox', { name: 'Metin', exact: true });
const ilkParagraf = (p: Page) => metin(p).locator('p').first();
const basligi = (p: Page) => p.getByRole('textbox', { name: 'Çalışmanın geçici başlığı' });
const durum = (p: Page) => p.locator('.kazu-durum');
const devam = (p: Page) => p.getByRole('button', { name: 'Kaldığınız yerden devam edin' });
const burada = (p: Page) => p.getByRole('button', { name: 'Burada yaz', exact: true });

async function yeni(p: Page, baslik = 'Kayıp denemesi') {
  await p.goto('/kazu');
  await basligi(p).fill(baslik);
  // With a saved draft the button says that the work will be a new one.
  await p.getByRole('button', { name: /^(Yazmaya başla|Yeni çalışma başlat)$/ }).click();
  await ilkParagraf(p).click();
}
async function yaz(p: Page, s: string) {
  await p.bringToFront();
  await ilkParagraf(p).click();
  await p.keyboard.press('End');
  await p.keyboard.type(s);
}
const kaydedildi = (p: Page) => expect(durum(p)).toContainText('Bu cihazda kaydedildi');
const axe = async (p: Page) =>
  expect(
    (await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()).violations,
  ).toEqual([]);

async function ikinciSekme(context: BrowserContext) {
  const b = await context.newPage();
  await b.goto('/kazu');
  await devam(b).click();
  await expect(metin(b)).toBeVisible();
  return b;
}

test('two tabs: the second only reads until it takes over, and no word is lost either way', async ({
  context,
}) => {
  const a = await context.newPage();
  await yeni(a);
  await a.keyboard.type('bir iki ');
  await kaydedildi(a);

  const b = await ikinciSekme(context);
  await expect(b.getByText('başka bir sekmede açık')).toBeVisible();
  await expect(metin(b)).toHaveAttribute('contenteditable', 'false');
  await expect(basligi(b)).toHaveAttribute('readonly', '');
  await expect(b.getByRole('complementary', { name: 'Kazu' })).toBeHidden();
  await axe(b);

  // Typed in the first tab just before the takeover, inside the autosave delay.
  await yaz(a, 'son-saniye');
  await burada(b).click();
  await expect(metin(b)).toContainText('bir iki son-saniye');
  await expect(metin(b)).toHaveAttribute('contenteditable', 'true');
  await expect(metin(a)).toHaveAttribute('contenteditable', 'false');
  await expect(a.getByText('başka bir sekmede açık')).toBeVisible();

  await yaz(b, ' uc');
  await burada(a).click();
  await expect(metin(a)).toContainText('bir iki son-saniye uc');
  await expect(metin(b)).toHaveAttribute('contenteditable', 'false');
  await expect.poll(() => kayitliMetin(a)).toContain('bir iki son-saniye uc');

  // Starting another draft in the second tab asks first and leaves the first one alone on "no".
  await b.goto('/kazu');
  b.once('dialog', (d) => void d.dismiss());
  await b.getByRole('button', { name: 'Yeni çalışma başlat' }).click();
  await expect(metin(a)).toHaveAttribute('contenteditable', 'true');
});

test('two tabs without Web Locks: the one that fell behind writes nothing over the other and keeps its text', async ({
  context,
}) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
  const a = await context.newPage();
  await yeni(a);
  await a.keyboard.type('ortak ');
  await kaydedildi(a);
  const b = await ikinciSekme(context);
  await expect(metin(b)).toHaveAttribute('contenteditable', 'true');

  await yaz(b, 'ikinci-sekmede');
  await expect.poll(() => kayitliMetin(b)).toContain('ikinci-sekmede');
  await yaz(a, 'birinci-sekmede');
  await expect(a.getByText('Bu taslak başka bir sekmede değişti.')).toBeVisible();
  await expect(metin(a)).toHaveAttribute('contenteditable', 'false');
  expect(await kayitliMetin(a)).toContain('ikinci-sekmede');
  expect(await kayitliMetin(a)).not.toContain('birinci-sekmede');
  await expect.poll(() => ayrilanMetinleri(a)).toContain('birinci-sekmede');

  // Both texts can be reached: the newest one here, the other from the kept copies on the start screen.
  await a.getByRole('button', { name: 'Güncel metni aç' }).click();
  await expect(metin(a)).toContainText('ikinci-sekmede');
  await a.goto('/kazu');
  await expect(a.getByRole('heading', { name: 'Ayrı kalan kopyalar' })).toBeVisible();
  await axe(a);
  await a.getByRole('button', { name: 'Bunu aç' }).click();
  await expect(metin(a)).toContainText('birinci-sekmede');
});

test('two tabs: a tab that does not answer can be overruled, and it stops writing', async ({ context }) => {
  const a = await context.newPage();
  // this tab never hears the others
  await a.addInitScript(() => {
    window.BroadcastChannel = class {
      postMessage() {}
      addEventListener() {}
      removeEventListener() {}
      close() {}
    } as unknown as typeof BroadcastChannel;
  });
  await yeni(a);
  await a.keyboard.type('sessiz sekme');
  await kaydedildi(a);
  const b = await ikinciSekme(context);
  await burada(b).click();
  await expect(b.getByText('Öteki sekme yanıt vermiyor.')).toBeVisible({ timeout: 10_000 });
  await expect(metin(b)).toHaveAttribute('contenteditable', 'false');
  // Typed in the silent tab and taken from it before its autosave ran.
  await a.keyboard.type(' son-anda-yazilan');
  await b.getByRole('button', { name: 'Yine de burada yaz' }).click();
  await expect(metin(b)).toHaveAttribute('contenteditable', 'true');
  await expect(metin(b)).toContainText('sessiz sekme');
  await expect(metin(a)).toHaveAttribute('contenteditable', 'false');
  await expect
    .poll(async () => `${await kayitliMetin(b)} ${await ayrilanMetinleri(b)}`)
    .toContain('son-anda-yazilan');
});

async function kapatipAc(context: BrowserContext, p: Page) {
  await Promise.all([p.waitForEvent('close'), p.close({ runBeforeUnload: true })]);
  const q = await context.newPage();
  await q.goto('/kazu');
  await devam(q).click();
  return q;
}

test('a tab closed at once keeps the last words', async ({ context }) => {
  const a = await context.newPage();
  await yeni(a);
  await a.keyboard.type('once ');
  await kaydedildi(a);
  await a.keyboard.type('kapanmadan-hemen');
  const b = await kapatipAc(context, a);
  await expect(metin(b)).toContainText('once kapanmadan-hemen');
});

test('a tab that closes before its write lands keeps the words all the same', async ({ context }) => {
  const a = await context.newPage();
  await yeni(a);
  await a.keyboard.type('once ');
  await kaydedildi(a);
  // From here on no write to the draft ever completes in this tab, as when the browser drops it with the page.
  await a.evaluate(() => {
    const asil = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...args: Parameters<typeof asil>) {
      if (args[0] === 'taslak' && args[1] === 'readwrite')
        return { objectStore: () => ({ get: () => ({}), put: () => ({}) }) } as unknown as IDBTransaction;
      return asil.apply(this, args);
    };
  });
  await a.keyboard.type('yarida-kalan');
  const b = await kapatipAc(context, a);
  await expect(metin(b)).toContainText('once yarida-kalan');
  await expect.poll(() => kayitliMetin(b)).toContain('yarida-kalan');
});

/** Fills localStorage until the browser itself refuses, leaving no room for the tail of a closing page. */
const yereliDoldur = (p: Page) =>
  p.evaluate(() => {
    let boy = 1 << 20;
    for (let i = 0; boy >= 16;)
      try {
        localStorage.setItem(`dolgu-${i++}`, 'x'.repeat(boy));
      } catch {
        boy >>= 1;
      }
  });

/** Room for a short draft, not for the long insert. */
const KOTA = 200_000;
async function depoyuKis(context: BrowserContext, p: Page, baseURL: string, quotaSize?: number) {
  const cdp = await context.newCDPSession(p);
  await cdp.send('Storage.overrideQuotaForOrigin', {
    origin: new URL(baseURL).origin,
    ...(quotaSize === undefined ? {} : { quotaSize }),
  });
  return cdp;
}
/** Text that does not compress, so it really needs the room. */
const iri = () => Array.from({ length: 150_000 }, () => Math.floor(Math.random() * 36).toString(36)).join('');

test('full storage: it is said, the stored text stays whole, and the backup holds every word', async ({
  context,
  browser,
  baseURL,
}) => {
  test.setTimeout(90_000);
  const a = await context.newPage();
  // set before the first write: Chrome remembers the free space it saw for a while
  await depoyuKis(context, a, baseURL ?? '', KOTA);
  await yeni(a, 'Dolu depo');
  await a.keyboard.type('depo-dolmadan ');
  await kaydedildi(a);
  await yereliDoldur(a);
  const sinir = await a.evaluate(
    () =>
      new Promise<string>((coz) => {
        const r = indexedDB.open('kota-denemesi', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('s');
        r.onerror = () => coz(String(r.error?.name));
        r.onsuccess = () => {
          const tx = r.result.transaction('s', 'readwrite');
          tx.objectStore('s').put(
            Array.from({ length: 200_000 }, () => Math.random()),
            'a',
          );
          tx.oncomplete = () => coz('yazildi');
          tx.onabort = () => coz(String(tx.error?.name));
        };
      }),
  );
  expect(sinir, 'the browser really is out of room').toBe('QuotaExceededError');

  await a.keyboard.insertText(`depo-dolunca ${iri()} depo-sonu`);
  const uyari = a.getByRole('alert').filter({ hasText: 'kaydedilemiyor' });
  await expect(uyari).toBeVisible();
  await expect(durum(a)).not.toContainText('kaydedildi');
  expect(await kayitliMetin(a)).toContain('depo-dolmadan');
  expect(await kayitliMetin(a)).not.toContain('depo-dolunca');
  await axe(a);

  const indirme = a.waitForEvent('download');
  await uyari.getByRole('button', { name: 'Yedeği indir' }).click();
  const dosya = await (await indirme).path();
  const yedek = readFileSync(dosya, 'utf8');
  for (const s of ['depo-dolmadan', 'depo-dolunca', 'depo-sonu']) expect(yedek).toContain(s);

  // Leaving now asks first.
  const soru = a.waitForEvent('dialog');
  await a.close({ runBeforeUnload: true });
  const d = await soru;
  expect(d.type()).toBe('beforeunload');
  await d.dismiss();
  await expect(metin(a)).toBeVisible();

  // The file brings every word back in a browser that has room.
  const temiz = await browser.newContext({ baseURL, locale: 'tr-TR' });
  const b = await temiz.newPage();
  await b.goto('/kazu');
  await b.locator('.kazu-yedekten input').setInputFiles(dosya);
  await expect(metin(b)).toContainText('depo-dolmadan depo-dolunca');
  await expect(metin(b)).toContainText('depo-sonu');
  await temiz.close();
});

test('full database with room in localStorage: closing and reopening loses nothing', async ({
  context,
  baseURL,
}) => {
  test.setTimeout(90_000);
  const a = await context.newPage();
  const cdp = await depoyuKis(context, a, baseURL ?? '', KOTA);
  await yeni(a, 'Dolu veri tabanı');
  await a.keyboard.type('once ');
  await kaydedildi(a);
  await a.keyboard.insertText(`dolunca ${iri()} sonu`);
  await expect(a.getByRole('alert').filter({ hasText: 'kaydedilemiyor' })).toBeVisible();
  a.on('dialog', (d) => void d.accept());
  await Promise.all([a.waitForEvent('close'), a.close({ runBeforeUnload: true })]);
  await cdp.detach().catch(() => {});
  const b = await context.newPage();
  await b.goto('/kazu');
  await devam(b).click();
  await expect(metin(b)).toContainText('once dolunca');
  await expect(metin(b)).toContainText('sonu');
});

const YOL = {
  duzey: 'yl',
  yariyil: 3,
  tamam: { danisman: true },
  isler: {},
  alanlar: { soru: 'Yönetim hakkının sınırı nerede?' },
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
};

test('another device: the backup brings the draft, its footnotes and the journey; nothing is replaced unasked', async ({
  browser,
  baseURL,
}) => {
  const ilk = await browser.newContext({ baseURL, locale: 'tr-TR' });
  const a = await ilk.newPage();
  await a.goto('/kazu');
  await a.evaluate((y) => localStorage.setItem('kazu.yol.v1', JSON.stringify(y)), YOL);
  await a.evaluate(
    (k) => localStorage.setItem('kazu.yz.kayit.v1', JSON.stringify(k)),
    [{ no: 'k1', tarih: '2026-12-25T10:00:00.000Z', adim: 'konu', model: 'ornek/model' }],
  );
  await a.getByRole('radio', { name: 'Tez' }).click();
  await basligi(a).fill('Cihaz değişimi');
  await a.getByRole('button', { name: 'Yazmaya başla' }).click();
  await a.locator('.kazu-metin h2:has-text("Giriş") + p').click();
  await a.keyboard.type('Birinci cihazda yazıldı.');
  await a.getByRole('button', { name: 'Dipnot ekle' }).click();
  await a.keyboard.type('Uydurma Yazar, Uydurma Eser, s. 7.');
  await a.getByRole('button', { name: 'Metne dön' }).click();
  await a.keyboard.type(' Son cümle.');
  const indirme = a.waitForEvent('download');
  await a.getByRole('button', { name: 'Yedeği indir' }).click();
  const indirilen = await indirme;
  expect(indirilen.suggestedFilename()).toMatch(/^kazuist-yedek-\d{4}-\d{2}-\d{2}\.json$/);
  const dosya = test.info().outputPath('yedek.json');
  await indirilen.saveAs(dosya);
  await ilk.close();

  const ikinci = await browser.newContext({ baseURL, locale: 'tr-TR' });
  const b = await ikinci.newPage();
  await b.goto('/kazu');
  await axe(b);
  await b.locator('.kazu-yedekten input').setInputFiles(dosya);
  await expect(metin(b)).toContainText('Birinci cihazda yazıldı.');
  await expect(metin(b)).toContainText('Son cümle.');
  await expect(b.locator('.kazu-notlar')).toContainText('Uydurma Yazar, Uydurma Eser, s. 7.');
  await expect(basligi(b)).toHaveValue('Cihaz değişimi');
  expect(await b.evaluate(() => JSON.parse(localStorage.getItem('kazu.yol.v1') ?? 'null'))).toMatchObject(
    YOL,
  );

  // The record of AI use comes with the accepted draft; taken off here to see that a refused one brings none.
  const yzKaydi = () => b.evaluate(() => localStorage.getItem('kazu.yz.kayit.v1') ?? '');
  expect(await yzKaydi()).toContain('k1');
  await b.evaluate(() => localStorage.removeItem('kazu.yz.kayit.v1'));

  // With a different draft here the file asks before it takes its place, and the replaced one is kept.
  b.once('dialog', (d) => void d.accept());
  await yeni(b, 'Buradaki taslak');
  await b.keyboard.type('buradaki metin');
  await kaydedildi(b);
  await b.goto('/kazu');
  const sorular: string[] = [];
  b.once('dialog', (d) => {
    sorular.push(d.message());
    void d.dismiss();
  });
  await b.locator('.kazu-yedekten input').setInputFiles(dosya);
  await expect.poll(() => sorular.length).toBe(1);
  expect(sorular[0]).toContain('Buradaki taslak');
  expect(await kayitliMetin(b)).toContain('buradaki metin');
  expect(await yzKaydi()).not.toContain('k1');
  b.once('dialog', (d) => void d.accept());
  await b.locator('.kazu-yedekten input').setInputFiles(dosya);
  await expect(metin(b)).toContainText('Birinci cihazda yazıldı.');
  expect(await ayrilanMetinleri(b)).toContain('buradaki metin');
  expect(await yzKaydi()).toContain('k1');
  await ikinci.close();
});

test('a file with content this page does not know changes nothing', async ({ page }) => {
  await yeni(page, 'Yerinde kalsın');
  await page.keyboard.type('dokunulmayan metin');
  await kaydedildi(page);
  await page.goto('/kazu');
  const yedek = {
    bicim: 'kazuist-yedek',
    surum: 1,
    tarih: '2026-12-25T00:00:00.000Z',
    baslik: 'Tablolu',
    taslak: { tur: 'tez', govde: { type: 'doc', content: [{ type: 'table', content: [] }] } },
    yolculuk: null,
  };
  const yukle = (icerik: string) =>
    page.locator('.kazu-yedekten input').setInputFiles({
      name: 'yedek.json',
      mimeType: 'application/json',
      buffer: Buffer.from(icerik),
    });
  await yukle(JSON.stringify(yedek));
  await expect(page.getByRole('status').filter({ hasText: 'tanımadığı içerik var: tablo' })).toBeVisible();
  await yukle('{"a":');
  await expect(page.getByRole('status').filter({ hasText: 'Kazuist yedeği değil' })).toBeVisible();
  expect(await kayitliMetin(page)).toContain('dokunulmayan metin');
});

const eski = (s: string) =>
  JSON.stringify({
    tur: 'makale',
    baslik: 'Eski yer',
    govde: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: s }] }] },
  });

test('a draft from localStorage moves over; a later old-version entry is kept beside it', async ({
  page,
}) => {
  await page.goto('/kazu');
  await page.evaluate((v) => localStorage.setItem('kazu.taslak.v1', v), eski('eski kayıttaki metin'));
  await page.reload();
  await devam(page).click();
  await expect(metin(page)).toContainText('eski kayıttaki metin');
  expect(await page.evaluate(() => localStorage.getItem('kazu.taslak.v1'))).toBeNull();
  await expect.poll(() => kayitliMetin(page)).toContain('eski kayıttaki metin');

  // A tab of the previous version writes its entry again: neither text replaces the other on its own.
  await page.evaluate((v) => localStorage.setItem('kazu.taslak.v1', v), eski('eski sekmenin yazdığı'));
  await page.goto('/kazu');
  await expect(page.getByRole('heading', { name: 'Ayrı kalan kopyalar' })).toBeVisible();
  expect(await kayitliMetin(page)).toContain('eski kayıttaki metin');
  expect(await ayrilanMetinleri(page)).toContain('eski sekmenin yazdığı');
  expect(await page.evaluate(() => localStorage.getItem('kazu.taslak.v1'))).toBeNull();
});

test('pasting a table and a picture says what was left out', async ({ page }) => {
  await yeni(page);
  await page.evaluate(() => {
    const veri = new DataTransfer();
    veri.setData(
      'text/html',
      '<p>önce</p><table><tr><td>hücre yazısı</td></tr></table><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
    );
    document
      .querySelector('.kazu-metin')
      ?.dispatchEvent(new ClipboardEvent('paste', { clipboardData: veri, bubbles: true, cancelable: true }));
  });
  await expect(page.getByRole('status').filter({ hasText: 'aktarılamayan' })).toContainText(
    '1 tablo (hücrelerdeki yazı düz metin olarak geldi), 1 görsel',
  );
  await expect(metin(page)).toContainText('hücre yazısı');
});

const SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const YEDI_GUN = 'Safari, 7 gün açmadığınız sitelerin verisini siler.';

for (const safari of [true, false])
  test(`the line about backups tells their age${safari ? ' and, in Safari, the seven day rule' : ''}`, async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      locale: 'tr-TR',
      ...(safari ? { userAgent: SAFARI } : {}),
    });
    const page = await context.newPage();
    await yeni(page);
    const satir = page.locator('.kazu-yedek');
    // An empty page has nothing to back up.
    await expect(satir).toHaveCount(0);
    await page.keyboard.type('Bir cümle.');
    await expect(satir).toContainText('Henüz yedek indirmediniz.');
    await (safari ? expect(satir).toContainText(YEDI_GUN) : expect(satir).not.toContainText('Safari'));
    await page.evaluate(() =>
      localStorage.setItem('kazu.yedek.tarih.v1', new Date(Date.now() - 3 * 86_400_000).toISOString()),
    );
    await page.reload();
    await expect(satir).toContainText('Son yedek: 3 gün önce.');
    const indirme = page.waitForEvent('download');
    await satir.getByRole('button', { name: 'Yedeği indir' }).click();
    await indirme;
    await expect(satir).toContainText('Son yedek: bugün.');
    await expect(satir).not.toContainText('Safari');
    await context.close();
  });

/** Needs KAZUIST_KAZU_HESAP=1 on the server, like kazu-hesap.spec.ts. */
test('an account copy this page cannot open is neither taken nor written over', async ({ page, baseURL }) => {
  test.setTimeout(90_000);
  const origin = new URL(baseURL ?? 'http://localhost:3300').origin;
  const email = `kalite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.invalid`;
  const r = await page.request.post('/api/auth/sign-up/email', {
    headers: { origin, 'x-real-ip': `203.0.113.${Math.floor(Math.random() * 250) + 1}` },
    data: {
      name: 'Kalite Deneme',
      email,
      password: `kalite-${Math.random().toString(36).slice(2)}-Parola1`,
    },
  });
  expect(r.status(), await r.text()).toBe(200);
  await adresiDogrula(page, email, baseURL);
  await yeni(page, 'Yabancı içerik');
  await page.keyboard.type('ortak metin ');
  await page.getByRole('button', { name: 'Hesabımda sakla' }).click();
  await page.getByRole('button', { name: 'Hesabıma kaydet' }).click();
  await expect(page.getByText('Hesabınıza kaydedildi.')).toBeVisible();

  // Restoring the file of this very draft keeps it tied to the account.
  const indirme = page.waitForEvent('download');
  await page.locator('.kazu-yedek').getByRole('button', { name: 'Yedeği indir' }).click();
  const dosya = test.info().outputPath('ayni.json');
  await (await indirme).saveAs(dosya);
  await page.goto('/kazu');
  await page.locator('.kazu-yedekten input').setInputFiles(dosya);
  await expect(metin(page)).toContainText('ortak metin');
  await expect(page.getByText('Hesabınıza kaydedildi.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hesabımda sakla' })).toHaveCount(0);

  // Another device with a newer page version stores a table.
  const [ozet] = (await (await page.request.get('/api/v1/kazu-documents')).json()) as { id: string }[];
  const uc = `/api/v1/kazu-documents/${ozet?.id}`;
  const b = (await (await page.request.get(uc)).json()) as {
    title: string;
    version: number;
    body: { govde: { content: unknown[] } };
  };
  b.body.govde.content.push({ type: 'table', content: [] });
  const p = await page.request.put(uc, {
    headers: { origin },
    data: { kind: 'taslak', title: b.title, body: b.body, baseVersion: b.version },
  });
  expect(p.status(), await p.text()).toBe(200);

  await yaz(page, 'buradaki ek');
  const uyari = page.getByRole('alert').filter({ hasText: 'bu sayfanın açamadığı içerik var' });
  await expect(uyari).toBeVisible({ timeout: 15_000 });
  await expect(uyari.getByRole('button')).toHaveText(['Sayfayı yenile']);
  await axe(page);
  await page.waitForTimeout(6_000); // longer than the account autosave delay
  expect(JSON.stringify(await (await page.request.get(uc)).json())).toContain('"table"');
  await expect.poll(() => kayitliMetin(page)).toContain('buradaki ek');
});
