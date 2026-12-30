import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { adresiDogrula } from './_eposta.ts';
import { kayitliMetin } from './_kazu-depo.ts';
import { asamaAc, haritaya, simdikiAsama, soruAc, tamamla, yedegiAc } from './_kazu-yol.ts';

/**
 * The correction list, and the desk and the road map as one place: the next job, the question written once, a backup for
 * a student who uses only the road map, and the way back after a decision of the jury.
 */
/** Playwright's WebKit now and then holds the load event of a page with lazy pictures; the page itself is ready. */
const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const LISTE = 'kazu.duzeltme.v1';
const YOL = 'kazu.yol.v1';
const YL = [
  'danisman',
  'konu',
  'oneri',
  'dersler',
  'izinler',
  'veri',
  'yazim',
  'teslim',
  'savunma',
  'sonrasi',
];
const DR = [
  'danisman',
  'konu',
  'dersler',
  'yeterlik',
  'oneri',
  'izinler',
  'veri',
  'izleme',
  'yazim',
  'teslim',
  'savunma',
  'sonrasi',
];

const yolculuk = (duzey: 'yl' | 'dr', simdiki: string | null, ek: object = {}) => ({
  duzey,
  yariyil: 4,
  durumSoruldu: true,
  // A stage left behind a finished one is not the next job, so only the ones before it are finished.
  tamam: Object.fromEntries(
    (duzey === 'yl' ? YL : DR)
      .slice(0, simdiki ? (duzey === 'yl' ? YL : DR).indexOf(simdiki) : undefined)
      .map((id) => [id, true]),
  ),
  isler: {},
  alanlar: {},
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
  ...ek,
});
const satir = (id: string, p: object = {}) => ({
  id,
  kimden: 'juri',
  tarih: '2026-12-05',
  yer: '2. bölüm',
  istek: `İstek ${id}`,
  tur: null,
  durum: 'yaptim',
  yanit: `Yanıt ${id}`,
  degisti: '2026-12-05T10:00:00.000Z',
  ...p,
});
/** Puts entries in the storage once; a reload keeps what the page wrote over them. */
const koy = (page: Page, kayitlar: Record<string, unknown>) =>
  page.addInitScript((k) => {
    if (sessionStorage.getItem('kuruldu')) return;
    sessionStorage.setItem('kuruldu', '1');
    for (const [a, v] of Object.entries(k)) localStorage.setItem(a, JSON.stringify(v));
  }, kayitlar);
const liste = (page: Page) =>
  page.evaluate(
    (k) => (JSON.parse(localStorage.getItem(k) ?? '{"satirlar":[]}') as { satirlar: object[] }).satirlar,
    LISTE,
  );
const simdi = (page: Page) => page.getByRole('region', { name: 'Şimdi' });
const panel = (page: Page) => page.getByRole('complementary', { name: 'Kazu' });
async function masa(page: Page, baslik = 'Düzeltme denemesi') {
  await page.goto('/kazu', HAZIR);
  await page.getByRole('radio', { name: 'Tez' }).click();
  await page.getByLabel('Çalışmanın geçici başlığı').fill(baslik);
  // With a saved draft the button says that the work will be a new one.
  await page.getByRole('button', { name: /^(Yazmaya başla|Yeni çalışma başlat)$/ }).click();
  await expect(panel(page)).toBeVisible();
}

/** Signs up and proves the address: without that the account keeps no copy. */
async function uyeOl(page: Page, baseURL: string | undefined) {
  const email = `kalite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.invalid`;
  const uye = await page.request.post('/api/auth/sign-up/email', {
    headers: {
      origin: new URL(baseURL ?? 'http://localhost:3300').origin,
      'x-real-ip': `203.0.113.${Math.floor(Math.random() * 250) + 1}`,
    },
    data: {
      email,
      password: `kalite-${Math.random().toString(36).slice(2)}-Parola1`,
      name: 'Kalite Deneme',
    },
  });
  expect(uye.status()).toBe(200);
  await adresiDogrula(page, email, baseURL);
}

test('every job that says to write leads to a field', async ({ context }) => {
  test.setTimeout(90_000);
  /** The last column: the very field of the job. */
  const isler: [string, string, 'yl' | 'dr', string][] = [
    ['danisman', '1', 'yl', 'ilgi'],
    ['konu', '4', 'yl', 'fark'],
    ['konu', '5', 'yl', 'sinir'],
    ['oneri', 'y1', 'yl', 'sonTarih'],
    ['izinler', '1', 'yl', 'kim'],
    ['izinler', '3', 'yl', 'basvuru'],
    ['izinler', '4', 'yl', 'b'],
    ['izinler', '5', 'yl', 'onayTarihi'],
    ['veri', '1', 'yl', 'deneme'],
    ['veri', '2', 'yl', 'cozum'],
    ['veri', '3', 'yl', 'saklama'],
    ['veri', '5', 'dr', 'sapma'],
    ['sonrasi', '1', 'yl', 'istek'],
    ['sonrasi', '3', 'yl', 'makale'],
  ];
  for (const [asama, is, duzey, alan] of isler) {
    // All jobs before this one are ticked, so it is the next one.
    // With a permission the plan, the storage and the consent come before the first use of the instrument.
    const once =
      asama === 'veri'
        ? ['2', '3', 'onam', '1', '4', '5']
        : ['arac', 'y1', 'y2', '1', '2', 'onam', '3', '4', '5', '6', '7'];
    const y = yolculuk(duzey, asama, {
      isler: {
        ...Object.fromEntries(once.slice(0, once.indexOf(is)).map((n) => [`${asama}.${n}`, true])),
        'kur.veri': true,
        ...(asama === 'izinler' ? {} : { 'izinler.hepsi': true }),
      },
      // The last stage asks about the decision of the jury first.
      alanlar: {
        'izinler.veri': 'insan',
        'izinler.kaynaklar': 'insan',
        'sonrasi.karar': 'duzeltme',
        // The questions without a job of their own that come before the asked one are answered.
        ...(is === '5' ? { 'veri.ulasilan': 'Yarısı.' } : {}),
        ...Object.fromEntries(
          ['amac', 'onem', 'yontem', 'plan', 'risk'].map((k) => [`oneri.${k}`, 'Yazıldı.']),
        ),
      },
    });
    // A fresh page each time: WebKit under Playwright now and then stops drawing after many quick reloads.
    const page = await context.newPage();
    await koy(page, { [YOL]: y });
    await page.goto('/kazu/yol', HAZIR);
    await page.getByRole('button', { name: 'Bu işe git' }).click();
    // The last stage's list of corrections is a screen of its own, one button away.
    if (`${asama}.${is}` === 'sonrasi.1')
      await page.getByRole('button', { name: 'Düzeltme listesini aç' }).click();
    const yer =
      alan === 'istek'
        ? page.getByLabel('Ne istendi?')
        : alan === 'sonTarih'
          ? page.getByLabel('Enstitünüzün öneri için verdiği son tarih')
          : page.locator(`#kazu-alan-${asama}-${alan}`);
    await yer.scrollIntoViewIfNeeded();
    await expect(yer, `${asama}.${is}`).toBeEditable();
    await page.close();
  }
});

test('ten requests are kept, asked a reason, handed over as a Word table and opened elsewhere from the backup', async ({
  page,
  browser,
  baseURL,
}) => {
  await koy(page, {
    [YOL]: yolculuk('yl', 'sonrasi'),
    [LISTE]: { surum: 1, satirlar: Array.from({ length: 9 }, (_, i) => satir(String(i + 1))) },
  });
  await page.goto('/kazu/yol', HAZIR);
  // One tap from the first screen to a line to write on, whatever the stage.
  await page.getByRole('button', { name: 'Düzeltme aldım' }).click();
  const istek = page.getByLabel('Ne istendi?');
  await expect(istek).toBeFocused();
  await expect(istek).toBeInViewport();
  // WebKit answers "is it visible" from before the card opened until something is painted; the student sees it.
  await page.screenshot();
  await istek.fill('Örneklem seçimini <b>gerekçelendir</b>');
  // A second tap opens another line, now that this one is written; without a word it is used again.
  await expect(page.getByLabel('Kimden?')).toHaveValue('juri');
  await page.getByLabel('Durum').selectOption('yapmadim');
  await expect(page.getByText('İsteği yapmadıysanız gerekçesini yazın')).toBeVisible();
  await expect(page.locator('.yol-sayac')).toContainText('1 istek bekliyor');
  await page.getByLabel('Neden yapmadınız?').fill('Veri kapalı.');
  await expect(page.getByText('İsteği yapmadıysanız gerekçesini yazın')).toHaveCount(0);
  await page.reload(HAZIR);
  expect(await liste(page)).toHaveLength(10);
  // The reload stays on the list; the back button leads to the journey.
  await page.goBack();
  await simdi(page).getByRole('button', { name: 'Düzeltme listesini aç' }).click();
  await page.getByLabel('Kimin istekleri?').selectOption('juri');
  const word = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Word tablosu olarak indir' }).click();
  expect((await word).suggestedFilename()).toMatch(/\.docx$/);

  // The student never opened the desk: the road map warns and gives the file.
  await yedegiAc(page);
  await expect(page.locator('.kazu-yedek')).toContainText('Henüz yedek indirmediniz.');
  const inen = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Yedeği indir' }).click();
  const dosya = test.info().outputPath('yol.json');
  await (await inen).saveAs(dosya);
  await expect(page.locator('.kazu-yedek')).toContainText('Son yedek: bugün.');
  expect(readFileSync(dosya, 'utf8')).toContain('gerekçelendir');

  const b = await (await browser.newContext({ baseURL, locale: 'tr-TR' })).newPage();
  await b.goto('/kazu/yol', HAZIR);
  await b.locator('.kazu-yedekten input').setInputFiles(dosya);
  await expect(simdi(b)).toContainText('Düzeltme, teslim ve diploma');
  expect(await liste(b)).toHaveLength(10);
  // Opened once more, nothing is doubled, and a row written here since stays.
  await b.getByRole('button', { name: 'Düzeltme aldım' }).click();
  await b.getByLabel('Ne istendi?').fill('Burada yazılan');
  await haritaya(b);
  await b.locator('.kazu-yedekten input').setInputFiles(dosya);
  await expect.poll(async () => (await liste(b)).length).toBe(11);
  await b.context().close();
});

test('a backup made on the road map holds the draft of the desk', async ({ page }) => {
  await masa(page);
  await page.locator('.kazu-metin h2:has-text("Giriş") + p').click();
  await page.keyboard.type('masada yazılan');
  await expect.poll(() => kayitliMetin(page)).toContain('masada yazılan');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [
    YOL,
    JSON.stringify(yolculuk('yl', 'konu')),
  ] as const);
  await page.goto('/kazu/yol', HAZIR);
  await yedegiAc(page);
  const inen = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Yedeği indir' }).click();
  const dosya = test.info().outputPath('iki.json');
  await (await inen).saveAs(dosya);
  expect(readFileSync(dosya, 'utf8')).toContain('masada yazılan');
  // and the draft is still the desk's
  await page.goto('/kazu', HAZIR);
  await page.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
  await expect(page.getByRole('textbox', { name: 'Metin' })).toContainText('masada yazılan');
});

test('the desk shows one next job, the way to the road map, and remembers the step until a new work', async ({
  page,
}) => {
  await koy(page, {
    [YOL]: yolculuk('yl', 'yazim', { alanlar: { 'konu.soru': 'Kira ne zaman uyarlanır?' } }),
  });
  await masa(page);
  const p = panel(page);
  // The eight steps are named as a part of the road, with one next job of their own.
  await expect(p).toContainText('aşamasının aracıdır (aşama');
  await expect(p.getByText('Masada sıradaki iş:')).toHaveCount(1);
  await expect(p.getByRole('link', { name: 'Yol haritam' })).toHaveAttribute('href', '/kazu/yol');
  await p.getByRole('button', { name: 'Yol haritanızdaki soruyu iddia kartına alın' }).click();
  const soru = p.locator('#kazu-masa-sorun');
  await expect(soru).toBeFocused();
  // The question of the road map comes only when the student takes it.
  await expect(soru).toHaveValue('');
  await expect(p).toContainText('Kira ne zaman uyarlanır?');
  await p.getByRole('button', { name: 'Bu soruyu al' }).click();
  await expect(soru).toHaveValue('Kira ne zaman uyarlanır?');
  await expect(p.getByRole('button', { name: 'Bu soruyu al' })).toHaveCount(0);
  await expect(p.getByRole('button', { name: 'Sorunuza bir cümlelik cevap yazın' })).toBeVisible();

  // No step opens an empty panel.
  for (const b of await p.locator('.kazu-asamalar button').all()) {
    await b.click();
    await expect(p.locator('.yol-adim .kazu-kart').first()).toBeVisible();
  }
  await p.locator('.kazu-asamalar button').nth(3).click();
  await expect.poll(() => kayitliMetin(page)).toContain('Kira ne zaman');
  await page.reload(HAZIR);
  await expect(p.locator('.kazu-asamalar button').nth(3)).toHaveAttribute('aria-current', 'step');

  page.on('dialog', (d) => void d.accept());
  await masa(page, 'Yeni çalışma');
  await expect(p.locator('.kazu-asamalar button').nth(1)).toHaveAttribute('aria-current', 'step');
  expect(await page.evaluate(() => localStorage.getItem('kazu.masa.adim.v1'))).toBeNull();
});

test('the list opens on the desk with one tap and is the same list', async ({ page }) => {
  await koy(page, {
    [YOL]: yolculuk('yl', 'yazim'),
    [LISTE]: { surum: 1, satirlar: [satir('a', { durum: 'bekliyor', kimden: 'danisman' })] },
  });
  await masa(page);
  const p = panel(page);
  await p.getByRole('button', { name: 'Düzeltme listenizde 1 istek bekliyor' }).click();
  await p.getByRole('button', { name: /İstek a/ }).click();
  await p.getByLabel('Durum').selectOption('yaptim');
  await expect(p.getByRole('button', { name: /istek bekliyor/ })).toHaveCount(0);
  page.on('dialog', (d) => void d.accept());
  await p.getByRole('button', { name: 'Satırı sil' }).click();
  expect(await page.evaluate((k) => localStorage.getItem(k), LISTE)).not.toContain('İstek a');
});

test('a backup opened over a journey of the account is not sent over it, and the page says where it is', async ({
  page,
  baseURL,
}) => {
  await uyeOl(page, baseURL);
  await koy(page, { [YOL]: yolculuk('yl', 'konu', { alanlar: { 'konu.soru': 'Hesaptaki soru?' } }) });
  await page.goto('/kazu/yol', HAZIR);
  await page.getByRole('button', { name: 'Hesabımda sakla' }).click();
  await page.getByRole('button', { name: 'Hesabıma kaydet' }).click();
  await expect(page.getByText('Hesabınıza kaydedildi.')).toBeVisible();

  const yazan: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' && r.url().includes('kazu-documents')) yazan.push(r.postData() ?? '');
  });
  page.on('dialog', (d) => void d.accept());
  const eski = yolculuk('yl', 'konu', { alanlar: { 'konu.soru': 'Eski dosyadaki soru?' } });
  await page.locator('.kazu-yedekten input').setInputFiles({
    name: 'yedek.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        bicim: 'kazuist-yedek',
        surum: 1,
        tarih: '2026-12-01T00:00:00.000Z',
        baslik: '',
        taslak: null,
        yolculuk: eski,
      }),
    ),
  });
  await expect(page.getByText('Hesabınıza kaydedildi.')).toHaveCount(0);
  await asamaAc(page, 'Tez konusu ve araştırma sorusu');
  await expect(page.getByLabel('Araştırma sorunuz')).toHaveValue('Eski dosyadaki soru?');
  await expect(page.getByText('Bu çalışma yalnız bu cihazda duruyor.')).toBeVisible();
  await page.getByLabel(/Neyi kapsam dışında/).fill('Sonradan yazılan');
  // Longer than the pause before the account copy is written.
  await page.waitForTimeout(6000);
  expect(yazan).toEqual([]);
});

test('one limit stands after a decision on the proposal, not two', async ({ page }) => {
  await koy(page, {
    [YOL]: yolculuk('dr', 'oneri', {
      yeterlikTarihi: '2026-06-01',
      alanlar: { 'oneri.karar': 'ret_ayni', 'oneri.kararTarihi': '2026-11-01' },
    }),
  });
  await page.goto('/kazu/yol', HAZIR);
  await simdikiAsama(page);
  const asama = page.locator('.kazu-yol__asama');
  await expect(asama).toContainText('1 Şubat 2027');
  await expect(asama).not.toContainText('1 Aralık 2026');
});

test('nothing of the list is previewed, sent to the model or kept in the account', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const GIZLI = 'zümrütanka';
  const satirlar = [
    satir('g', { istek: `${GIZLI} istek`, yer: `${GIZLI} yer`, yanit: `${GIZLI} yanıt`, durum: 'bekliyor' }),
  ];
  await koy(page, {
    [YOL]: yolculuk('dr', 'izleme', { alanlar: { 'izleme.yapilan': 'Anket bitti, veri girildi.' } }),
    [LISTE]: { surum: 1, satirlar },
    'kazu.yz.kural.v1': { cevap: 'izin', tarih: '2026-12-01' },
  });
  await page.addInitScript(() =>
    sessionStorage.setItem(
      'kazuist.byok.v1',
      JSON.stringify({
        v: 1,
        provider: 'openrouter',
        model: 'anthropic/claude-haiku-5.5',
        apiKey: 'sk-or-v1-test-0000000000000000000000000000000000',
        zdr: false,
      }),
    ),
  );
  const model: string[] = [];
  const giden: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET') giden.push(decodeURIComponent(r.url()) + (r.postData() ?? ''));
  });
  await page.route('https://openrouter.ai/api/v1/chat/completions', async (route) => {
    model.push(route.request().postData() ?? '');
    await route.fulfill({
      headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*' },
      body: `data: ${JSON.stringify({ choices: [{ delta: { content: '{"t":"son"}' } }] })}\n\ndata: [DONE]\n\n`,
    });
  });
  await uyeOl(page, baseURL);
  const onay = page.getByRole('group', { name: /OpenRouter'a gönderilecek/ });

  await page.goto('/kazu/yol', HAZIR);
  await soruAc(page, /^\d+ Tez izleme raporları/);
  await page.getByRole('button', { name: 'Düzeltme aldım' }).click();
  // From a stage the list opens on a line, with the people whose requests that stage brings.
  await expect(page.getByLabel('Ne istendi?')).toBeFocused();
  await expect(page.getByLabel('Kimden?')).toHaveValue('komite');
  await expect(page.locator('.kazu-duzeltme')).toContainText(GIZLI);
  await asamaAc(page, /^\d+ Tez izleme raporları/);
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect(onay).toContainText('Anket bitti');
  await expect(onay).not.toContainText(GIZLI);
  await page.getByRole('button', { name: 'Onaylıyorum, gönder' }).click();
  await expect.poll(() => model.length).toBe(1);
  await page.getByRole('button', { name: 'Hesabımda sakla' }).click();
  await expect(page.getByText('Düzeltme listeniz gönderilmez, bu cihazda kalır.')).toBeVisible();
  await page.getByRole('button', { name: 'Hesabıma kaydet' }).click();
  await expect(page.getByText('Hesabınıza kaydedildi.')).toBeVisible();
  // The account has no copy of the list, so the age of the backup is still told.
  await yedegiAc(page);
  await expect(page.locator('.kazu-yedek')).toContainText('Henüz yedek indirmediniz.');

  await masa(page);
  const p = panel(page);
  await p.locator('#kazu-masa-sorun').fill('Kira hangi koşulda uyarlanır?');
  await p.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect.poll(() => model.length).toBe(2);
  await page.getByRole('button', { name: 'Hesabımda sakla' }).click();
  await page.getByRole('button', { name: 'Hesabıma kaydet' }).click();
  await expect(page.getByText('Hesabınıza kaydedildi.')).toBeVisible();

  expect(giden.some((g) => g.includes('kazu-documents'))).toBe(true);
  expect(giden.join('\n')).toContain('Anket bitti');
  expect(giden.join('\n')).not.toContain(GIZLI);
});

test('a correction decision offers the way back instead of congratulations', async ({ page }) => {
  await koy(page, { [YOL]: yolculuk('yl', null, { duzeltmeTarihi: '2026-11-02' }) });
  await page.goto('/kazu/yol', HAZIR);
  await expect(simdi(page)).not.toContainText('Tebrikler');
  await page.getByRole('button', { name: 'Kararı aç' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /Jüri ne karar verdi/ })).toBeFocused();
  await expect(page.getByLabel('Jürinin kararı')).toHaveValue('duzeltme');
  await page.getByRole('button', { name: 'Bu aşamaları yeniden aç' }).click();
  await expect(simdi(page).getByRole('button', { name: 'Bu işe git' })).toBeVisible();
  await expect(simdi(page)).toContainText(/teslim/i);

  // Defended again: once the new decision is written, the journey ends.
  for (let i = 0; i < 3; i++) await tamamla(page);
  await haritaya(page);
  await expect(simdi(page)).not.toContainText('Tebrikler');
  await page.getByRole('button', { name: 'Kararı aç' }).click();
  await page.getByLabel('Jürinin kararı').selectOption('kabul');
  await haritaya(page);
  await expect(simdi(page)).toContainText('Tebrikler');
  await asamaAc(page, 'Düzeltme, teslim ve diploma');
  await page.getByLabel('Jürinin kararı').selectOption('ret');
  await haritaya(page);
  await expect(simdi(page)).not.toContainText('Tebrikler');
});

for (const w of WIDTHS)
  test(`the list and the next job at ${w} px`, async ({ page }, info) => {
    await page.setViewportSize({ width: w, height: 900 });
    await koy(page, {
      [YOL]: yolculuk('yl', 'sonrasi', { duzeltmeTarihi: '2026-11-02' }),
      [LISTE]: {
        surum: 1,
        satirlar: [
          satir('uzun', { istek: 'Çokuzunbirsözcük'.repeat(12) }),
          satir('b', { durum: 'yapmadim', yanit: '' }),
        ],
      },
    });
    await page.goto('/kazu/yol', HAZIR);
    await page.getByRole('button', { name: 'Düzeltme aldım' }).click();
    await expect(page.getByLabel('Ne istendi?')).toBeFocused();
    await axeGate(page, info, `yol, liste, ${w}`);
    expect((await page.getByLabel('Durum').boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await page.screenshot({ path: info.outputPath(`yol-${w}.png`), fullPage: true });
    await masa(page);
    await axeGate(page, info, `masa, sıradaki iş, ${w}`);
    await page.screenshot({ path: info.outputPath(`masa-${w}.png`) });
    // On a phone the panel lies over the page; the first tap in it may only open it (being fixed apart).
    const git = panel(page).getByRole('button', { name: /^Düzeltme listesi/ });
    await git.click();
    if ((await git.getAttribute('aria-current')) !== 'step') await git.click();
    await expect(panel(page).locator('.kazu-duzeltme')).toBeVisible();
    await axeGate(page, info, `masa, liste, ${w}`);
    await panel(page).locator('.kazu-duzeltme').scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(`masa-liste-${w}.png`) });
  });
