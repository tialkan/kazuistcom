import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { asamalariAc, haritaya, soruAc } from './_kazu-yol.ts';

/**
 * One question on a screen (ADR-0048): a beginner always sees a single thing to do, on at most two heights of a small
 * phone, and nothing written is lost on the way between the screens.
 */
const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const YOL = 'kazu.yol.v1';
const YL = ['danisman', 'konu', 'dersler', 'oneri', 'izinler', 'veri', 'yazim', 'teslim', 'savunma'];
const yolculuk = (tamam: string[], alanlar: Record<string, string> = {}, ek: object = {}) => ({
  duzey: 'yl',
  yariyil: 2,
  durumSoruldu: true,
  tamam: Object.fromEntries(tamam.map((id) => [id, true])),
  isler: { 'kur.oneri': true, 'kur.veri': true, 'kur.kaynak': true },
  alanlar,
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
  ...ek,
});
async function ac(page: Page, y: object, adres = '/kazu/yol') {
  await page.addInitScript(
    ([k, v]) => {
      if (sessionStorage.getItem('kuruldu')) return;
      sessionStorage.setItem('kuruldu', '1');
      localStorage.setItem(k, v);
    },
    [YOL, JSON.stringify(y)] as const,
  );
  await page.goto(adres, HAZIR);
}
const simdi = (page: Page) => page.getByRole('region', { name: 'Şimdi' });
const baslik = (page: Page, ad: RegExp) => page.getByRole('heading', { level: 2, name: ad });
/** The button on, whether or not a job on the screen stays open. */
const kaydet = (page: Page) => page.getByRole('button', { name: /sıradaki soru$/ });
const kayit = (page: Page) => page.evaluate((k) => localStorage.getItem(k) ?? '', YOL);
const INSAN = { 'izinler.veri': 'insan', 'izinler.kaynaklar': 'insan' };

for (const [ad, duzey, alanlar, yeterlikTarihi = ''] of [
  ['a master’s with a survey', 'yl', { ...INSAN, 'kur.yontem': 'nicel' }],
  ['a doctorate with interviews', 'dr', { ...INSAN, 'kur.yontem': 'nitel' }, '2026-09-01'],
  ['a doctorate with mixed methods', 'dr', { ...INSAN, 'kur.yontem': 'karma', 'kur.disiplin': 'saglik' }],
  [
    'a review of published results',
    'yl',
    { 'izinler.veri': 'yayin', 'izinler.kaynaklar': 'yayin', 'kur.yontem': 'derleme' },
  ],
  ['an experiment with people', 'yl', { ...INSAN, 'kur.yontem': 'deney' }],
  // Published texts have changed the method.
  [
    'published texts after a survey',
    'yl',
    { 'izinler.veri': 'yayin', 'izinler.kaynaklar': 'yayin', 'kur.yontem': 'nicel' },
  ],
  // The research question has changed after everything was written for it, and two rows are half full.
  [
    'a survey whose question has changed',
    'yl',
    {
      ...INSAN,
      'kur.yontem': 'nicel',
      'konu.dayanak': 'Lise öğretmenlerinin iş yükü 2019 ile 2025 arasında tükenmişliği nasıl etkiliyor?',
      'konu.soru': 'İlkokul öğretmenleri iş yükünü nasıl anlatıyor?',
      'izinler.basvuru': '2026-11-02',
      'oneri.esleme.1.soru': 'Ne değişti?',
      'oneri.esleme.2.veri': 'Kayıtlar',
      'veri.bulgu': 'Yirmi kayıt.',
      'veri.yorum': 'Yük artmış olabilir.',
    },
  ],
  // The tallest screens: every source ticked, and the committee's refusal with all that follows from it.
  [
    'a refused proposal with data from everywhere',
    'dr',
    {
      'izinler.veri': 'insan',
      'izinler.kaynaklar': 'insan,kapali,uretim,acik',
      'oneri.karar': 'ret_yeni',
      'oneri.kararTarihi': '2026-11-01',
    },
  ],
] as const)
  test(`every question of ${ad} fits in two heights of a small phone`, async ({ page }, info) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: 375, height: 667 });
    // The permissions are missing and every limit is behind: the warnings take room too.
    await ac(page, yolculuk(['danisman'], alanlar, { duzey, yariyil: 14, yeterlikTarihi }));
    const asamalar = (await asamalariAc(page)).getByRole('button');
    const n = await asamalar.count();
    const olcum: string[] = [];
    const uzun: string[] = [];
    for (let i = 0; i < n; i++) {
      // WebKit allows a page a hundred new addresses in half a minute; a robot gets there, a reader does not.
      await page.reload(HAZIR);
      await asamalariAc(page);
      await asamalar.nth(i).click();
      const sorular = page.locator('details', { hasText: 'Bu aşamanın soruları' }).locator('ol button');
      const t = await sorular.count();
      expect(t).toBeGreaterThan(0);
      expect(t).toBeLessThanOrEqual(5);
      for (let j = 0; j < t; j++) {
        const kart = page.locator('summary', { hasText: 'Bu aşamanın soruları' });
        if (!(await sorular.nth(j).isVisible())) await kart.click();
        await sorular.nth(j).click();
        await expect(page.locator('#kazu-baslik')).toContainText(`soru ${j + 1} / ${t}`);
        const o = await page.evaluate(() => {
          // The list this test opened itself; what the page opens on its own is measured.
          for (const d of document.querySelectorAll<HTMLDetailsElement>('.kazu details'))
            if (d.textContent?.startsWith('Bu aşamanın soruları')) d.open = false;
          const k = document.querySelector('.kazu') as HTMLElement;
          const say = (s: string) => s.split(/\s+/).filter((x) => /\p{L}/u.test(x)).length;
          let kelime = say(k.innerText);
          for (const s of k.querySelectorAll('select')) kelime -= say(s.innerText);
          return {
            boy: k.scrollHeight,
            kelime,
            ad: document.querySelector('#kazu-baslik')?.textContent ?? '',
          };
        });
        olcum.push(`${o.boy} px, ${(o.boy / 667).toFixed(2)} ekran, ${o.kelime} kelime: ${o.ad}`);
        if (o.boy > 2 * 667) uzun.push(olcum.at(-1) ?? '');
      }
    }
    await info.attach('olcum', { body: olcum.join('\n'), contentType: 'text/plain' });
    if (process.env.KAZU_OLCUM) console.log(olcum.join('\n'));
    expect(uzun).toEqual([]);
  });

test('a stage is walked question by question, and nothing written on the way is lost', async ({ page }) => {
  await ac(page, yolculuk(['danisman']));
  await expect(simdi(page).locator('.kazu-birincil')).toHaveCount(1);
  await page.getByRole('button', { name: 'Bu işe git' }).click();
  const ilk = baslik(page, /soru 1 \/ 5 Konunuz hangi sorundan çıkıyor\?/);
  await expect(ilk).toBeFocused();
  await page.getByLabel('Hangi sorun dikkatinizi çekti?').fill('İki karar çelişiyor.');
  await kaydet(page).click();
  const ikinci = baslik(page, /soru 2 \/ 5/);
  await expect(ikinci).toBeFocused();
  await expect(ikinci).toBeInViewport();

  // The small questions are optional, closed, and say that they stay here.
  await expect(page.getByLabel(/hangi küçük soruları/)).toBeHidden();
  await page.locator('summary', { hasText: 'Alt sorularınız ve beklentiniz' }).click();
  await page.getByLabel(/hangi küçük soruları/).fill('Önce ne değişti?');
  await expect(page.getByText('yapay zekâya gönderilmez').first()).toBeVisible();

  // Written, then left by each of the ways out without a word being saved by hand.
  await page.getByLabel('Araştırma sorunuz').fill('Kira ne zaman uyarlanır?');
  await page.getByRole('button', { name: 'Önceki soru' }).click();
  await expect(ilk).toBeFocused();
  await expect(page.getByLabel('Hangi sorun dikkatinizi çekti?')).toHaveValue('İki karar çelişiyor.');
  await page.goBack();
  await expect(ikinci).toBeFocused();
  await expect(page.getByLabel('Araştırma sorunuz')).toHaveValue('Kira ne zaman uyarlanır?');
  await page.reload(HAZIR);
  await expect(page.getByLabel(/hangi küçük soruları/)).toHaveValue('Önce ne değişti?');

  // Saved without an answer: the page goes on and says that the question is open.
  await kaydet(page).click();
  await expect(baslik(page, /soru 3 \/ 5/)).toBeFocused();
  await kaydet(page).click();
  await expect(page.getByText('Önceki soru açık kaldı.')).toBeVisible();
  for (let i = 0; i < 4; i++) await page.goBack();
  await expect(page).toHaveURL(/\/kazu\/yol/);
  await haritaya(page);
  await expect(simdi(page)).toContainText('Tez konusu ve araştırma sorusu');
  await expect(simdi(page)).toContainText('Bu soruya sizden önce kim yaklaştı?');
});

test('a question for the advisor stays open, waits in the list and leaves it when answered', async ({
  page,
}) => {
  await ac(page, yolculuk(['danisman']), '/kazu/yol#konu/soru');
  await page.getByRole('button', { name: 'Danışmanıma soracağım' }).click();
  await expect(page.getByText('danışmanınıza soracaklarınıza eklendi')).toBeVisible();
  await haritaya(page);
  const kart = page.locator('details', { hasText: 'Danışmanınıza soracaklarınız' });
  await kart.locator('summary').click();
  await expect(kart.getByRole('listitem')).toHaveCount(1);
  expect(await kayit(page)).not.toContain('"konu.2":true');
  await page.reload(HAZIR);
  await kart.locator('summary').click();
  await kart.getByRole('button', { name: 'Tek cümleyle neyi soruyorsunuz?', exact: true }).click();
  await page.getByLabel('Araştırma sorunuz').fill('Kira ne zaman uyarlanır?');
  await kaydet(page).click();
  await haritaya(page);
  await expect(kart).toHaveCount(0);

  // Nobody can be asked before there is an advisor: the question is only passed.
  await soruAc(page, 'Danışman ve çalışma alanı');
  await expect(page.getByRole('button', { name: 'Danışmanıma soracağım' })).toHaveCount(0);
});

test('a stage with open questions asks once before it is finished', async ({ page }) => {
  await ac(page, yolculuk(['danisman']), '/kazu/yol#konu/onay');
  await page.getByRole('button', { name: 'Kaydet, aşamayı bitir' }).click();
  const grup = page.getByRole('group', { name: 'Bu aşamada açık kalan sorular: 5 / 5' });
  await expect(grup).toBeFocused();
  await grup.getByRole('button', { name: 'İlk açık soruya dön' }).click();
  await expect(baslik(page, /soru 1 \/ 5/)).toBeFocused();
  await page.goBack();
  await page.getByRole('button', { name: 'Kaydet, aşamayı bitir' }).click();
  await grup.getByRole('button', { name: 'Yine de tamamladım' }).click();
  await expect(page.getByText('Tez konusu ve araştırma sorusu aşaması tamamlandı.')).toBeVisible();
  await expect(simdi(page)).toContainText('Tez önerisi');
});

test('once there is a proposal, the correction list opens from every stage in one tap', async ({ page }) => {
  // Before the proposal nobody has asked for a change.
  await ac(page, yolculuk(['danisman', 'konu'], INSAN));
  await expect(simdi(page)).toBeVisible();
  for (const id of YL) {
    await page.goto(`/kazu/yol#${id}`, HAZIR);
    await page.getByRole('button', { name: 'Benden değişiklik istendi' }).click();
    await expect(page.getByLabel('Ne istendi?')).toBeFocused();
  }
});

test('the writing stage opens the saved draft on the desk', async ({ page }) => {
  await ac(page, yolculuk(YL.slice(0, 6), { 'izinler.veri': 'yayin', 'izinler.kaynaklar': 'yayin' }));
  await page.evaluate(() =>
    localStorage.setItem(
      'kazu.taslak.v1',
      JSON.stringify({
        tur: 'tez',
        baslik: 'Deneme',
        govde: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Masadaki cümle.' }] }],
        },
      }),
    ),
  );
  await expect(simdi(page)).toContainText('Araştırma ve yazım');
  await simdi(page).locator('a.kazu-birincil').click();
  await expect(page.getByRole('textbox', { name: 'Metin', exact: true })).toContainText('Masadaki cümle.');
  await page.goBack();
  await simdi(page).getByRole('button', { name: 'Aşamanın sorularını aç' }).click();
  await expect(baslik(page, /Araştırma ve yazım, soru 1/)).toBeFocused();
});

test('the method decides the last questions of the proposal, and an old answer stays in sight', async ({
  page,
}) => {
  await ac(
    page,
    yolculuk(['danisman', 'konu'], { 'oneri.yaklasim': 'Eski yaklaşım notu.' }),
    '/kazu/yol#oneri/yontem',
  );
  const yontem = page.getByLabel('Sorunuzu neyle cevaplayacaksınız?');
  await yontem.selectOption('nicel');
  await kaydet(page).click();
  await expect(page.getByLabel(/ölçmek istediğiniz şeyi ölçtüğünü/)).toBeVisible();
  await expect(page.getByLabel(/Nitel yaklaşımınızın adı ne/)).toHaveValue('Eski yaklaşım notu.');
});

test('an address of a stage or question that is not there leads to the journey', async ({ page }) => {
  await ac(page, yolculuk(['danisman']), '/kazu/yol#yeterlik/cevap');
  await expect(simdi(page)).toBeVisible();
  await page.goto('/kazu/yol#konu/yok', HAZIR);
  await expect(baslik(page, /Tez konusu ve araştırma sorusu, soru 1/)).toBeVisible();
});

test('a student without a topic is shown the way to one', async ({ page }) => {
  await ac(page, yolculuk([]));
  await expect(simdi(page)).toBeVisible();
  for (const adres of ['#danisman/ilgi', '#konu/gozlem', '#konu']) {
    await page.goto(`/kazu/yol${adres}`, HAZIR);
    await expect(page.getByRole('link', { name: 'Konunuz yoksa yedi soruyla bulun' })).toHaveAttribute(
      'href',
      '/kazu/konu',
    );
  }
});

for (const w of WIDTHS)
  test(`the next job and the questions at ${w} px`, async ({ page }, info) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: w, height: w === 375 ? 667 : 900 });
    const bak = async (ad: string) => {
      await axeGate(page, info, `yol, ${ad}, ${w}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      expect(
        await page.evaluate(() => {
          const k = document.querySelector('.kazu') as HTMLElement;
          return k.scrollWidth - k.clientWidth;
        }),
      ).toBeLessThanOrEqual(0);
      await page.screenshot({ path: info.outputPath(`${ad}-${w}.png`) });
    };
    await ac(
      page,
      yolculuk(['danisman', 'konu'], INSAN, { isler: { 'kur.oneri': true, 'sor.konu.soru': true } }),
    );
    await expect(simdi(page)).toBeVisible();
    await bak('ev');
    for (const s of await page.locator('.kazu summary').all()) await s.click();
    await bak('ev-acik');
    await page.goto('/kazu/yol#konu/soru', HAZIR);
    await expect(baslik(page, /soru 2/)).toBeVisible();
    for (const ad of [
      'Yol haritam',
      'Benden değişiklik istendi',
      'Kaydet, sıradaki soru',
      'Danışmanıma soracağım',
      'Önceki soru',
    ])
      expect(
        (await page.getByRole('button', { name: ad, exact: true }).boundingBox())?.height,
        ad,
      ).toBeGreaterThanOrEqual(44);
    await bak('soru');
    for (const s of await page.locator('.kazu summary').all()) await s.click();
    await bak('soru-acik');
    for (const s of ['oneri/yontem', 'izinler/kaynak', 'izinler/onay', 'teslim/beyan']) {
      await page.goto(`/kazu/yol#${s}`, HAZIR);
      await expect(page.locator('#kazu-baslik')).toContainText('soru');
      await bak(s.replace('/', '-'));
    }
  });
