import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { asamaAc, haritaya, haritayiCikar, izinGeldi, kurHazir, ozeteDek, tamamla } from './_kazu-yol.ts';

/**
 * What the second walk of four students found (docs/kazu/ilk-giris-denemesi.md): the decision of the jury, the semester,
 * the duration, what the desk holds, and answers that were asked for twice.
 */
const oku = (f: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../content/kurum/${f}.json`, import.meta.url), 'utf8'));
interface Universite {
  id: string;
  ad: string;
  tur: string;
  kural: string | null;
}
const { universiteler } = oku('universiteler') as { universiteler: Universite[] };
const bul = (f: (u: Universite) => boolean) => {
  const u = universiteler.find(f);
  if (!u) throw new Error('not in the data');
  return u;
};
const duzeltmeKurali = (u: Universite) =>
  u.kural
    ? (
        oku(u.kural) as {
          alanlar: Record<
            string,
            { yl: { degerler?: { madde: string; sonuc?: string; birimler: unknown }[] } }
          >;
        }
      ).alanlar.duzeltme?.yl.degerler?.find((d) => d.sonuc && !d.birimler)
    : undefined;
/** Its own text says that the enrolment ends after a correction that fails. */
const okunmus = bul((u) => !!duzeltmeKurali(u));
const ilisik = duzeltmeKurali(okunmus) ?? { madde: '-' };
const kktc = bul((u) => u.tur === 'kktc' && !u.kural);
const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const YOL = 'kazu.yol.v1';
const YARIYIL = 'kazu.yariyil.v1';
const KIP = {
  yl: ['danisman', 'konu', 'oneri', 'dersler', 'izinler', 'veri', 'yazim', 'teslim', 'savunma'],
  dr: [
    ...['danisman', 'konu', 'dersler', 'yeterlik', 'oneri', 'izinler', 'veri', 'izleme', 'yazim'],
    ...['teslim', 'savunma'],
  ],
} as const;
type Duzey = 'yl' | 'dr' | 'drl';
interface Yolculuk {
  duzey: Duzey;
  yariyil: number;
  tamam: Record<string, true>;
  isler: Record<string, true>;
  alanlar: Record<string, string>;
  duzeltmeTarihi: string;
  [k: string]: unknown;
}
const yolculuk = (duzey: Duzey, tamam: readonly string[], ek: Partial<Yolculuk> = {}): Yolculuk => ({
  duzey,
  yariyil: 4,
  durumSoruldu: true,
  tamam: Object.fromEntries(tamam.map((id) => [id, true as const])),
  alanlar: {},
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
  ...ek,
  isler: { 'kur.oneri': true, 'kur.veri': true, ...ek.isler },
});
/** Defended; the data were the student's own, with every permission. */
const savundu = (d: Duzey, ek: Partial<Yolculuk> = {}) =>
  yolculuk(d, KIP[d === 'yl' ? 'yl' : 'dr'], {
    ...ek,
    isler: { 'izinler.hepsi': true, ...ek.isler },
    alanlar: { 'izinler.veri': 'insan', 'izinler.kaynaklar': 'insan', ...ek.alanlar },
  });
const bugun = () => new Date().toLocaleDateString('sv');
/** The semester was said today, so the card has the job alone; `null` leaves the question to the page. */
async function ac(page: Page, y: Yolculuk, yariyilGunu: string | null = bugun(), adres = '/kazu/yol') {
  await page.addInitScript(
    (v) => {
      if (sessionStorage.getItem('kuruldu')) return;
      sessionStorage.setItem('kuruldu', '1');
      for (const [a, x] of Object.entries(v)) if (x) localStorage.setItem(a, x);
    },
    {
      [YOL]: JSON.stringify(y),
      [YARIYIL]: yariyilGunu
        ? JSON.stringify({ yariyil: y.yariyil, gun: yariyilGunu, soruldu: yariyilGunu })
        : '',
    },
  );
  await page.goto(adres, HAZIR);
}
const simdi = (page: Page) => page.getByRole('region', { name: 'Şimdi' });
const ileri = (page: Page) => page.locator('.yol-ileri');
const dugme = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const karar = (page: Page) => page.getByLabel('Jürinin kararı');
const gunYaz = (page: Page, gun: string) => page.locator('#kazu-karar-tarihi').fill(gun);
const kayit = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as Yolculuk, YOL);
const adimlar = async (page: Page) => {
  await page.locator('summary', { hasText: 'Bu aşamanın soruları' }).click();
  return page.locator('.yol-sorular > li > button');
};
const soru = (page: Page, ad: string) =>
  expect(page.getByRole('heading', { level: 2, name: new RegExp(ad) })).toBeVisible();

test.describe('the four decisions of the jury', () => {
  test('none yet: the decision is waited for, nothing else is asked and nobody is congratulated', async ({
    page,
  }, info) => {
    await ac(page, savundu('yl'));
    await expect(simdi(page)).toContainText('Jürinin kararını bekliyorsunuz.');
    await expect(simdi(page)).not.toContainText(/Tebrikler|makale|cilt/i);
    await expect(page.locator('.yol-serit')).toContainText("10 aşamadan 9'u tamam");
    await dugme(page, 'Kararı yaz').click();
    await expect(await adimlar(page)).toHaveCount(1);
    await axeGate(page, info, 'no decision');
    await dugme(page, 'Karar gelince yazacağım').click();
    await expect(simdi(page)).toContainText('Kararı yaz');
    // The whole stage in one list does not finish it either.
    await asamaAc(page, /Düzeltme, teslim ve diploma/);
    await expect(dugme(page, 'Bu aşamayı tamamladım')).toHaveCount(0);
  });

  test('accepted: the bound copies, the article, and only then the congratulation', async ({ page }) => {
    await ac(page, savundu('yl'));
    await dugme(page, 'Kararı yaz').click();
    await karar(page).selectOption('kabul');
    await expect(await adimlar(page)).toHaveCount(3);
    // Without the day of the defence there is no last day: saving asks for it.
    await ileri(page).click();
    await expect(page.getByText(/^Savunmanın tarihini yazın\./)).toBeVisible();
    await haritaya(page);
    await expect(simdi(page).locator('.yol-son-gun')).toContainText('Savunmanızın tarihini yazın');
    await dugme(page, 'Tarihi yaz').click();
    await gunYaz(page, bugun());
    await ileri(page).click();
    await soru(page, 'Ciltli');
    await haritaya(page);
    await expect(simdi(page)).not.toContainText('Tebrikler');
    await tamamla(page);
    await expect(simdi(page)).toContainText('Tebrikler');
  });

  for (const d of ['yl', 'dr'] as const)
    test(`a correction, ${d}: the date, the last day, both stages again, and the second defence`, async ({
      page,
    }) => {
      await ac(page, savundu(d));
      await dugme(page, 'Kararı yaz').click();
      await karar(page).selectOption('duzeltme');
      // Without the date there is no last day: saving asks for it and opens nothing.
      await ileri(page).click();
      await expect(
        page
          .locator('.kazu-kabuk, body')
          .getByText(/^Kararın tarihini yazın\./)
          .first(),
      ).toBeVisible();
      expect((await kayit(page)).tamam).toHaveProperty('savunma');
      await page.locator('#kazu-karar-tarihi').fill('2026-12-10');
      await expect(page.getByText(/Kaydettiğinizde şu aşamalar yeniden açılır/)).toBeVisible();
      await ileri(page).click();
      await expect(page.getByText(/Önce jürinin istediklerini yazın/)).toBeVisible();
      const { tamam } = await kayit(page);
      expect(tamam).not.toHaveProperty('teslim');
      expect(tamam).not.toHaveProperty('savunma');
      await haritaya(page);
      // The last day is the first line of the card: three months for a master's, six for a doctorate (9/8, 22/6).
      const son = d === 'yl' ? /10 Mart 2027/ : /10 Haziran 2027/;
      await expect(simdi(page).locator('.yol-son-gun')).toContainText(son);
      await expect(simdi(page)).not.toContainText(/Tebrikler|makale/i);
      await tamamla(page);
      await tamamla(page);
      await haritaya(page);
      await expect(simdi(page)).toContainText('Yeniden savunmanızın kararını bekliyorsunuz.');
      await dugme(page, 'Kararı yaz').click();
      await expect(karar(page)).toHaveValue('');
      await expect(karar(page).locator('option')).toHaveCount(3);
      await karar(page).selectOption('kabul');
      await gunYaz(page, bugun());
      await haritaya(page);
      await tamamla(page);
      await expect(simdi(page)).toContainText('Tebrikler');
    });

  test('a thesis defended again before it was written down opens nothing', async ({ page }) => {
    await ac(page, savundu('yl'), bugun(), '/kazu/yol#sonrasi/karar');
    await karar(page).selectOption('duzeltme');
    await dugme(page, 'Gerek yok, yeniden savundum').click();
    await expect(karar(page)).toHaveValue('');
    expect((await kayit(page)).tamam).toHaveProperty('savunma');
  });

  for (const d of ['yl', 'dr', 'drl'] as const)
    test(`rejected, ${d}: what it means, the appeal to ask about, and questions ready to send`, async ({
      page,
    }, info) => {
      await ac(page, savundu(d));
      await dugme(page, 'Kararı yaz').click();
      await karar(page).selectOption('ret');
      const ret = page.locator('.yol-ret');
      await expect(ret).toContainText('Bu kararla ne olur?');
      await expect(ret).toContainText(/ilişi/i);
      await expect(ret).toContainText(d === 'yl' ? 'm. 9/' : 'm. 22/');
      // On its own and before everything else that has to be read.
      await expect(ret.locator('strong').first()).toContainText('cevabını beklemeyin');
      await expect(ret).toContainText('Bu, itiraz yolu olmadığı anlamına gelmez.');
      // A master's without a thesis is open to a master's student and to a doctorate begun without one (9/9, 17/4).
      await expect(ret.getByText(/Tezsiz yüksek lisans diploması isteyebilir miyim/)).toHaveCount(
        d === 'dr' ? 0 : 1,
      );
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await axeGate(page, info, `rejected, ${d}, ${width}`);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        ).toBeLessThanOrEqual(0);
      }
      await haritaya(page);
      await expect(simdi(page)).toContainText('Jüri tezinizi reddetti.');
      await expect(simdi(page)).not.toContainText(/Tebrikler|makale|cilt/i);
      // No count of what is finished and no jobs of the semester after it.
      await expect(page.locator('.yol-serit')).toHaveCount(0);
      await expect(page.locator('.kazu')).not.toContainText(
        /aşamadan|Bu dönemin işleri|Her yarıyıl yapacaklarınız/,
      );
      await page.reload(HAZIR);
      await dugme(page, 'Ne olacağını ve ne soracağınızı görün').click();
      await expect(ret).toBeVisible();
    });
});

const sabit = (page: Page, gun: string) => page.clock.setFixedTime(new Date(`${gun}T12:00:00`));

for (const [d, madde] of [
  ['yl', 'm. 10/1'],
  ['dr', 'm. 23/2'],
] as const)
  test(`accepted, ${d}: the last day for the copies is the first line, and what to do once it is behind`, async ({
    page,
    context,
  }, info) => {
    const okunur = info.project.name === 'chromium';
    if (okunur) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await sabit(page, '2027-01-20');
    await ac(page, savundu(d), '2027-01-20', '/kazu/yol#sonrasi/karar');
    await karar(page).selectOption('kabul');
    await gunYaz(page, '2027-01-15');
    await expect(page.locator('.yol-soru')).toContainText('15 Şubat 2027');
    await ileri(page).click();
    await expect(page.locator('.yol-soru .yol-son-gun')).toContainText('15 Şubat 2027');
    await haritaya(page);
    const ilk = simdi(page).locator('.yol-son-gun');
    await expect(ilk).toContainText(new RegExp(`15 Şubat 2027.*${madde}`));
    // Before the job itself.
    const [a, b] = [await ilk.boundingBox(), await simdi(page).locator('.kazu-yol__buyuk').boundingBox()];
    expect(a?.y ?? 0).toBeLessThan(b?.y ?? 0);
    await axeGate(page, info, `accepted, ${d}`);
    await sabit(page, '2027-02-16');
    await page.reload(HAZIR);
    await expect(simdi(page).locator('.kazu-yol__buyuk')).toContainText('Ciltli kopyaları verdiniz mi?');
    await dugme(page, 'Vermedim, enstitüye soracağım').click();
    await expect(simdi(page)).toContainText('hakkınızı kaybedebilirsiniz');
    await dugme(page, 'Soruyu kopyala').click();
    if (okunur)
      expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
        '15 Ocak 2027 tarihli savunmada',
      );
    await axeGate(page, info, `accepted, late, ${d}`);
    await dugme(page, 'Enstitüme sordum').click();
    await page.reload(HAZIR);
    await expect(ilk).toContainText('Bu tarih geride kaldı.');
    await dugme(page, 'Verdim').click();
    await expect(simdi(page).locator('.yol-son-gun')).toHaveCount(0);
    expect((await kayit(page)).isler).toHaveProperty(['sonrasi.2']);
  });

test('a university with thirty days: the shorter limit is said, and why', async ({ page }) => {
  const u = bul((x) => x.kural === 'erciyes');
  await page.addInitScript(
    (v) => localStorage.setItem('kazu.kurum.v1', v),
    JSON.stringify({ universite: u.id, ad: u.ad, tur: u.tur }),
  );
  await sabit(page, '2027-01-20');
  await ac(
    page,
    savundu('dr', { alanlar: { 'sonrasi.karar': 'kabul', 'sonrasi.savunmaTarihi': '2027-01-15' } }),
    '2027-01-20',
  );
  await expect(simdi(page).locator('.yol-son-gun')).toContainText(/14 Şubat 2027.*15 Şubat 2027.*daha kısa/);
});

test('a last day that is behind comes before the question about the semester', async ({ page }) => {
  await sabit(page, '2027-04-10');
  const y = savundu('yl', {
    alanlar: { 'sonrasi.karar': 'duzeltme', 'sonrasi.yenidenAcildi': 'duzeltme' },
    duzeltmeTarihi: '2026-12-20',
  });
  const tamam = Object.fromEntries(
    Object.entries(y.tamam).filter(([id]) => id !== 'teslim' && id !== 'savunma'),
  );
  await ac(page, { ...y, tamam }, '2026-10-10');
  const soru = simdi(page).getByText(/^Hâlâ \d+\. yarıyılda/);
  await expect(soru.first()).toBeVisible();
  const sure = await simdi(page)
    .getByText(/süreniz dolmuş/)
    .first()
    .boundingBox();
  const yariyil = await soru.first().boundingBox();
  expect((sure?.y ?? NaN) + (sure?.height ?? NaN)).toBeLessThanOrEqual(yariyil?.y ?? NaN);
});

test('the time for the correction is behind: defended or not is the first job', async ({ page }, info) => {
  await sabit(page, '2027-04-10');
  const y = savundu('yl', {
    alanlar: { 'sonrasi.karar': 'duzeltme', 'sonrasi.yenidenAcildi': 'duzeltme' },
    duzeltmeTarihi: '2026-12-20',
  });
  const tamam = Object.fromEntries(
    Object.entries(y.tamam).filter(([id]) => id !== 'teslim' && id !== 'savunma'),
  );
  await ac(page, { ...y, tamam }, '2027-04-10');
  await expect(simdi(page).locator('.kazu-yol__buyuk')).toContainText(
    'Yeniden savunma süreniz dolmuş görünüyor.',
  );
  await expect(simdi(page)).not.toContainText('Teslim öncesi kontrol');
  await dugme(page, 'Savunmadım, enstitüye soracağım').click();
  await expect(simdi(page)).toContainText('20 Aralık 2026 tarihinde düzeltme kararı verildi');
  await expect(simdi(page)).toContainText('hakkınızı kaybedebilirsiniz');
  await axeGate(page, info, 'correction, late');
  await dugme(page, 'Enstitüme sordum').click();
  await expect(simdi(page).locator('.yol-son-gun')).toContainText('20 Mart 2027');
  await dugme(page, 'Savundum, kararı yazacağım').click();
  await expect(karar(page)).toHaveValue('');
  await expect(karar(page).locator('option')).toHaveCount(3);
});

test('a decision at a university whose rules were read, and at one the national regulation does not bind', async ({
  page,
}) => {
  const sec = async (u: { id: string; ad: string; tur: string }, k: string) => {
    await page.evaluate(
      ([y, u]) => {
        localStorage.setItem('kazu.yol.v1', y);
        localStorage.setItem('kazu.kurum.v1', u);
      },
      [
        JSON.stringify(savundu('yl', { alanlar: { 'sonrasi.karar': k } })),
        JSON.stringify({ universite: u.id, ad: u.ad, tur: u.tur }),
      ] as const,
    );
    await page.goto('/kazu/yol#sonrasi/karar', HAZIR);
    await page.reload(HAZIR);
  };
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/hukuki/cerezler', HAZIR);
  await sec(okunmus, 'ret');
  // After a rejection the rule is there and does not open by itself.
  const retKurali = page
    .locator('.yol-soru details')
    .filter({ hasText: 'Üniversitenizin düzeltme ve ret kuralı' })
    .first();
  await expect(retKurali).not.toHaveAttribute('open', '');
  await retKurali.locator('summary').first().click();
  await expect(retKurali.locator('strong').first()).toContainText('Ulusal yönetmelik (m. 9/7)');
  await expect(retKurali.locator('h3')).toHaveText('Düzeltme kararı da aldıysanız');
  const kural = page.locator('.yol-soru details').filter({ hasText: 'Üniversitenizin kuralı' }).first();
  await expect(retKurali).toContainText(/ilişi/i);
  // The article of the university's own text stands beside the national one.
  await expect(retKurali).toContainText(new RegExp(`m\\. ${ilisik.madde}`));
  await expect(page.locator('.yol-ret')).toContainText('m. 9/7');
  for (const k of ['kabul', 'duzeltme']) {
    await sec(okunmus, k);
    // Open once in the stage: where the decision is written after a correction, at the copies after acceptance.
    if (k === 'kabul') {
      await expect(kural).toHaveCount(0);
      await page.getByText('Bu adımın kuralı şu soruda açık duruyor:').getByRole('button').click();
      await soru(page, 'Ciltli');
    }
    await expect(kural).toHaveAttribute('open', '');
    if (process.env.KAZU_OLCUM)
      console.log(k, await page.evaluate(() => document.querySelector('.kazu')?.scrollHeight));
  }
  await sec(kktc, 'ret');
  const ret = page.locator('.yol-ret');
  await expect(ret).toContainText('kurumunuzda kendiliğinden uygulanmaz');
  await expect(ret).not.toContainText(/m\. \d/);
});

test('the semester is asked about once, kept on this device, and moves the durations', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-03-01T10:00:00') });
  await ac(page, yolculuk('yl', ['danisman'], { yariyil: 2 }), '2026-12-20');
  const sor = page.getByRole('group', { name: /Hâlâ 2\. yarıyılda mısınız/ });
  await expect(sor).toBeVisible();
  // Shown once: not again on that day, nor on the next one.
  for (const gun of ['2027-03-01', '2027-03-02']) {
    await page.clock.setFixedTime(new Date(`${gun}T12:00:00`));
    await page.reload(HAZIR);
    await expect(simdi(page)).toBeVisible();
    await expect(sor).toHaveCount(0);
  }
  await page.clock.setFixedTime(new Date('2027-05-03T10:00:00'));
  await page.reload(HAZIR);
  await sor.getByRole('button', { name: '3. yarıyıla geçtim' }).click();
  await expect(page.getByText('Yarıyılınız 3 oldu.')).toBeVisible();
  await expect(simdi(page)).toContainText('Yönetmelikteki süre 2. yarıyılın sonuydu (m. 8/1).');
  expect((await kayit(page)).yariyil).toBe(3);
  expect(JSON.stringify(await kayit(page))).not.toMatch(/2027-0[35]/);
  expect(await page.evaluate((k) => localStorage.getItem(k), YARIYIL)).toContain('2027-05-03');
});

test('an older journey without a date is asked once', async ({ page }) => {
  await ac(page, yolculuk('yl', ['danisman'], { yariyil: 2 }), null);
  const sor = page.getByRole('group', { name: /Hâlâ 2\. yarıyılda mısınız/ });
  await sor.getByRole('button', { name: 'Evet', exact: true }).click();
  await expect(sor).toHaveCount(0);
  await page.reload(HAZIR);
  await expect(simdi(page)).toBeVisible();
  await expect(sor).toHaveCount(0);
});

for (const [n, metin] of [
  [6, 'Son yarıyılınızda görünüyorsunuz.'],
  [7, 'En uzun süreniz dolmuş görünüyor.'],
] as const)
  test(`the duration in semester ${n} is the first job, with the question to send`, async ({
    page,
    context,
  }, info) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await ac(
      page,
      yolculuk('yl', ['danisman', 'konu', 'oneri', 'dersler'], { yariyil: n, isler: { 'kur.konu': true } }),
    );
    await expect(simdi(page).locator('.kazu-yol__buyuk')).toContainText(metin);
    await expect(simdi(page).locator('.kazu-birincil')).toHaveCount(1);
    await dugme(page, 'Soruyu kopyala').click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(`${n}. yarıyıldayım`);
    await axeGate(page, info, `duration, ${n}`);
    await expect(simdi(page)).toContainText('Sonra yapacağınız iş:');
    await dugme(page, 'Enstitüme sordum').click();
    await expect(simdi(page)).toContainText('Tezinizin verisi nereden gelecek?');
    await page.reload(HAZIR);
    await expect(simdi(page).locator('.kazu-yol__buyuk')).not.toContainText(metin);
  });

test('semesters that do not count are entered from the card', async ({ page }) => {
  await ac(page, yolculuk('yl', ['danisman', 'konu'], { yariyil: 7 }));
  await dugme(page, 'Süreden sayılmayan yarıyılımı gir').click();
  await expect(page.getByRole('heading', { name: /sayılmayan/ })).toBeVisible();
});

test('what the desk holds is shown, and marked only when the student says so', async ({ page }) => {
  await page.goto('/kazu', HAZIR);
  await page.getByRole('radio', { name: 'Tez' }).click();
  await dugme(page, 'Yazmaya başla').click();
  const p = page.getByRole('complementary', { name: 'Kazu' });
  await p.locator('#kazu-masa-sorun').fill('Kira ne zaman uyarlanır?');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [
    YOL,
    JSON.stringify(yolculuk('yl', KIP.yl.slice(0, 6), { isler: { 'izinler.hepsi': true } })),
  ] as const);
  await expect
    .poll(async () => {
      await page.goto('/kazu/yol#yazim/iddia', HAZIR);
      return page.locator('.yol-masada').textContent();
    })
    .toContain('1 / 4 alan dolu');
  expect((await kayit(page)).isler).not.toHaveProperty('yazim.1');
});

test('while the permission is waited for, the plan of the analysis is offered as well', async ({ page }) => {
  const y = yolculuk('yl', KIP.yl.slice(0, 5), {
    alanlar: { 'izinler.veri': 'insan', 'izinler.kaynaklar': 'insan' },
  });
  await ac(page, y);
  await dugme(page, 'Hayır, bekliyorum').click();
  await expect(simdi(page).locator('.kazu-birincil')).toHaveCount(1);
  await dugme(page, 'Çözümleme planınızı yazın').click();
  await soru(page, 'çözümle');
  await expect(page.getByRole('note').filter({ hasText: 'Yazılı izin gelmeden' })).toHaveCount(1);
});

test('the permission is warned about at the choice, and the consent has three boxes and its article in the basis', async ({
  page,
}) => {
  await ac(page, yolculuk('yl', KIP.yl.slice(0, 4)), bugun(), '/kazu/yol#izinler/kaynak');
  const uyari = page.getByText('Yazılı izin gelmeden veri toplamaya başlamayın.');
  await expect(uyari).toHaveCount(0);
  await page.locator('.yol-soru input[type=checkbox]').first().check();
  await expect(uyari).toBeVisible();
  await page.goto('/kazu/yol#izinler/kurul', HAZIR);
  await expect(page.getByRole('note').filter({ hasText: 'Yazılı izin' })).toHaveCount(0);
  const onam = page.locator('.yol-soru .kazu-kontrol input');
  await expect(onam).toHaveCount(3);
  await expect(page.locator('.yol-soru .kazu-kontrol')).not.toContainText('m. ');
  await page.locator('summary', { hasText: 'Dayanak' }).click();
  await expect(page.getByText(/m\. 4\/2-g/).first()).toBeVisible();
  await page.goto('/kazu/yol#izinler/onay', HAZIR);
  await expect(izinGeldi(page)).toBeVisible();
});

test('the answers of the setup and the question it stood at survive a reload, and go when the map is there', async ({
  page,
}) => {
  await page.goto('/kazu/yol', HAZIR);
  await kurHazir(page);
  await dugme(page, 'Evet, konum belli').click();
  await dugme(page, /^Tezli yüksek lisans/).click();
  const baslik = page.getByRole('heading', { name: /^Soru 3 \/ \d/ });
  await expect(baslik).toBeVisible();
  await page.reload(HAZIR);
  await expect(baslik).toBeVisible();
  await page.goBack();
  await expect(dugme(page, /^Tezli yüksek lisans/)).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => localStorage.removeItem('kazu.kur.v1'));
  await page.goto('/hukuki/cerezler', HAZIR);
  await page.goto('/kazu/yol', HAZIR);
  await kurHazir(page);
  await ozeteDek(page);
  expect(await page.evaluate(() => localStorage.getItem('kazu.kur.v1'))).toContain('"duzey":"yl"');
  await haritayiCikar(page);
  await expect(simdi(page)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('kazu.kur.v1'))).toBeNull();
});
