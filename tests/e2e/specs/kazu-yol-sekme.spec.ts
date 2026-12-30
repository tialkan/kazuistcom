/**
 * Nothing written on the road map is lost without a word: two open tabs, a setup form left open, a backup opened over a
 * journey, and a stored record this page cannot read.
 */
import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { ayrilanMetinleri, kayitliMetin } from './_kazu-depo.ts';
import { asamaAc, asamalariAc, haritaya, ozeteDek, tamamla } from './_kazu-yol.ts';

// Two or three pages are opened in each test, which takes longer than half a minute on a busy machine.
test.describe.configure({ timeout: 90_000 });

const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const YOL = 'kazu.yol.v1';
const UZUN = 'Bu cümle öteki sekmede yazıldı ve kaybolmamalı. '.repeat(9).trim();

const yolculuk = (alanlar: Record<string, string>, tamam = ['danisman']) => ({
  duzey: 'yl',
  yariyil: 2,
  durumSoruldu: true,
  tamam: Object.fromEntries(tamam.map((id) => [id, true])),
  isler: {},
  alanlar,
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
});
const kayit = (p: Page) => p.evaluate((k) => localStorage.getItem(k) ?? '', YOL);
const soru = (p: Page) => p.getByLabel('Araştırma sorunuz');
const sinir = (p: Page) => p.getByLabel(/Neyi kapsam dışında/);
const kopyalar = (p: Page) => p.getByRole('region', { name: 'Ayrı kalan kopyalar' });
const KONU = 'Tez konusu ve araştırma sorusu';
const DEGISTI = 'Yol haritanız başka bir sekmede değişti.';

/** The browser holds `ham` before the first page opens. */
async function hazirla(context: BrowserContext, ham: string) {
  const p = await context.newPage();
  await p.goto('/hukuki/cerezler', HAZIR);
  await p.evaluate(([k, v]) => localStorage.setItem(k, v), [YOL, ham] as const);
  await p.close();
}
/** `sagir`: a tab that hears nothing of the others (frozen in the background, or a moment too early). */
async function ac(context: BrowserContext, sagir = false) {
  const p = await context.newPage();
  if (sagir)
    await p.addInitScript(() =>
      window.addEventListener('storage', (e) => e.stopImmediatePropagation(), { capture: true }),
    );
  await p.goto('/kazu/yol', HAZIR);
  // Straight to the topic stage where a journey can be opened. The setup form is drawn first in every case, so what the
  // browser holds decides.
  const acilir = await p.evaluate((k) => {
    try {
      const { duzey } = JSON.parse(localStorage.getItem(k) ?? '{}') as { duzey?: string };
      return duzey === 'yl' || duzey === 'dr';
    } catch {
      return false;
    }
  }, YOL);
  if (acilir) await asamaAc(p, KONU);
  return p;
}
/**
 * Waits until the storage of `p` holds what the other tab wrote. WebKit keeps a copy of it in every tab and brings the
 * copies up to date a moment later, under load after the next key: a tab that hears no event cannot know of it before.
 */
const ulasti = (p: Page, metin: string) => expect.poll(() => kayit(p)).toContain(metin);
async function formuDoldur(p: Page) {
  await ozeteDek(p, { yariyil: 2, bitenler: ['Danışmanım atandı'] });
}
const kur = (p: Page) => p.getByRole('button', { name: 'Yol haritamı çıkar' }).click();

test('two open tabs: each one goes on from what the other wrote', async ({ context }) => {
  await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'İlk soru?' })));
  const a = await ac(context);
  await expect(soru(a)).toHaveValue('İlk soru?');
  const b = await ac(context);
  await soru(b).fill('Öteki sekmede düzeltilen soru?');
  await sinir(b).fill(UZUN);

  await expect(soru(a)).toHaveValue('Öteki sekmede düzeltilen soru?');
  await expect(a.getByText(DEGISTI)).toBeVisible();
  await a.getByRole('checkbox', { name: /Alanınızda birbiriyle çelişen/ }).check();
  expect(await kayit(a)).toContain(UZUN);

  // And the other way round.
  await a.getByLabel('Hangi sorun dikkatinizi çekti?').fill('Birinci sekmenin sözü.');
  await expect(b.getByLabel('Hangi sorun dikkatinizi çekti?')).toHaveValue('Birinci sekmenin sözü.');
  await soru(b).fill('Son soru?');
  for (const s of [UZUN, 'Birinci sekmenin sözü.', 'Son soru?', '"konu.1":true'])
    expect(await kayit(b)).toContain(s);
  await expect(kopyalar(a)).toHaveCount(0);
});

for (const [yon, geride] of [
  ['the first', 0],
  ['the second', 1],
] as const)
  test(`${yon} of two tabs fell behind: it writes over nothing and its text can be opened again`, async ({
    context,
  }) => {
    await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'İlk soru?' })));
    const sekmeler = [await ac(context, geride === 0), await ac(context, geride === 1)];
    const [eski, guncel] = (geride === 0 ? sekmeler : sekmeler.reverse()) as [Page, Page];
    await expect(soru(eski)).toHaveValue('İlk soru?');
    await sinir(guncel).fill(UZUN);
    await ulasti(eski, UZUN);
    await soru(eski).fill('Geride kalan sekmede yazılan soru?');

    await expect(eski.getByText(DEGISTI)).toBeVisible();
    expect(await kayit(eski)).toContain(UZUN);
    expect(await kayit(eski)).not.toContain('Geride kalan');
    await expect.poll(() => ayrilanMetinleri(eski)).toContain('Geride kalan sekmede yazılan soru?');
    // What is on the page stays to be seen, but nothing more is written there.
    await expect(soru(eski)).toHaveValue('Geride kalan sekmede yazılan soru?');
    await eski.getByRole('button', { name: 'Güncel hâlini aç' }).click();
    await expect(sinir(eski)).toHaveValue(UZUN);
    await expect(soru(eski)).toHaveValue('İlk soru?');

    // The kept copy comes back, and the one it replaces is kept in its place.
    await expect(kopyalar(eski)).toContainText('Geride kalan sekmede yazılan soru?');
    await kopyalar(eski).getByRole('button', { name: 'Bunu aç' }).click();
    await expect(soru(eski)).toHaveValue('Geride kalan sekmede yazılan soru?');
    expect(await kayit(eski)).toContain('Geride kalan');
    await expect(kopyalar(eski).getByRole('listitem')).toHaveCount(1);
    await expect(kopyalar(eski)).toContainText('İlk soru?');
    expect(await ayrilanMetinleri(eski)).toContain(UZUN);
    await eski.reload(HAZIR);
    await expect(kopyalar(eski)).toContainText('İlk soru?');

    // A journey is not offered as a draft on the desk.
    await eski.goto('/kazu', HAZIR);
    await expect(eski.getByRole('button', { name: 'Yazmaya başla' })).toBeEnabled();
    await expect(kopyalar(eski)).toHaveCount(0);
  });

test('a tab that writes before the text of the other one reached it: that text is kept apart, not lost', async ({
  context,
}) => {
  await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'İlk soru?' })));
  const geciken = await ac(context, true);
  const b = await ac(context);
  // What WebKit does now and then under load, here every time: the storage still shows the entry before the last one.
  await geciken.evaluate((k) => {
    const oku = Storage.prototype.getItem;
    const eski = localStorage.getItem(k);
    let kaldi = true;
    Storage.prototype.getItem = function (ad) {
      if (ad !== k || !kaldi) return oku.call(this, ad);
      kaldi = false;
      return eski;
    };
  }, YOL);
  await sinir(b).fill(UZUN);
  await soru(geciken).fill('Üstüne yazan soru?');
  await ulasti(b, 'Üstüne yazan soru?');
  // The tab that was written over hears of it, says so and keeps its text.
  await expect(b.getByText(DEGISTI)).toBeVisible();
  await expect(sinir(b)).toHaveValue(UZUN);
  await expect.poll(() => ayrilanMetinleri(b)).toContain(UZUN);
  await b.getByRole('button', { name: 'Güncel hâlini aç' }).click();
  await expect(soru(b)).toHaveValue('Üstüne yazan soru?');
  await expect(kopyalar(b)).toContainText('İlk soru?');
});

test('an answer of Kazu that arrives late does not undo what another tab wrote meanwhile', async ({
  context,
}) => {
  const alinti = 'hangi koşulda ihlal eder';
  await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': `Kamera özel hayatı ${alinti}?` })));
  const a = await context.newPage();
  await a.addInitScript(() => {
    localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'izin', tarih: '2026-12-01' }));
    sessionStorage.setItem(
      'kazuist.byok.v1',
      JSON.stringify({
        v: 1,
        provider: 'openrouter',
        model: 'anthropic/claude-haiku-5.5',
        apiKey: 'sk-or-v1-test-0000000000000000000000000000000000',
        zdr: false,
      }),
    );
  });
  let birak = () => {};
  const bekle = new Promise<void>((r) => (birak = r));
  let soruldu = false;
  await a.route('https://openrouter.ai/api/v1/chat/completions', async (route) => {
    soruldu = true;
    await bekle;
    const satirlar = [
      { t: 'yorum', alan: 'A1', alinti, tur: 'belirsiz', metin: 'Geç gelen yorum: bir koşul seçin.' },
      { t: 'son' },
    ];
    const content = satirlar.map((s) => JSON.stringify(s)).join('\n');
    await route.fulfill({
      headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*' },
      body: `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\ndata: [DONE]\n\n`,
    });
  });
  await a.goto('/kazu/yol', HAZIR);
  await asamaAc(a, KONU);
  await a.getByRole('button', { name: "Kazu'ya sor" }).click();
  await a.getByRole('button', { name: 'Onaylıyorum, gönder' }).click();
  await expect.poll(() => soruldu).toBe(true);
  const b = await ac(context);
  await sinir(b).fill(UZUN);
  await expect(sinir(a)).toHaveValue(UZUN);
  birak();
  await expect.poll(() => kayit(a)).toContain('Geç gelen yorum');
  expect(await kayit(a)).toContain(UZUN);
  await expect.poll(() => kayit(b)).toContain('Geç gelen yorum');
});

for (const okunur of [true, false])
  test(`the backup of a page that fell behind ${okunur ? 'holds the draft of the desk' : 'does not count without the draft'}`, async ({
    context,
  }) => {
    await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'İlk soru?' })));
    const masa = await context.newPage();
    await masa.goto('/kazu', HAZIR);
    await masa.getByRole('button', { name: 'Yazmaya başla' }).click();
    await masa.getByRole('textbox', { name: 'Metin', exact: true }).fill('Tezin masadaki cümlesi.');
    await expect.poll(() => kayitliMetin(masa)).toContain('Tezin masadaki cümlesi.');
    await masa.close();

    const a = await ac(context, true);
    await expect(soru(a)).toHaveValue('İlk soru?');
    const b = await ac(context);
    await sinir(b).fill(UZUN);
    await ulasti(a, UZUN);
    await soru(a).fill('Geride kalan soru?');
    await expect(a.getByText(DEGISTI)).toBeVisible();
    if (!okunur)
      await a.evaluate(() => {
        IDBObjectStore.prototype.get = () => {
          throw new DOMException('broken', 'UnknownError');
        };
      });
    const inen = a.waitForEvent('download');
    await a.locator('.kazu-sekme').getByRole('button', { name: 'Yedeği indir' }).click();
    const dosya = test.info().outputPath('geride.json');
    await (await inen).saveAs(dosya);
    const metin = readFileSync(dosya, 'utf8');
    expect(metin).toContain('Geride kalan soru?');
    const tarih = await a.evaluate(() => localStorage.getItem('kazu.yedek.tarih.v1'));
    if (okunur) {
      expect(metin).toContain('Tezin masadaki cümlesi.');
      expect(tarih).not.toBeNull();
    } else {
      expect(metin).not.toContain('Tezin masadaki cümlesi.');
      expect(tarih).toBeNull();
      await expect(a.getByText('İnen dosyada yalnız yol haritanız var')).toBeVisible();
    }
  });

test('when the copy cannot be kept, the page says so and still gives the file', async ({ context }) => {
  await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'İlk soru?' })));
  const a = await context.newPage();
  await a.addInitScript(() => {
    window.addEventListener('storage', (e) => e.stopImmediatePropagation(), { capture: true });
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await a.goto('/kazu/yol', HAZIR);
  await asamaAc(a, KONU);
  const b = await ac(context);
  await sinir(b).fill(UZUN);
  await ulasti(a, UZUN);
  await soru(a).fill('Yalnız ekranda duran soru?');
  await expect(a.getByText('Buradaki hâli saklanamadı.')).toBeVisible();
  const inen = a.waitForEvent('download');
  await a.locator('.kazu-sekme').getByRole('button', { name: 'Yedeği indir' }).click();
  const dosya = test.info().outputPath('ekran.json');
  await (await inen).saveAs(dosya);
  expect(readFileSync(dosya, 'utf8')).toContain('Yalnız ekranda duran soru?');
  // Leaving the text on the page behind takes a yes.
  a.once('dialog', (d) => void d.dismiss());
  await a.getByRole('button', { name: 'Güncel hâlini aç' }).click();
  await expect(soru(a)).toHaveValue('Yalnız ekranda duran soru?');
});

test('a setup form left open does not empty the journey set up in another tab', async ({ context }) => {
  const a = await ac(context);
  await formuDoldur(a);
  // The second tab goes on from the answers given in the first one, up to the same summary.
  const b = await ac(context);
  await expect(b.getByRole('button', { name: 'Yol haritamı çıkar' })).toBeVisible();
  await kur(b);
  await asamaAc(b, KONU);
  await soru(b).fill('Kurulan yolculuğun sorusu?');
  await kur(a);
  await expect(a.getByText('Formdaki cevaplarınız uygulanmadı')).toBeVisible();
  await asamaAc(a, KONU);
  await expect(soru(a)).toHaveValue('Kurulan yolculuğun sorusu?');
  await expect(a.getByText('Formdaki cevaplarınız uygulanmadı')).toBeVisible();
  expect(await kayit(a)).toContain('Kurulan yolculuğun sorusu?');
});

test('the form that changes the programme does not undo what another tab finished meanwhile', async ({
  context,
}) => {
  await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'Soru?' })));
  const a = await ac(context);
  await asamalariAc(a);
  await a.getByRole('button', { name: 'Program, yarıyıl ve bitenleri değiştir' }).click();
  const ozet = a.locator('.kur-ozet');
  await expect(ozet).not.toContainText('Tez konum enstitüde kesinleşti');
  const b = await ac(context);
  await tamamla(b);
  await expect(ozet).toContainText('Tez konum enstitüde kesinleşti');
  await expect(a.getByText(DEGISTI)).toBeVisible();
  await expect(a.getByText('Açık olan form bu hâle göre yenilendi')).toBeVisible();
  await kur(a);
  expect(await kayit(a)).toContain('"konu":true');
});

const yedekDosyasi = (y: object) => ({
  name: 'yedek.json',
  mimeType: 'application/json',
  buffer: Buffer.from(
    JSON.stringify({
      bicim: 'kazuist-yedek',
      surum: 1,
      tarih: '2026-12-01T10:00:00.000Z',
      baslik: '',
      taslak: null,
      yolculuk: y,
    }),
  ),
});

test('a backup says what happens to the journey here, and that one can be opened again', async ({
  context,
}) => {
  await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'Yeni ve uzun soru?' })));
  const a = await ac(context);
  await expect(soru(a)).toHaveValue('Yeni ve uzun soru?');
  const sorulan: string[] = [];
  a.on('dialog', (d) => {
    sorulan.push(d.message());
    void d.accept();
  });
  const dosya = yedekDosyasi(yolculuk({ 'konu.soru': 'Eski yedekteki soru?' }));
  await haritaya(a);
  await a.locator('.kazu-yedekten input').setInputFiles(dosya);
  await expect(kopyalar(a)).toContainText('Yeni ve uzun soru?');
  await asamaAc(a, KONU);
  await expect(soru(a)).toHaveValue('Eski yedekteki soru?');
  expect(sorulan).toHaveLength(1);
  expect(sorulan[0]).toContain('1 Aralık 2026');
  expect(sorulan[0]).toContain('ayrı kopya olarak saklanır');
  await expect(kopyalar(a)).toContainText('Yeni ve uzun soru?');
  await kopyalar(a).getByRole('button', { name: 'Bunu aç' }).click();
  await expect(soru(a)).toHaveValue('Yeni ve uzun soru?');
});

test('text that could not be stored is not lost when a backup is opened over it', async ({ context }) => {
  await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'Kayıtlı soru?' })));
  const a = await ac(context);
  await expect(soru(a)).toHaveValue('Kayıtlı soru?');
  await a.evaluate(() => {
    const p = Storage.prototype as Storage & { asil?: Storage['setItem'] };
    p.asil = p.setItem;
    p.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await soru(a).fill('Yalnız ekranda duran soru?');
  await a.evaluate(() => {
    const p = Storage.prototype as Storage & { asil?: Storage['setItem'] };
    if (p.asil) p.setItem = p.asil;
  });
  a.on('dialog', (d) => void d.accept());
  await haritaya(a);
  await a
    .locator('.kazu-yedekten input')
    .setInputFiles(yedekDosyasi(yolculuk({ 'konu.soru': 'Yedekteki soru?' })));
  await expect(kopyalar(a)).toContainText('Yalnız ekranda duran soru?');
  await asamaAc(a, KONU);
  await expect(soru(a)).toHaveValue('Yedekteki soru?');
  await expect(kopyalar(a)).toContainText('Yalnız ekranda duran soru?');
  await expect(kopyalar(a)).toContainText('Kayıtlı soru?');
});

test('a tab of a later version wrote the entry: this page keeps its text and leaves that entry alone', async ({
  context,
}) => {
  await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'İlk soru?' })));
  const a = await ac(context);
  await soru(a).fill('Eski sayfadaki soru?');
  const b = await context.newPage();
  await b.goto('/hukuki/cerezler', HAZIR);
  const yeni = JSON.stringify({ ...yolculuk({ 'konu.soru': 'Yarının sorusu?' }), duzey: 'sy' });
  await b.evaluate(([k, v]) => localStorage.setItem(k, v), [YOL, yeni] as const);
  await a.getByRole('button', { name: 'Güncel hâlini aç' }).click();
  await expect(a.getByText('açılamayan bir yol haritası kaydı var')).toBeVisible();
  expect(await kayit(a)).toBe(yeni);
  expect(await ayrilanMetinleri(a)).toContain('Eski sayfadaki soru?');
});

for (const [ad, ham] of [
  ['broken', '{"duzey":"yl","yariyil":2,"alanlar":{"konu.soru":"Yarım kalan so'],
  ['of a later version', JSON.stringify({ ...yolculuk({ 'konu.soru': 'Yarının sorusu?' }), duzey: 'sy' })],
] as const) {
  test(`a record that is ${ad} is not written over by the setup form`, async ({ context }, info) => {
    await hazirla(context, ham);
    const a = await ac(context);
    await expect(a.getByText('açılamayan bir yol haritası kaydı var')).toBeVisible();
    expect(await kayit(a)).toBe(ham);
    await axeGate(a, info, `yol, açılamayan kayıt, ${ad}`);
    await formuDoldur(a);
    await kur(a);
    await asamaAc(a, KONU);
    await expect(soru(a)).toBeVisible();
    expect(await ayrilanMetinleri(a)).toContain(ham);
    await expect(kopyalar(a)).toContainText('Açılamayan kayıt');
    // This page cannot open it, so it only gives the file.
    await expect(kopyalar(a).getByRole('button', { name: 'Bunu aç' })).toHaveCount(0);
    const inen = a.waitForEvent('download');
    await kopyalar(a).getByRole('button', { name: 'İndir' }).click();
    const dosya = test.info().outputPath('ham.json');
    await (await inen).saveAs(dosya);
    expect(readFileSync(dosya, 'utf8')).toBe(ham);
  });

  test(`a record that is ${ad} is kept when a backup is opened`, async ({ context }) => {
    await hazirla(context, ham);
    const a = await ac(context);
    await expect(a.getByText('açılamayan bir yol haritası kaydı var')).toBeVisible();
    a.on('dialog', (d) => void d.accept());
    await a
      .locator('.kazu-yedekten input')
      .setInputFiles(yedekDosyasi(yolculuk({ 'konu.soru': 'Yedekteki soru?' })));
    await asamaAc(a, KONU);
    await expect(soru(a)).toHaveValue('Yedekteki soru?');
    expect(await ayrilanMetinleri(a)).toContain(ham);
  });
}

for (const w of WIDTHS)
  test(`the notice and the kept copies at ${w} px`, async ({ context }, info) => {
    await hazirla(context, JSON.stringify(yolculuk({ 'konu.soru': 'İlk soru?' })));
    const a = await ac(context, true);
    await a.setViewportSize({ width: w, height: 900 });
    const b = await ac(context);
    await soru(b).fill('Çokuzunbirsözcük'.repeat(12));
    await ulasti(a, 'Çokuzunbirsözcük');
    await soru(a).fill('Geride kalan soru?');
    const guncel = a.getByRole('button', { name: 'Güncel hâlini aç' });
    // The text was typed far down the page: the notice has to be where the student is.
    await expect(guncel).toBeInViewport();
    await axeGate(a, info, `yol, geride kalan sekme, ${w}`);
    await a.screenshot({ path: info.outputPath(`geride-${w}.png`) });
    await guncel.click();
    await kopyalar(a).getByRole('button', { name: 'Bunu aç' }).click();
    await expect(kopyalar(a)).toContainText('Çokuzun');
    await axeGate(a, info, `yol, ayrı kopyalar, ${w}`);
    await kopyalar(a).screenshot({ path: info.outputPath(`kopyalar-${w}.png`) });
    expect(await a.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
  });
