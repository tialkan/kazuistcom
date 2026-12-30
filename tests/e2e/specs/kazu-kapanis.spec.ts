import { expect, test, type Locator, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';

/**
 * Small losses: a record that is written over without a copy, and a keyboard that falls off the page when the button it
 * stood on goes away. Every press here is a key on a focused button, as WebKit does not focus one on a click.
 */
const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const YOL = 'kazu.yol.v1';
const KONU = 'kazu.konu.v1';
const TASLAK = 'kazu.taslak.v1';
const ESKI = 'Eski araştırma sorusu ne diyor?';
const YENI = 'Yeni araştırma sorusu neyi soruyor?';

const yolculuk = (p: { tamam?: string[]; isler?: string[]; alanlar?: Record<string, string> } = {}) => ({
  duzey: 'yl',
  yariyil: 3,
  durumSoruldu: true,
  tamam: Object.fromEntries((p.tamam ?? ['danisman', 'konu', 'oneri', 'dersler']).map((k) => [k, true])),
  isler: Object.fromEntries(['kur.oneri', ...(p.isler ?? [])].map((k) => [k, true])),
  alanlar: { 'konu.soru': ESKI, ...p.alanlar },
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
});
const INSAN = { 'izinler.veri': 'insan', 'izinler.kaynaklar': 'insan' };
const konu = (p: object = {}) => ({
  surum: 1,
  adaylar: [
    { id: 'a', cevap: { soru: YENI, sasirtan: 'Yeni gözlem', kaynak: 'Yeni kaynak' }, is: {}, denetim: {} },
  ],
  kalanlar: [],
  konum: { aday: 'a', adim: 7 },
  ...p,
});

async function kur(page: Page, adres: string, kayitlar: Record<string, unknown>) {
  await page.addInitScript(
    (l) => {
      if (sessionStorage.getItem('kuruldu')) return;
      sessionStorage.setItem('kuruldu', '1');
      for (const [k, v] of l) localStorage.setItem(k, v);
    },
    Object.entries(kayitlar).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)] as const),
  );
  await page.goto(adres, HAZIR);
}
const bas = async (l: Locator) => {
  await l.focus();
  await l.press('Enter');
};
const dugme = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const harita = (page: Page) => page.locator('#kazu-baslik');
const simdi = (page: Page) => page.getByRole('region', { name: 'Şimdi' });
const kayit = (page: Page, k: string) => page.evaluate((a) => localStorage.getItem(a) ?? '', k);

test.describe('the focus stays on the page', () => {
  test('the setup form opened as a view', async ({ page }) => {
    await kur(page, '/kazu/yol', { [YOL]: { ...yolculuk(), durumSoruldu: undefined } });
    await bas(page.locator('.yol-durum button'));
    await expect(harita(page)).toBeFocused();
    await expect(page.locator('h2#kazu-baslik')).toContainText('Hangilerini bitirdiniz');
  });

  for (const cevap of ['Evet, hepsi geldi', 'Hayır, bekliyorum'])
    test(`"${cevap}" to the question about older permissions`, async ({ page }) => {
      await kur(page, '/kazu/yol', {
        [YOL]: yolculuk({ tamam: ['danisman', 'konu', 'oneri', 'dersler', 'izinler'], alanlar: INSAN }),
      });
      await bas(dugme(page, cevap));
      await expect(dugme(page, cevap)).toHaveCount(0);
      await expect(harita(page)).toBeFocused();
    });

  test('the offer of a candidate: written, and refused', async ({ page, context }) => {
    const kayitlar = {
      [YOL]: yolculuk({ alanlar: { 'konu.soru': '', 'konu.gozlem': 'Eski gözlem' } }),
      [KONU]: konu({ secilen: 'a' }),
    };
    await kur(page, '/kazu/yol', kayitlar);
    await bas(dugme(page, 'Yazılacakları göster'));
    // The filled place is named, with the name it has on the map.
    await expect(
      page.getByText('Dolu olduğu için değişmeyen: "Hangi sorun dikkatinizi çekti?"', { exact: true }),
    ).toBeVisible();
    await bas(dugme(page, 'Bunları yaz'));
    await expect(harita(page)).toBeFocused();
    expect(JSON.parse(await kayit(page, YOL)).alanlar).toMatchObject({
      'konu.soru': YENI,
      'konu.gozlem': 'Eski gözlem',
      'konu.kaynak': 'Yeni kaynak',
    });
    for (const once of ['Yazılacakları göster', null]) {
      const p = await context.newPage();
      await p.addInitScript(() => sessionStorage.clear());
      await kur(p, '/kazu/yol', kayitlar);
      if (once) await bas(dugme(p, once));
      await bas(dugme(p, 'Yazma'));
      await expect(dugme(p, 'Yazma')).toHaveCount(0);
      await expect(harita(p)).toBeFocused();
      await p.close();
    }
  });

  test('rows taken off the list for the advisor', async ({ page }) => {
    await kur(page, '/kazu/yol', {
      [YOL]: yolculuk({
        tamam: ['danisman'],
        isler: ['sor.konu.gozlem', 'sor.konu.kaynak'],
        alanlar: { 'konu.soru': '' },
      }),
    });
    await page.locator('#kazu-sorulacaklar summary').click();
    const satir = page.locator('.yol-sorular > li');
    await expect(satir).toHaveCount(2);
    const kalan = satir.nth(1).getByRole('button').first();
    const ad = (await kalan.textContent()) ?? '';
    await bas(satir.nth(0).getByRole('button', { name: /^Listeden çıkar/ }));
    await expect(satir).toHaveCount(1);
    await expect(dugme(page, ad).first()).toBeFocused();
    await bas(satir.getByRole('button', { name: /^Listeden çıkar/ }));
    await expect(satir).toHaveCount(0);
    await expect(harita(page)).toBeFocused();
  });

  test('a set-aside sentence used and deleted, on the topic page', async ({ page }) => {
    const kalan = (id: string, metin: string) => ({ id, neden: 'yol', aday: 'a', alan: 'soru', metin });
    await kur(page, '/kazu/konu', {
      [KONU]: konu({ kalanlar: [kalan('1', ESKI), kalan('2', 'Bir başkası?')] }),
    });
    await page.locator('summary', { hasText: 'Ayrı kalan yazılar' }).click();
    const baslik = page.getByRole('heading', { level: 1 });
    await bas(dugme(page, 'Bunu kullan').first());
    await expect(baslik).toBeFocused();
    await bas(page.getByRole('button', { name: 'Sil', exact: true }).first());
    await expect(baslik).toBeFocused();
    expect(JSON.parse(await kayit(page, KONU)).kalanlar).toHaveLength(1);
  });
});

test.describe('nothing is written over without a copy', () => {
  const YARIM = '{"tur":"tez","baslik":"Yarım kalan","govde":{"type":"doc","content":[{"ty';

  test('a draft that cannot be read is kept as a copy, and the student is told first', async ({ page }) => {
    await kur(page, '/kazu', { [TASLAK]: YARIM });
    const sorular: string[] = [];
    let cevap = false;
    page.on('dialog', (d) => {
      sorular.push(d.message());
      void (cevap ? d.accept() : d.dismiss());
    });
    await page.getByRole('radio', { name: 'Seminer' }).check();
    await dugme(page, 'Yeni çalışma başlat').click();
    await expect.poll(() => sorular.length).toBe(1);
    expect(sorular[0]).toContain('açılamayan bir taslak kaydı var');
    await expect(dugme(page, 'Yeni çalışma başlat')).toBeVisible();
    cevap = true;
    await dugme(page, 'Yeni çalışma başlat').click();
    const metin = page.getByRole('textbox', { name: 'Metin', exact: true });
    await expect(metin).toBeVisible();
    await metin.locator('p').first().click();
    await page.keyboard.insertText('Yeni metin.');
    await expect(page.getByText('Kaydedildi').first()).toBeVisible();
    await page.goto('/kazu', HAZIR);
    const kopya = page.getByRole('region', { name: /kopya/i });
    await expect(kopya.getByText('Açılamayan kayıt')).toBeVisible();
    await expect(kopya.getByRole('button', { name: 'Bunu aç' })).toHaveCount(0);
    const inen = page.waitForEvent('download');
    await kopya.getByRole('button', { name: 'İndir' }).click();
    const dosya = test.info().outputPath('kopya.json');
    await (await inen).saveAs(dosya);
    const { readFileSync } = await import('node:fs');
    expect(readFileSync(dosya, 'utf8')).toContain('Yarım kalan');
  });

  test('an unreadable topic record leaves a copy that can be taken and deleted', async ({ page }) => {
    await kur(page, '/kazu/konu', { [KONU]: { surum: 9, adaylar: 'yeni biçim' } });
    await bas(dugme(page, 'Kaydı dosya olarak indir ve yeniden başla'));
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    expect(await kayit(page, 'kazu.konu.ayrilan.v1')).toContain('yeni biçim');
    await page.reload(HAZIR);
    await expect(page.getByText('kopyası bu tarayıcıda duruyor')).toBeVisible();
    page.on('dialog', (d) => void d.accept());
    await bas(dugme(page, 'Kopyayı sil'));
    await expect(page.getByText('kopyası bu tarayıcıda duruyor')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });

  test('a replaced question is on the topic page, and the places left alone are named', async ({ page }) => {
    await kur(page, '/kazu/konu', {
      [YOL]: yolculuk({ alanlar: { 'konu.gozlem': 'Eski gözlem', 'konu.kaynak': 'Eski kaynak' } }),
      [KONU]: konu(),
    });
    await dugme(page, 'Bu soruyu yol haritama yaz').click();
    await dugme(page, 'Yerine bunu yaz').click();
    // Nothing is left to offer, so the line stands with the result.
    await expect(
      page.getByText(/^Dolu olduğu için değişmeyen: "Hangi sorun.*", "Hangi kaynağa/),
    ).toBeVisible();
    expect(await kayit(page, KONU)).toContain(ESKI);
    expect(await kayit(page, YOL)).toContain(YENI);
  });

  test('answers of unknown steps are left out, and that is said', async ({ page }) => {
    const cevap = { tarih: '', model: '', yorumlar: [], is: 'Ölçütü yazın.', elenen: 0 };
    const yorumlar = Object.fromEntries(Array.from({ length: 2_000 }, (_, i) => [`x${i}`, cevap]));
    await kur(page, '/kazu/yol', { [YOL]: { ...yolculuk(), yorumlar: { ...yorumlar, konu: cevap } } });
    await expect(page.getByText('sayısı çok fazla olan 2000 Kazu cevabı')).toBeVisible();
  });
});

test('data questions say in one line that the research question changed', async ({ page }) => {
  await kur(page, '/kazu/yol', {
    [YOL]: yolculuk({
      tamam: ['danisman', 'konu', 'oneri', 'dersler', 'izinler'],
      isler: ['kur.veri', 'izinler.hepsi'],
      alanlar: { ...INSAN, 'konu.soru': YENI, 'konu.dayanak': ESKI },
    }),
  });
  await simdi(page).getByRole('button', { name: 'Bu işe git' }).click();
  const not = page.locator('.yol-soru .yol-soru-degisti');
  await expect(not).toBeVisible();
  await bas(not.getByRole('button'));
  await expect(harita(page)).toBeFocused();
  await expect(page.getByText(ESKI)).toBeVisible();
});

test('"I am waiting", then the permission: the data stage is next, also in an older journey', async ({
  page,
}) => {
  await kur(page, '/kazu/yol', {
    [YOL]: yolculuk({ tamam: ['danisman', 'konu', 'oneri', 'dersler', 'izinler'], alanlar: INSAN }),
  });
  await bas(dugme(page, 'Hayır, bekliyorum'));
  await dugme(page, 'İzin geldi').click();
  await page.getByRole('checkbox', { name: /Gereken bütün izinler yazılı geldi/ }).check();
  await page.locator('.yol-ileri').click();
  await expect(simdi(page)).toContainText('Veri toplama ve çözümleme');
});

test('a thesis with data opens on the desk with the headings of its method', async ({ page }) => {
  await kur(page, '/kazu#devam', {
    [YOL]: yolculuk({ alanlar: { 'kur.yontem': 'nitel', 'kur.disiplin': 'egitim' } }),
  });
  await dugme(page, 'Yazmaya başla').click();
  const metin = page.getByRole('textbox', { name: 'Metin', exact: true });
  await expect(metin.getByRole('heading')).toHaveText([
    'Özet',
    'Giriş',
    'Kuramsal çerçeve',
    'Yöntem',
    'Bulgular',
    'Tartışma',
    'Sonuç',
    'Kaynakça',
  ]);
});

for (const width of WIDTHS)
  test(`the changed screens at ${width}px: axe and overflow`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 375 ? 667 : 900 });
    const tasma = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const bak = async (ad: string) => {
      await axeGate(page, info, ad);
      expect(await tasma(), ad).toBeLessThanOrEqual(0);
    };
    await kur(page, '/kazu/konu', {
      [YOL]: yolculuk({ alanlar: { 'konu.gozlem': 'Eski gözlem', 'kur.yontem': 'nitel' } }),
      [KONU]: konu(),
      'kazu.konu.ayrilan.v1': '["x"]',
    });
    await dugme(page, 'Bu soruyu yol haritama yaz').click();
    await dugme(page, 'Yerine bunu yaz').click();
    await expect(page.getByText('Dolu olduğu için değişmeyen:')).toBeVisible();
    await bak('transfer with a filled place');
    await page.evaluate((k) => localStorage.removeItem(k), KONU);
    await page.reload(HAZIR);
    await expect(page.getByText('kopyası bu tarayıcıda duruyor')).toBeVisible();
    await bak('first question with a kept copy');
    if (width === 375)
      expect(await page.locator('.kazu').evaluate((e) => e.scrollHeight)).toBeLessThanOrEqual(1311);
    await page.goto('/kazu/yol#program', HAZIR);
    await expect(page.getByRole('heading', { name: 'Size göre çıkardığımız' })).toBeVisible();
    await bak('setup form as a view');
    await page.goto('/kazu#devam', HAZIR);
    await dugme(page, 'Yazmaya başla').click();
    await expect(page.getByRole('textbox', { name: 'Metin', exact: true })).toContainText('Bulgular');
    await bak('data headings on the desk');
  });
