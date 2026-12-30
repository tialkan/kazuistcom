import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { parcalar } from './_docx.ts';
import { asamalariAc, haritaya, izinGeldi } from './_kazu-yol.ts';

/**
 * No data before every permission is here in writing, whatever else is written or ticked; and the questions a student
 * takes to the advisor meanwhile.
 */
const HAZIR = { waitUntil: 'domcontentloaded' } as const;
const YOL = 'kazu.yol.v1';
const INSAN = { 'izinler.veri': 'insan', 'izinler.kaynaklar': 'insan' };
const TAM = 'Gereken bütün izinlerin yazılı geldiğini işaretlemediniz.';
const KISA = 'Yazılı izin gelmeden veri toplamaya başlamayın.';
const yolculuk = (tamam: string[], alanlar: Record<string, string> = {}, isler: string[] = []) => ({
  duzey: 'yl',
  yariyil: 3,
  durumSoruldu: true,
  tamam: Object.fromEntries(tamam.map((id) => [id, true])),
  isler: Object.fromEntries(['kur.oneri', ...isler].map((n) => [n, true])),
  alanlar,
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
});
async function ac(page: Page, kayitlar: Record<string, unknown>, adres = '/kazu/yol') {
  await page.addInitScript((k) => {
    if (sessionStorage.getItem('kuruldu')) return;
    sessionStorage.setItem('kuruldu', '1');
    for (const [a, v] of Object.entries(k)) localStorage.setItem(a, JSON.stringify(v));
  }, kayitlar);
  await page.goto(adres, HAZIR);
}
const simdi = (page: Page) => page.getByRole('region', { name: 'Şimdi' });
const not = (page: Page) => page.getByRole('note').filter({ hasText: 'veri toplamaya başlamayın' });
const kayit = (page: Page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as ReturnType<typeof yolculuk>, YOL);
const ONCE = ['danisman', 'konu', 'oneri', 'dersler'];
const ONAY = { 'izinler.onayTarihi': '2026-12-01', 'izinler.onaySayisi': 'E-1' };

test('waiting for the permission is an answer of its own, and the data stage waits with the student', async ({
  page,
}) => {
  await ac(page, { [YOL]: yolculuk(ONCE, { ...INSAN, ...ONAY }) }, '/kazu/yol#izinler/onay');
  // Which permissions may be needed is said beside the box, and the date stands next to it.
  await expect(izinGeldi(page)).toBeVisible();
  for (const x of ['etik kurul onayı', 'kurumun izni', 'Bakanlık izni'])
    await expect(page.locator('.yol-soru .kazu-kontrol')).toContainText(x);
  await page.getByRole('button', { name: 'İzni bekliyorum' }).click();
  // Other questions of the stage are open: asked once.
  await page.getByRole('group').getByRole('button', { name: 'İzni bekliyorum' }).click();
  await expect(simdi(page)).toContainText('İzni beklerken okuyun');
  await expect(simdi(page).locator('.kazu-birincil')).toHaveCount(1);
  expect((await kayit(page)).tamam).not.toHaveProperty('izinler');
  await simdi(page).getByRole('button', { name: 'İzin geldi' }).click();
  await izinGeldi(page).check();
  await page.getByRole('button', { name: 'Kaydet, aşamayı bitir' }).click();
  await page.getByRole('button', { name: 'Yine de tamamladım' }).click();
  await expect(simdi(page)).toContainText('Veriyi nasıl çözümleyeceksiniz?');
  await expect(not(page)).toHaveCount(0);
});

for (const [ad, alanlar] of [
  ['a date and a number', { ...INSAN, ...ONAY }],
  ['nothing', INSAN],
] as const)
  test(`permissions finished earlier with ${ad}: asked once, and the record waits for the answer`, async ({
    page,
  }) => {
    const y = yolculuk([...ONCE, 'izinler'], alanlar, ['kur.veri']);
    await ac(page, { [YOL]: y });
    const sor = page.getByRole('group', { name: 'Gereken bütün izinler yazılı geldi mi?' });
    await expect(sor).toContainText(KISA);
    await expect(simdi(page)).not.toContainText('Veri toplama');
    await expect(simdi(page).locator('.kazu-birincil')).toHaveCount(1);
    expect(await kayit(page)).toEqual(y);
    await sor.getByRole('button', { name: 'Hayır, bekliyorum' }).click();
    await expect(sor).toHaveCount(0);
    await expect(not(page)).toBeVisible();
    await page.reload(HAZIR);
    await expect(not(page)).toBeVisible();
    await expect(sor).toHaveCount(0);
    expect(await kayit(page)).toMatchObject({ tamam: y.tamam, alanlar: y.alanlar });
    await page.getByRole('button', { name: 'İzin geldi' }).click();
    await izinGeldi(page).check();
    await haritaya(page);
    await expect(simdi(page)).toContainText('Veri toplama ve çözümleme');
    await expect(not(page)).toHaveCount(0);
  });

test('the warning is whole at the approval, one line with the way back outside the stage, and not between', async ({
  page,
}) => {
  await ac(page, { [YOL]: yolculuk(ONCE, INSAN) }, '/kazu/yol#izinler/kim');
  for (const [yer, tam] of [
    ['izinler/kim', null],
    ['izinler/kurul', null],
    ['izinler/basvuru', null],
    ['izinler/onay', true],
    ['veri/cozum', false],
    ['veri/saklama', false],
    ['veri/deneme', false],
    ['veri/ulasilan', false],
    ['veri/sapma', false],
    ['yazim/iddia', false],
    ['yazim/son', false],
  ] as const) {
    await page.goto(`/kazu/yol#${yer}`, HAZIR);
    await expect(page.locator('#kazu-baslik')).toContainText('soru');
    await expect(not(page), yer).toHaveCount(tam === null ? 0 : 1);
    if (tam === null) continue;
    await expect(not(page), yer).toContainText(tam ? TAM : KISA);
    if (!tam) await expect(not(page), yer).not.toContainText(TAM);
    await expect(not(page).getByRole('button', { name: 'İzinler aşamasını aç' }), yer).toHaveCount(
      yer.startsWith('izinler') ? 0 : 1,
    );
  }
  // The text of a job that is done by writing stands on its screen.
  await page.goto('/kazu/yol#veri/saklama', HAZIR);
  await expect(page.getByText('Verinin ne kadar saklanacağını enstitünüze')).toBeVisible();
});

test('a box left open is said on the button, and readably on the next screen', async ({ page }) => {
  await ac(page, { [YOL]: yolculuk(['danisman', 'konu'], {}) }, '/kazu/yol#dersler/odev');
  const kutu = page.locator('.yol-soru .kazu-kontrol input');
  await expect(page.getByRole('button', { name: 'Sonra yapacağım, sıradaki soru' })).toBeVisible();
  await kutu.check();
  await expect(page.getByRole('button', { name: 'Kaydet, sıradaki soru' })).toBeVisible();
  await kutu.uncheck();
  await page.getByRole('button', { name: 'Sonra yapacağım, sıradaki soru' }).click();
  const soz = page.getByText('Önceki sorudaki işi işaretlemediniz, açık kaldı.');
  await expect(soz).toBeInViewport();
  await expect(soz).not.toHaveClass(/kazu-soluk/);
});

const liste = {
  [YOL]: yolculuk(
    ['danisman'],
    {},
    ['gozlem', 'soru', 'yakin', 'kaynak', 'onay'].map((s) => `sor.konu.${s}`),
  ),
};
const duzeltme = {
  'kazu.duzeltme.v1': {
    surum: 1,
    satirlar: [
      { id: 'a', kimden: 'danisman', istek: 'Yöntemi açın.', yanit: 'Hangi bölümde?', durum: 'soracagim' },
      { id: 'b', kimden: 'juri', istek: 'Başka istek.', yanit: 'Oldu.', durum: 'yaptim' },
    ],
  },
};

test('every open question is for the advisor: the next job is the meeting, with the list as a file', async ({
  page,
}) => {
  await ac(page, { ...liste, ...duzeltme });
  await expect(simdi(page)).toContainText('Danışmanınıza 6 soru götürün.');
  await simdi(page).getByRole('button', { name: 'Listeyi aç' }).click();
  const kart = page.locator('details', { hasText: 'Danışmanınıza soracaklarınız' });
  await expect(kart).toHaveAttribute('open', '');
  await expect(kart.getByRole('listitem')).toHaveCount(6);
  await expect(kart).toContainText('Hangi bölümde?');
  await expect(kart).not.toContainText('Başka istek.');
  const inen = page.waitForEvent('download');
  await kart.getByRole('button', { name: 'Word olarak indir' }).click();
  const d = await inen;
  expect(d.suggestedFilename().normalize('NFC')).toBe('Danışmanıma soracaklarım.docx');
  const yol = test.info().outputPath('liste.docx');
  await d.saveAs(yol);
  const m = parcalar(readFileSync(yol)).get('word/document.xml') ?? '';
  for (const s of ['Tek cümleyle neyi soruyorsunuz?', 'Yöntemi açın.', 'Hangi bölümde?'])
    expect(m).toContain(s);
  expect(m).not.toContain('Başka istek.');
});

test('the list is copied, or shown to be copied by hand where the browser refuses', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { kopya: string; izinli: boolean };
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (s: string) =>
          w.izinli ? Promise.resolve((w.kopya = s)) : Promise.reject(new Error('no')),
      },
    });
  });
  await ac(page, { ...liste, ...duzeltme });
  await simdi(page).getByRole('button', { name: 'Listeyi aç' }).click();
  const kopyala = page.getByRole('button', { name: 'Listeyi kopyala' });
  await kopyala.click();
  const metin = page.getByRole('textbox', { name: 'Liste', exact: true });
  await expect(metin).toHaveValue(/Hangi bölümde\?/);
  await page.evaluate(() => ((window as unknown as { izinli: boolean }).izinli = true));
  await kopyala.click();
  await expect(page.getByText('Liste kopyalandı.')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { kopya: string }).kopya)).toContain(
    '- Yöntemi açın.',
  );
});

for (const w of WIDTHS)
  test(`waiting, the question about old permissions and the list at ${w} px`, async ({ page }, info) => {
    await page.setViewportSize({ width: w, height: w === 375 ? 667 : 900 });
    const bak = async (ad: string) => {
      await axeGate(page, info, `izin, ${ad}, ${w}`);
      expect(
        await page.evaluate(() => {
          const k = document.querySelector('.kazu') as HTMLElement;
          return Math.max(k.scrollWidth - k.clientWidth, document.documentElement.scrollWidth - innerWidth);
        }),
      ).toBeLessThanOrEqual(0);
      await page.screenshot({ path: info.outputPath(`${ad}-${w}.png`) });
    };
    await ac(page, { [YOL]: yolculuk([...ONCE, 'izinler'], { ...INSAN, ...ONAY }), ...duzeltme });
    await expect(page.getByRole('group', { name: /Gereken bütün izinler/ })).toBeVisible();
    await bak('soruluyor');
    await page.getByRole('button', { name: 'Hayır, bekliyorum' }).click();
    await bak('bekliyor');
    await asamalariAc(page);
    await page.locator('summary', { hasText: 'Danışmanınıza soracaklarınız' }).click();
    await bak('liste');
    for (const s of ['izinler/onay', 'veri/saklama', 'veri/deneme']) {
      await page.goto(`/kazu/yol#${s}`, HAZIR);
      await expect(page.locator('#kazu-baslik')).toContainText('soru');
      await bak(s.replace('/', '-'));
    }
  });
