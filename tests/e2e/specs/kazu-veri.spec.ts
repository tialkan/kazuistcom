import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { parcalar } from './_docx.ts';
import { asamaAc, asamalariAc, haritaya, izinGeldi, simdikiAsama, tamamla } from './_kazu-yol.ts';

/**
 * The stage "collecting and analysing data" and the question about the method: who sees them, that nothing of them
 * leaves the device, and that a journey from before they existed goes on where it was.
 */
const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const YOL = 'kazu.yol.v1';
const VERI = 'Veri toplama ve çözümleme';
const KAYNAK = 'Kaynak toplama ve çözümleme';
const YONTEM = 'Sorunuzu neyle cevaplayacaksınız?';
const YAYIN_YONTEMI = 'Yayımlanmış kaynakları nasıl çözümleyeceksiniz?';
const GIZLI = 'zümrütanka';

const isaretli = (idler: string[]) => Object.fromEntries(idler.map((id) => [id, true]));
const ONCE = ['danisman', 'konu', 'oneri', 'dersler', 'izinler'];
const yolculuk = (tamam: string[], alanlar: Record<string, string>, isler: string[] = []) => ({
  duzey: 'yl',
  yariyil: 4,
  durumSoruldu: true,
  tamam: isaretli(tamam),
  // The permissions these journeys finished are all here; the ones without them are in kazu-izin.spec.ts.
  isler: isaretli([...isler, 'izinler.hepsi']),
  alanlar,
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
});
/** Puts the journey in the storage once; a reload keeps what the page wrote over it. */
const koy = (page: Page, y: object) =>
  page.addInitScript(
    ([k, v]) => {
      if (sessionStorage.getItem('kuruldu')) return;
      sessionStorage.setItem('kuruldu', '1');
      localStorage.setItem(k, v);
    },
    [YOL, JSON.stringify(y)] as const,
  );
const kayit = (page: Page) => page.evaluate((k) => localStorage.getItem(k) ?? '', YOL);
const simdi = (page: Page) => page.getByRole('region', { name: 'Şimdi' });
const asamalar = (page: Page) => page.getByRole('navigation', { name: 'Aşamalar' });
const detay = (page: Page) => page.locator('.kazu-yol__asama');
const ac = asamaAc;

test('a student who collects data gets the stage after the permissions, in the words of the method', async ({
  page,
}) => {
  await koy(page, yolculuk(ONCE.slice(0, -1), {}));
  await page.goto('/kazu/yol', HAZIR);
  await asamalariAc(page);
  await expect(asamalar(page)).not.toContainText(VERI);
  await simdikiAsama(page);
  await page.getByRole('checkbox', { name: /İnsandan/ }).check();
  await page.getByLabel('Onay tarihi').fill('2026-12-01');
  await page.getByLabel('Onay sayısı').fill('E-1');
  await izinGeldi(page).check();
  await tamamla(page);
  await expect(page.getByRole('heading', { level: 2, name: VERI })).toBeFocused();

  await expect(detay(page)).toContainText('Yönetmelikte ayrı bir aşama değildir');
  await expect(detay(page)).toContainText('açık rızasını alın');
  await expect(detay(page)).toContainText('Araştırma Uygulama İzinleri Yönergesi m. 14/5');
  // The instrument is approved: the first job is to see it work, not to change it.
  await expect(detay(page)).toContainText('değiştirmeden önce izni veren kurula');
  await expect(detay(page)).toContainText('kurulun istediği onaylar gelmeden başlamayın');
  await expect(detay(page)).toContainText('Çözümleme adımlarınız boş');
  await expect(page.getByLabel('Veri gelince sırasıyla hangi işlemleri yapacaksınız?')).toBeVisible();
  await page.getByLabel(YONTEM).selectOption('nitel');
  await expect(detay(page)).not.toContainText('işlemeyen soruyu yazın');
  await page.getByLabel(/^Kodlamaya nereden başlayacaksınız/).fill('Önce açık kodlama.');
  await expect(detay(page)).not.toContainText('Çözümleme adımlarınız boş');
  // Kazu neither analyses data nor reads this stage.
  await expect(detay(page).getByRole('button', { name: "Kazu'ya sor" })).toHaveCount(0);
  await page.reload(HAZIR);
  await expect(page.getByLabel(YONTEM)).toHaveValue('nitel');
  await expect(page.getByLabel(/^Kodlamaya nereden başlayacaksınız/)).toHaveValue('Önce açık kodlama.');
  await tamamla(page);
  await haritaya(page);
  await expect(simdi(page)).toContainText('Araştırma ve yazım');

  // The method belongs to the proposal; the topic asks neither for it nor about it.
  await ac(page, 'Tez konusu ve araştırma sorusu');
  await expect(page.getByLabel(YONTEM)).toHaveCount(0);
  await expect(detay(page)).not.toContainText('Kimi ya da neyi, hangi amaçla seçtiniz?');
  await ac(page, 'Tez önerisi');
  await expect(detay(page)).toContainText('Kimi ya da neyi, hangi amaçla seçtiniz?');
  await page.getByLabel(YONTEM).selectOption('');
  await expect(detay(page)).toContainText('ne anlama geldiğini mi soruyor?');
});

test('an experiment with people is asked about groups, practitioner and loss, not about a device', async ({
  page,
}) => {
  await koy(page, yolculuk(['danisman', 'konu'], { 'kur.yontem': 'deney' }));
  await page.goto('/kazu/yol#oneri/yontem', HAZIR);
  await expect(
    page.getByText('İnsanla yapılan deney ve uygulama için "Sayısal veriyle" seçin.'),
  ).toBeVisible();
  await page.locator('summary', { hasText: 'Yönteminizin soruları' }).click();
  const uygulama = page.getByRole('heading', { name: 'İnsanla deney ya da uygulama yapıyorsanız' });
  await expect(uygulama).toHaveCount(0);
  await page.getByLabel(YONTEM).selectOption('nicel');
  await expect(uygulama).toBeVisible();
  await expect(page.getByText(/grupların denk olduğunu nasıl göstereceksiniz/)).toBeVisible();
  await expect(page.getByText(/uygulayan kişiden mi geldiğini/)).toBeVisible();
  // Mixed methods lose no question of either side.
  await page.getByLabel(YONTEM).selectOption('karma');
  await expect(page.locator('.kural-kapali li')).toHaveCount(14);
  // Kept under its old name, it is known by its source.
  await page.getByLabel(YONTEM).selectOption('deney');
  await page.goto('/kazu/yol#izinler/kaynak', HAZIR);
  await page.getByRole('checkbox', { name: /İnsandan/ }).check();
  await page.goto('/kazu/yol#veri/cozum', HAZIR);
  await expect(page.getByLabel(/^Grupları hangi ölçümle karşılaştıracak/)).toBeVisible();
  await page.goto('/kazu/yol#oneri/arac', HAZIR);
  await expect(page.getByLabel(/ölçmek istediğiniz şeyi ölçtüğünü/)).toBeVisible();
});

test('each small question gets its data, instrument and analysis, an empty cell stays open, Word has them all', async ({
  page,
}) => {
  await koy(
    page,
    yolculuk(['danisman'], { 'konu.alt': 'Ne değişti?\nKim etkilendi?', 'oneri.yontem': 'Var.' }),
  );
  await page.goto('/kazu/yol#oneri/yontem', HAZIR);
  const kart = page.locator('summary', { hasText: 'Her soru için veri, araç, çözümleme' });
  await kart.click();
  await page.getByRole('button', { name: 'Alt sorularımı buraya al' }).click();
  await expect(page.getByLabel(/^Alt soru/)).toHaveCount(2);
  await expect(page.locator('#kazu-esleme-1-veri')).toBeFocused();
  await expect(kart).toContainText('6 boş yer');
  await page.locator('#kazu-esleme-1-veri').fill('Okul kayıtları');
  await page.locator('#kazu-esleme-1-arac').fill('gerekmiyor');
  await expect(kart).toContainText('4 boş yer');
  // Emptied by hand, a row stays under the hand.
  await page.getByRole('button', { name: 'Soru ekle' }).click();
  const ucuncu = page.locator('#kazu-esleme-3-soru');
  await expect(ucuncu).toBeFocused();
  await ucuncu.fill('x');
  await ucuncu.fill('');
  await expect(ucuncu).toBeFocused();
  await page.getByRole('button', { name: '3. soruyu çıkar' }).click();
  await expect(ucuncu).toHaveCount(0);
  await expect(page.locator('li[aria-current=step]')).toContainText('açık');
  await page.reload(HAZIR);
  await expect(kart).toContainText('4 boş yer');

  // A new load: right after the reload the page may not listen to a changed address yet.
  await page.goto('about:blank');
  await page.goto('/kazu/yol#oneri/ver', HAZIR);
  const indirme = page.waitForEvent('download');
  await page.getByRole('button', { name: /Word/ }).click();
  const value = parcalar(await readFile(await (await indirme).path())).get('word/document.xml') ?? '';
  expect(value).toContain('1. Ne değişti?');
  expect(value).toContain('Hangi veri ya da kaynak? Okul kayıtları');
  expect(value).toContain('Nasıl çözümlenecek? boş');

  await page.goto('/kazu/yol#oneri/yontem', HAZIR);
  await kart.click();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: '1. soruyu çıkar' }).click();
  await expect(page.getByLabel(/^Alt soru/)).toHaveValue('Kim etkilendi?');
  expect(await kayit(page)).not.toContain('Okul kayıtları');
});

test('a changed research question asks once to look through what was written for it', async ({ page }) => {
  const uyari = page.locator('.yol-soru-degisti');
  await koy(
    page,
    yolculuk(['danisman'], {
      'konu.soru': 'Kira ne zaman uyarlanır?',
      'oneri.plan': 'Mart.',
      'izinler.basvuru': '2026-11-02',
    }),
  );
  await page.goto('/kazu/yol#konu/soru', HAZIR);
  const alan = page.getByLabel('Araştırma sorunuz');
  await expect(alan).toHaveValue('Kira ne zaman uyarlanır?');
  expect(await kayit(page)).not.toContain('konu.dayanak');
  await alan.fill('kira ne zaman uyarlanir');
  await haritaya(page);
  await expect(uyari).toHaveCount(0);
  await page.goto('/kazu/yol#konu/soru', HAZIR);
  await alan.fill('Kira neden uyarlanmaz?');
  await expect(uyari).toHaveCount(0);
  await haritaya(page);
  await expect(uyari).toContainText('Kira ne zaman uyarlanır?');
  await expect(uyari).toContainText('kurula sorun');
  await uyari.getByRole('button', { name: 'Gözden geçirdim' }).click();
  await expect(uyari).toHaveCount(0);
  await expect(page.locator('#kazu-baslik')).toBeFocused();
  await page.reload(HAZIR);
  await expect(simdi(page)).toBeVisible();
  await expect(uyari).toHaveCount(0);
  expect(await kayit(page)).toContain('Mart.');
});

test('the first look at the data asks for what it says apart from what the student thinks', async ({
  page,
}) => {
  await koy(page, yolculuk(ONCE, { 'izinler.veri': 'insan', 'izinler.kaynaklar': 'insan' }));
  await page.goto('/kazu/yol#veri/ulasilan', HAZIR);
  await expect(page.getByText(/veri ne söylüyor, siz ne düşünüyorsunuz/)).toBeVisible();
  const kart = page.locator('summary', { hasText: 'Verinin söylediği ve sizin yorumunuz' });
  await kart.click();
  await page.getByLabel('İlk parçada veri ne söylüyor?').fill('Yirmi kaydın on ikisi.');
  await page.getByLabel('Siz bunu nasıl yorumluyorsunuz?').fill('Yük artmış olabilir.');
  await page.reload(HAZIR);
  await expect(kart).toContainText('yazılı');
  await kart.click();
  await expect(page.getByLabel('Siz bunu nasıl yorumluyorsunuz?')).toHaveValue('Yük artmış olabilir.');
});

test('a student who works with published texts collects sources, without consent or raw data', async ({
  page,
}) => {
  await koy(page, yolculuk(ONCE.slice(0, -1), { 'kur.yontem': 'nicel', 'veri.cozum': 'Eski not.' }));
  await page.goto('/kazu/yol', HAZIR);
  await simdikiAsama(page);
  await page.getByRole('checkbox', { name: /Yalnız yayımlanmış/ }).check();
  // The method is another one now, and the page says so instead of changing it behind the student.
  const degisti = detay(page).getByText('Yönteminiz "Sayısal veriyle" idi.');
  await expect(degisti).toContainText('şimdi "Metin ve kaynak çözümlemesiyle" sayılıyor');
  await expect(degisti).toContainText('eski seçiminiz kayıtta durur');
  await haritaya(page);
  await expect(simdi(page)).toContainText(KAYNAK);
  await expect(simdi(page)).toContainText('Hangi kaynağı alacak, hangisini eleyeceksiniz?');
  await ac(page, KAYNAK);
  await expect(detay(page).locator('input[type=checkbox]')).toHaveCount(3);
  await expect(detay(page)).not.toContainText(/onam|açık rıza|ham veri|katılımcı|izin|saklama/i);
  const olcut = page.getByLabel('Seçim ve eleme ölçütünüz ne?');
  await olcut.fill('Son on yılın kararları.');
  // Written while the source was another one, for the same question: it is shown, not lost.
  await expect(page.getByLabel(/^Her kaynakta neyi/)).toHaveValue('Eski not.');
  await tamamla(page);
  await haritaya(page);
  await expect(simdi(page)).toContainText('Araştırma ve yazım');
  await page.reload(HAZIR);
  await ac(page, KAYNAK);
  await expect(olcut).toHaveValue('Son on yılın kararları.');
  for (const ad of ['Tez konusu ve araştırma sorusu', 'Tez önerisi', 'Araştırma ve yazım']) {
    await ac(page, ad);
    await expect(page.getByRole('heading', { level: 2, name: ad })).toBeVisible();
    await expect(page.getByLabel(YONTEM)).toHaveCount(0);
    // The proposal asks which of the two ways published texts leave; the old answer is not one of them.
    await expect(page.getByLabel(YAYIN_YONTEMI)).toHaveCount(ad === 'Tez önerisi' ? 1 : 0);
    await expect(page.locator('main')).not.toContainText(VERI);
    await expect(page.locator('main')).not.toContainText('Kaç kayıt ya da katılımcı gerekiyor');
  }
  await ac(page, 'Tez önerisi');
  await expect(detay(page)).toContainText('Hangi kaynakları neden dışarıda bıraktınız?');
  // A review that counts or combines results gets questions and a label of its own.
  await page.getByLabel(YAYIN_YONTEMI).selectOption('derleme');
  await expect(detay(page)).toContainText('Hangi çalışmaları alacağınızı taramadan önce yazdınız mı?');
  await ac(page, KAYNAK);
  await expect(page.getByLabel(/^Her kaynaktan hangi sayıyı ya da kategoriyi/)).toHaveValue('Eski not.');
  // The note waits, should the source change again.
  expect(await kayit(page)).toContain('Eski not.');
});

test('nothing of the stage and no method is previewed, sent to the model or, without consent, to the server', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const ortak = {
    'izinler.veri': 'insan',
    'izinler.kaynaklar': 'insan',
    'konu.soru': 'Kira hangi koşulda uyarlanır?',
    'oneri.yontem': 'Yirmi dosya incelenecek.',
  };
  const gizli = {
    ...Object.fromEntries(
      ['deneme', 'cozum', 'ulasilan', 'saklama', 'sapma', 'bulgu', 'yorum'].map((k) => [
        `veri.${k}`,
        `${GIZLI} ${k}`,
      ]),
    ),
    'kur.yontem': 'nitel',
    // The new questions of the method and the small questions stay on the device too.
    ...Object.fromEntries(
      [
        'konu.alt',
        'konu.dayanak',
        'oneri.arac',
        'oneri.yaklasim',
        ...['soru', 'veri', 'arac', 'cozum'].map((h) => `oneri.esleme.1.${h}`),
      ].map((k) => [k, `${GIZLI} ${k}`]),
    ),
  };
  /** What the model gets from the topic, the proposal and the desk. */
  const sor = async (alanlar: Record<string, string>) => {
    const context = await browser.newContext({ baseURL, locale: 'tr-TR' });
    const page = await context.newPage();
    const model: string[] = [];
    const giden: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET') giden.push(decodeURIComponent(r.url()) + (r.postData() ?? ''));
    });
    await koy(page, yolculuk(ONCE, alanlar, ['kur.veri', 'veri.1']));
    await page.addInitScript(() => {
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
    await page.route('https://openrouter.ai/api/v1/chat/completions', async (route) => {
      model.push(route.request().postData() ?? '');
      await route.fulfill({
        headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*' },
        body: `data: ${JSON.stringify({ choices: [{ delta: { content: '{"t":"son"}' } }] })}\n\ndata: [DONE]\n\n`,
      });
    });
    const uye = await page.request.post('/api/auth/sign-up/email', {
      headers: {
        origin: new URL(baseURL ?? 'http://localhost:3300').origin,
        'x-real-ip': `203.0.113.${Math.floor(Math.random() * 250) + 1}`,
      },
      data: {
        email: `kalite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.invalid`,
        password: `kalite-${Math.random().toString(36).slice(2)}-Parola1`,
        name: 'Kalite Deneme',
      },
    });
    expect(uye.status()).toBe(200);
    const onay = page.getByRole('group', { name: /OpenRouter'a gönderilecek/ });
    const gonder = page.getByRole('button', { name: 'Onaylıyorum, gönder' });

    await page.goto('/kazu/yol', HAZIR);
    if (alanlar['veri.sapma']) {
      // Typed on the page as well, so the save after typing is watched too.
      await ac(page, VERI);
      await page.getByLabel(/^Plandan nerede, ne zaman/).fill(`${GIZLI} sonradan`);
      await expect.poll(() => kayit(page)).toContain(`${GIZLI} sonradan`);
    }
    for (const ad of ['Tez konusu ve araştırma sorusu', 'Tez önerisi']) {
      const once = model.length;
      await ac(page, ad);
      await page.getByRole('button', { name: "Kazu'ya sor" }).click();
      await expect(gonder.or(page.getByText('Yirmi dosya')).first()).toBeAttached();
      if (await gonder.isVisible()) {
        await expect(onay).toContainText('Kira hangi koşulda');
        await expect(onay).not.toContainText(GIZLI);
        await gonder.click();
      }
      await expect.poll(() => model.length).toBe(once + 1);
    }
    await page.goto('/kazu', HAZIR);
    await page.getByRole('radio', { name: 'Tez' }).click();
    await page.getByLabel('Çalışmanın geçici başlığı').fill('Deneme');
    await page.getByRole('button', { name: 'Yazmaya başla' }).click();
    const panel = page.getByRole('complementary', { name: 'Kazu' });
    await panel.locator('#kazu-masa-sorun').fill('Kira hangi koşulda uyarlanır?');
    await panel.getByRole('button', { name: "Kazu'ya sor" }).click();
    await expect.poll(() => model.length).toBe(3);
    // Longer than the pause before an account copy would be written.
    await page.waitForTimeout(6000);
    await context.close();
    return { model, giden };
  };
  const dolu = await sor({ ...ortak, ...gizli });
  expect(dolu.model.join('\n')).toContain('Yirmi dosya incelenecek.');
  expect(dolu.giden.join('\n')).not.toContain(GIZLI);
  expect(dolu.giden.join('\n')).not.toContain('kur.yontem');
  // The method is a fixed word and may occur by chance, so the proof is that the requests are the same without it.
  const bos = await sor(ortak);
  expect(dolu.model).toEqual(bos.model);
});

test('a journey and a backup from before the stage go on where they were', async ({ page }) => {
  await koy(page, yolculuk(ONCE, { 'izinler.veri': 'kapali' }));
  await page.goto('/kazu/yol', HAZIR);
  await expect(simdi(page)).toContainText('Araştırma ve yazım');
  await asamalariAc(page);
  // Offered in the list, not as the next job.
  await expect(asamalar(page)).toContainText(VERI);

  page.on('dialog', (d) => void d.accept());
  const dosya = (yolculuk: object) => ({
    name: 'yedek.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        bicim: 'kazuist-yedek',
        surum: 1,
        tarih: '2026-12-01T00:00:00.000Z',
        baslik: '',
        taslak: null,
        yolculuk,
      }),
    ),
  });
  const bitti = [...ONCE, 'yazim', 'teslim', 'savunma', 'sonrasi'];
  // Published texts, past the permissions or finished: neither is called back to the new stage.
  for (const [tamam, beklenen] of [
    [ONCE, 'Araştırma ve yazım'],
    // Everything was ticked by an older version, which did not ask what the jury decided.
    [bitti, 'Jürinin kararını bekliyorsunuz.'],
  ] as const) {
    await page
      .locator('.kazu-yedekten input')
      .setInputFiles(dosya(yolculuk([...tamam], { 'izinler.veri': 'yayin' })));
    // The page is drawn again once the file is in, with the list closed.
    await expect(async () => {
      await asamalariAc(page);
      await expect(asamalar(page)).toContainText(KAYNAK, { timeout: 1000 });
    }).toPass();
    await expect(simdi(page)).toContainText(beklenen);
  }
  await page
    .locator('.kazu-yedekten input')
    .setInputFiles(dosya(yolculuk(bitti, { 'izinler.veri': 'insan' })));
  // The page said the same before this file too: the record says when it is in.
  await expect.poll(() => kayit(page)).toContain('"izinler.veri":"insan"');
  await expect(simdi(page)).toContainText('Jürinin kararını bekliyorsunuz.');
  await page
    .locator('.kazu-yedekten input')
    .setInputFiles(dosya(yolculuk(ONCE.slice(0, 2), { 'konu.soru': 'Yedekteki soru?' })));
  await expect(simdi(page)).toContainText('Tez önerisi');
  await asamalariAc(page);
  await expect(asamalar(page)).not.toContainText(VERI);
});

for (const w of WIDTHS)
  test(`the stage and the method at ${w} px`, async ({ page }, info) => {
    await page.setViewportSize({ width: w, height: 900 });
    await koy(page, yolculuk(ONCE.slice(0, -1), {}));
    await page.goto('/kazu/yol', HAZIR);
    // The stage grows by jobs and fields; the box under the finger must not move away.
    await simdikiAsama(page);
    const kutu = page.getByRole('checkbox', { name: /İnsandan/ });
    await kutu.scrollIntoViewIfNeeded();
    const once = await kutu.boundingBox();
    await kutu.check();
    await expect(page.getByLabel('Onay tarihi')).toBeVisible();
    const sonra = await kutu.boundingBox();
    expect(Math.abs((sonra?.y ?? 0) - (once?.y ?? 0))).toBeLessThan(4);

    await izinGeldi(page).check();
    await tamamla(page);
    await page.getByLabel(YONTEM).selectOption('karma');
    expect((await page.getByLabel(YONTEM).boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await axeGate(page, info, `yol, veri, ${w}`);
    await detay(page).screenshot({ path: info.outputPath(`veri-${w}.png`) });
    await ac(page, 'Tez konusu ve araştırma sorusu');
    await axeGate(page, info, `yol, konu ve yöntem, ${w}`);
    await detay(page).screenshot({ path: info.outputPath(`konu-${w}.png`) });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
  });
