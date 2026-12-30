import { expect, test, type Locator, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { haritayiCikar, kurHazir, kurulum, ozeteDek, type Kurulum } from './_kazu-yol.ts';

/** Four students who know neither the site nor the stages; the record is docs/kazu/ilk-giris-denemesi.md. */
const simdi = (p: Page) => p.getByRole('region', { name: 'Şimdi' });
const TIPLER: readonly [string, Kurulum, string, string, boolean][] = [
  [
    'a master’s in the first semester without a topic',
    { konu: false },
    'Size uygun bir tez konusu bulun.',
    '9 aşamalık yolun başındasınız',
    false,
  ],
  [
    'a late master’s in the fifth semester',
    {
      yariyil: 5,
      bitenler: ['Danışmanım atandı', 'Tez konum enstitüde kesinleşti', 'Derslerimi ve seminerimi bitirdim'],
    },
    'Ne yapmak istiyorsunuz, bu neden gerekli?',
    "9 aşamadan 3'ü tamam",
    true,
  ],
  [
    'a doctorate before the examination',
    { program: 'dr', yariyil: 4, bitenler: ['Danışmanım atandı', 'Derslerimi ve seminerimi bitirdim'] },
    'Neye, hangi sırayla çalışacaksınız?',
    "11 aşamadan 2'si tamam",
    false,
  ],
  [
    'a doctorate with a date for the defence',
    {
      program: 'dr',
      yariyil: 8,
      bitenler: [
        'Danışmanım atandı',
        'Tez konum enstitüde kesinleşti',
        'Derslerimi ve seminerimi bitirdim',
        'Yeterlik sınavını geçtim',
        'Tez önerim kabul edildi',
        'Tez izleme raporlarımı tamamladım',
        'Tezin bütün bölümlerini yazdım',
        'Tezimi enstitüye teslim ettim',
      ],
    },
    'Teziniz alana ne ekledi?',
    "11 aşamadan 8'i tamam",
    true,
  ],
];

for (const [ad, k, is, yer, degisir] of TIPLER)
  test(`${ad} sees the next job, its reason and the way on one phone screen`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('link', { name: 'Yol haritanızı görün' }).click();
    await kurulum(page, k);
    await expect(simdi(page)).toContainText(is);
    // The reason and the finish line stand on the question, not here as well.
    if (k.konu ?? true) await expect(simdi(page)).not.toContainText(/ biter[.;]/);
    await expect(simdi(page)).not.toContainText('yarıyılda mısınız');
    await expect(simdi(page).locator('.kazu-birincil')).toHaveCount(1);
    await expect(simdi(page).locator('.kazu-birincil')).toBeInViewport({ ratio: 1 });
    const yol = page.getByRole('region', { name: 'Yolunuz' });
    await expect(yol.getByText(yer)).toBeInViewport({ ratio: 1 });
    await expect(yol.getByRole('listitem').first()).toBeInViewport({ ratio: 1 });
    // Before there is a proposal nobody has asked for a change.
    await expect(page.getByRole('button', { name: 'Benden değişiklik istendi' })).toHaveCount(
      degisir ? 1 : 0,
    );
  });

test('a student without a topic comes back from the seven questions with one, and may see the advisor meanwhile', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kazu/yol');
  await kurulum(page, { konu: false });
  // The advisor has a limit of its own this semester, so the way there is open without a topic.
  await simdi(page).getByRole('button', { name: 'Neyi merak ediyorsunuz?' }).click();
  await expect(page.getByRole('heading', { level: 2 })).toContainText('Neyi merak ediyorsunuz?');
  await page.getByRole('button', { name: 'Yol haritam', exact: true }).click();
  await simdi(page).getByRole('link', { name: 'Konu bulmaya başla' }).click();
  const ileri = page.getByRole('button', { name: /^Kaydet, / });
  for (let n = 1; n <= 7; n++) {
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`Soru ${n} / 7`);
    await expect(ileri).toBeEnabled();
    for (const k of await page.locator('.konu-ic textarea').all())
      await k.fill(n === 7 ? 'Öğretmenler grup ödevini nasıl değerlendiriyor?' : `Cevap ${n}`);
    await ileri.click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aday konularınız');
  // Half way: the map still says what is left, now as going back to the candidates.
  await page.goto('/kazu/yol');
  await simdi(page).getByRole('link', { name: 'Adaylarınıza dönün' }).click();
  await page.getByRole('button', { name: 'Bu soruyu yol haritama yaz' }).click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('kazu.yol.v1')))
    .toContain('Öğretmenler grup ödevini');
  await page.goto('/kazu/yol');
  // The topic is found: what is asked next is who to talk to, with the summary already written.
  await expect(simdi(page)).toContainText('Bölümünüzde kim, ne çalışıyor?');
  await expect(simdi(page)).not.toContainText('tez konusu bulun');
  await page.goto('/kazu/yol#danisman/ozet');
  await page.reload();
  await expect(page.locator('#kazu-alan-danisman-ozet')).toHaveValue(/^Öğretmenler grup ödevini/);
});

test('no answer is ready, the browser goes back one question, and an answer can be put right at the end', async ({
  page,
}) => {
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await expect(page.locator('form [aria-pressed=true], form :checked')).toHaveCount(0);
  await ozeteDek(page, { yariyil: 3 });
  await page.goBack();
  await expect(page.getByRole('heading', { name: /Hangilerini bitirdiniz/ })).toBeFocused();
  await expect(page.getByRole('checkbox', { name: 'Hiçbiri' })).toBeChecked();
  await page.goForward();
  await page.getByRole('button', { name: 'Değiştir: Yarıyıl' }).click();
  await page.getByRole('button', { name: '2. yarıyıl', exact: true }).click();
  await expect(page.locator('.kur-ozet')).toContainText('2. yarıyıl');
  await haritayiCikar(page);
  await expect(simdi(page)).toBeVisible();
});

test('the setup is done with the keyboard alone', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurHazir(page);
  const bas = async (l: Locator, tus = 'Enter') => {
    await expect(l).toBeVisible();
    for (let i = 0; i < 40 && !(await l.evaluate((e) => e === document.activeElement)); i++)
      await page.keyboard.press('Tab');
    await expect(l).toBeFocused();
    await page.keyboard.press(tus);
  };
  const dugme = (name: string | RegExp) => page.getByRole('button', { name, exact: true });
  await bas(dugme('Hayır, yok ya da emin değilim'));
  await bas(dugme(/^Tezli yüksek lisans/));
  await bas(dugme('1. yarıyıl'));
  await bas(dugme('Şimdi geç'));
  await expect(page.getByRole('searchbox')).toBeVisible();
  await bas(dugme('Şimdi geç'));
  await bas(page.getByRole('checkbox', { name: 'Hiçbiri' }), 'Space');
  await bas(dugme('Devam et'));
  await bas(dugme('Yol haritamı çıkar'));
  await bas(simdi(page).getByRole('link', { name: 'Konu bulmaya başla' }));
  await expect(page).toHaveURL(/\/kazu\/konu$/);
});

test('a question that waits for somebody says for whom, and "stuck" leads on without artificial intelligence', async ({
  page,
}) => {
  await page.goto('/kazu/yol');
  await kurulum(page, { yariyil: 3, bitenler: ['Danışmanım atandı'] });
  await page.goto('/kazu/yol#konu/onay');
  await page.reload();
  await expect(page.getByText('Bu adım için danışmanınızın ve enstitünüzün onayı gerekir.')).toBeVisible();
  const takildim = page.locator('details', { hasText: 'Takıldım' });
  await takildim.locator('summary').click();
  await takildim.getByRole('button', { name: 'Tek cümleyle neyi soruyorsunuz?' }).click();
  await expect(page.getByRole('heading', { level: 2 })).toContainText('Tek cümleyle neyi soruyorsunuz?');
});

test('a journey of an earlier version opens on the map, unasked and unchanged', async ({ page }) => {
  const eski = JSON.stringify({
    duzey: 'dr',
    yariyil: 5,
    durumSoruldu: true,
    tamam: { danisman: true, konu: true, dersler: true },
    isler: { 'dersler.1': true },
    alanlar: { 'konu.soru': 'Eski soru?' },
    yeterlikTarihi: '',
    duzeltmeTarihi: '',
    yorumlar: {},
  });
  await page.goto('/hukuki/cerezler');
  await page.evaluate((y) => localStorage.setItem('kazu.yol.v1', y), eski);
  await page.goto('/kazu/yol');
  await expect(simdi(page)).toContainText('Yeterlik sınavı');
  await expect(page.getByText('Tez konunuz belli mi?')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('kazu.yol.v1'))).toBe(eski);
});

for (const width of WIDTHS)
  test(`home, each kind of question, summary, map and desk at ${width} px: axe, overflow, picture`, async ({
    page,
  }, info) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: width === 375 ? 667 : 900 });
    const bak = async (ad: string) => {
      await axeGate(page, info, `${ad} at ${width}`);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        ad,
      ).toBeLessThanOrEqual(0);
      await info.attach(`${ad}-${width}.png`, { body: await page.screenshot(), contentType: 'image/png' });
    };
    const sec = (name: string | RegExp) => page.getByRole('button', { name, exact: true }).click();
    await page.goto('/');
    await bak('home');
    await page.goto('/kazu/yol');
    await kurHazir(page);
    await bak('topic');
    await sec('Hayır, yok ya da emin değilim');
    await bak('programme');
    await sec(/^Tezli yüksek lisans/);
    await sec('Emin değilim, birlikte sayalım');
    await bak('counting');
    // A reload stays on this question (kazu-karar.spec.ts); here the setup starts over.
    await page.evaluate(() => localStorage.removeItem('kazu.kur.v1'));
    await page.goto('/hukuki/cerezler');
    await page.goto('/kazu/yol');
    await kurHazir(page);
    await ozeteDek(page, { konu: false });
    await bak('summary');
    await haritayiCikar(page);
    await bak('map');
    await page.goto('/kazu/yol#danisman/ilgi');
    await page.reload();
    await page.locator('summary', { hasText: 'Takıldım' }).click();
    await bak('question');
    await page.goto('/kazu');
    await page.getByRole('radio', { name: 'Tez' }).click();
    await page.getByRole('button', { name: 'Yazmaya başla' }).click();
    await expect(page.getByRole('textbox', { name: 'Metin', exact: true })).toBeVisible();
    await bak('desk');
  });
