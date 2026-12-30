import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { axeGate } from './_axe.ts';
import {
  asamalariAc,
  haritaya,
  haritayiCikar,
  kurHazir,
  kurulum,
  listeyeGec,
  ozeteDek,
  soruAc,
  universiteSec,
  yedegiAc,
} from './_kazu-yol.ts';

/** The rules of the student's university on the road map (ADR-0050). Every expected text comes from the data. */
interface Deger {
  ozet: string;
  madde: string;
  sayi: number | null;
  birimler: string[] | null;
  uygulanir: { kime: string } | null;
}
interface Hucre {
  durum: string;
  degerler?: Deger[];
}
const oku = (f: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../content/kurum/${f}.json`, import.meta.url), 'utf8'));
const { universiteler } = oku('universiteler') as {
  universiteler: { id: string; ad: string; tur: string; kural: string | null }[];
};
const kurallar = (id: string) => oku(id) as { alanlar: Record<string, Record<'yl' | 'dr' | 'drl', Hucre>> };
const bul = <T>(l: T[], f: (x: T) => boolean): T => {
  const x = l.find(f);
  if (!x) throw new Error('not in the data');
  return x;
};
const herkese = (h: Hucre | undefined) =>
  (h?.degerler ?? []).filter((d) => !d.birimler).length === h?.degerler?.length;
// The data are read again every semester: a case they no longer hold is skipped, not failed.
const okunmus = bul(universiteler, (u) => {
  const a = u.kural && kurallar(u.kural).alanlar;
  return (
    !!a && a.azamiSure?.yl.durum === 'var' && herkese(a.azamiSure.yl) && a.yayinSarti?.yl.durum === 'var'
  );
});
const ayrilan = universiteler.find((u) => {
  const l = u.kural ? (kurallar(u.kural).alanlar.azamiSure?.yl.degerler ?? []) : [];
  return l.length > 1 && l.every((d) => d.uygulanir);
});
const okunmamis = bul(universiteler, (u) => u.tur === 'devlet' && !u.kural);
const kktc = bul(universiteler, (u) => u.tur === 'kktc' && !u.kural);

const kart = (page: Page) => page.getByRole('region', { name: 'Üniversitemin kuralları' });
const hepsi = (page: Page) => page.getByRole('button', { name: 'Bütün kuralları göster' }).click();
const kural = (page: Page, ad: string) =>
  kart(page)
    .locator('details.yol-kart')
    .filter({ has: page.locator('summary', { hasText: ad }) })
    .first();
const temiz = (page: Page, ad: string) => axeGate(page, test.info(), ad);
/** Pictures for the pull request: the page scrolls inside a fixed layer, so the window is made as tall as it. */
const cek = async (page: Page, ad: string) => {
  if (!process.env.KAZU_OLCUM) return;
  const boy = page.viewportSize();
  const uzun = await page.evaluate(() => document.querySelector('.kazu')?.scrollHeight ?? innerHeight);
  if (boy) await page.setViewportSize({ width: boy.width, height: uzun });
  await page.screenshot({ path: `test-results/kurum/${ad}.png` });
  if (boy) await page.setViewportSize(boy);
};

test('a university whose rules were read: from the choice to the rule, its article and its students', async ({
  page,
}) => {
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { universite: okunmus.ad, yariyil: 2 });
  await expect(kart(page)).toContainText(okunmus.ad);
  await cek(page, 'okunmus-harita');
  const degerler = kurallar(okunmus.kural ?? '').alanlar.azamiSure?.yl.degerler ?? [];
  const sure = kural(page, 'En uzun süre');
  await sure.locator('summary').first().click();
  for (const d of degerler) {
    await expect(sure).toContainText(d.ozet);
    if (d.uygulanir) await expect(sure).toContainText(d.uygulanir.kime);
    await expect(sure.getByRole('link', { name: `m. ${d.madde}` }).first()).toHaveAttribute(
      'href',
      /^https?:/,
    );
  }
  await expect(sure).toContainText('Kime uygulanır:');
  await expect(sure).toContainText('tarihinde okundu');
  // The publication is said long before its turn, and all rules stand in one place.
  await expect(kart(page).getByText('Erkenden bakın: yayın şartı')).toBeVisible();
  await temiz(page, 'map');
  await hepsi(page);
  await expect(page.getByRole('heading', { name: 'Üniversitemin kuralları' })).toBeFocused();
  await expect(kart(page)).toContainText('Son söz her zaman enstitünüzündür.');
  const yayin = kurallar(okunmus.kural ?? '').alanlar.yayinSarti?.yl.degerler?.[0];
  if (yayin) await expect(kart(page)).toContainText(yayin.ozet);
  await temiz(page, 'all rules');
  await cek(page, 'okunmus-hepsi');
  // At the stage that needs it: closed beside the question, open in the list of the stage.
  await soruAc(page, /Dersler/);
  await expect(page.locator('summary', { hasText: 'Üniversitenizin kuralı' })).toBeVisible();
  await listeyeGec(page);
  await expect(page.locator('details[open] > summary', { hasText: 'Üniversitenizin kuralı' })).toBeVisible();
});

test('what the student entered is weighed against the rule: a warning, and the way stays open', async ({
  page,
}) => {
  const d = kurallar(okunmus.kural ?? '').alanlar.azamiSure?.yl.degerler?.[0];
  const n = d?.sayi ?? 0;
  const metin = d?.madde ?? '-';
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await ozeteDek(page, { universite: okunmus.ad, yariyil: n + 1 });
  // The summary cites the text of the university, whether its number is its own or the national one.
  await expect(page.getByText(new RegExp(`Üniversitenizin metni.*m\\. ${metin}`))).toBeVisible();
  await haritayiCikar(page);
  const uyari = page.getByText(new RegExp(`${n}\\. yarıyılın sonuydu`)).first();
  await expect(uyari).toBeVisible();
  await soruAc(page, /Danışman/);
  await page.getByRole('textbox').first().fill('Yazı kalır.');
  await page.getByRole('button', { name: /^Kaydet/ }).click();
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('kazu.yol.v1'))).toContain('Yazı kalır.');
});

test('a text that parts the students is shown with all its parts', async ({ page }) => {
  test.skip(!ayrilan, 'no text of the data parts the students in the longest duration');
  if (!ayrilan) return;
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { universite: ayrilan.ad });
  const sure = kural(page, 'En uzun süre');
  await sure.locator('summary').first().click();
  for (const d of kurallar(ayrilan.kural ?? '').alanlar.azamiSure?.yl.degerler ?? []) {
    await expect(sure).toContainText(d.ozet);
    await expect(sure).toContainText(d.uygulanir?.kime ?? '-');
  }
  await expect(sure).toContainText('Metin öğrencileri ayırıyor.');
});

test('a university whose rules were not read: the national regulation and the questions to copy', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { universite: okunmamis.ad });
  await expect(kart(page)).toContainText('kurallarını henüz okumadık');
  await expect(kart(page)).toContainText('Ulusal yönetmelik (m. 7/1)');
  await hepsi(page);
  await page.getByRole('button', { name: 'Soruları kopyala' }).click();
  await expect(page.getByText('Sorular kopyalandı.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Merhaba[^]*1\. .*\?[^]*yayın/);
  await temiz(page, 'unread');
  await cek(page, 'okunmamis-hepsi');
});

test('Northern Cyprus: no duration of the national regulation is calculated', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { universite: kktc.ad, yariyil: 7 });
  await expect(kart(page)).toContainText('kendiliğinden uygulanmaz');
  await cek(page, 'kktc-harita');
  await asamalariAc(page);
  await expect(page.locator('.kazu-sure', { hasText: /yarıyıl/ })).toHaveCount(0);
  if (process.env.KAZU_OLCUM) console.log(await page.locator('.kazu-sure').allInnerTexts());
  await hepsi(page);
  await expect(kart(page).getByText(/^Ulusal yönetmelik \(m\./)).toHaveCount(0);
  await temiz(page, 'cyprus');
});

test('the choice is made, changed and deleted on the map, and stays in this browser', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page);
  await page.getByRole('button', { name: 'Üniversitemi seç' }).click();
  await universiteSec(page, okunmamis.ad);
  await expect(kart(page)).toContainText(okunmamis.ad);
  await page.reload();
  await expect(kart(page)).toContainText(okunmamis.ad);
  await page.getByRole('button', { name: 'Üniversiteyi değiştir' }).click();
  await universiteSec(page, okunmus.ad);
  await expect(kart(page)).toContainText(okunmus.ad);
  // Not in the journey, which goes to the account and into the backup.
  const kayitlar = await page.evaluate(() => ({ ...localStorage }));
  expect(kayitlar['kazu.kurum.v1']).toContain(okunmus.id);
  for (const [k, v] of Object.entries(kayitlar))
    if (k !== 'kazu.kurum.v1') expect(v, k).not.toContain(okunmus.ad);
  expect(Object.keys(JSON.parse(kayitlar['kazu.yol.v1'] ?? '{}'))).not.toContain('kurum');
  await yedegiAc(page);
  const inen = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Yedeği indir/ }).click();
  const yedek = readFileSync(await (await inen).path(), 'utf8');
  expect(yedek).toContain('yariyil');
  expect(yedek).not.toContain('kazu.kurum');
  expect(yedek).not.toContain(okunmus.ad);
  await hepsi(page);
  await page.getByRole('button', { name: 'Seçimi sil' }).click();
  await expect(page.getByText('Seçiminiz silindi.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('kazu.kurum.v1'))).toBeNull();
  await haritaya(page);
  await expect(page.getByRole('button', { name: 'Üniversitemi seç' })).toBeVisible();
});

test('the server cannot tell which university was chosen', async ({ browser }) => {
  const istekler = async (universite: string) => {
    const baglam = await browser.newContext();
    const page = await baglam.newPage();
    const l: string[] = [];
    page.on('request', (r) => l.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`));
    await page.goto('/kazu/yol');
    await kurHazir(page);
    const ilk = l.length;
    await kurulum(page, { universite });
    await hepsi(page);
    await page.reload();
    await expect(kart(page)).toContainText(universite);
    await page.waitForLoadState('networkidle');
    await baglam.close();
    expect(ilk).toBeGreaterThan(0);
    return [...new Set(l)].filter((x) => /\/_next\/static\/|POST/.test(x)).sort();
  };
  const [a, b, c] = [await istekler(okunmus.ad), await istekler(okunmamis.ad), await istekler(kktc.ad)];
  expect(b).toEqual(a);
  expect(c).toEqual(a);
});

test('a list that does not load leaves the setup open', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await page.getByRole('button', { name: 'Evet, konum belli' }).click();
  await page.getByRole('button', { name: /^Tezli yüksek lisans/ }).click();
  await page.getByRole('button', { name: '1. yarıyıl', exact: true }).hover();
  await page.waitForLoadState('networkidle');
  await page.route('**/_next/static/**', (r) => r.abort());
  await page.getByRole('button', { name: '1. yarıyıl', exact: true }).click();
  await page.getByRole('button', { name: 'Şimdi geç' }).click();
  await expect(page.getByText('Üniversite listesi yüklenemedi.')).toBeVisible();
  await page.unroute('**/_next/static/**');
  await page.getByRole('button', { name: 'Yeniden dene' }).click();
  await universiteSec(page, okunmamis.ad);
  await expect(page.getByRole('heading', { name: /Hangilerini bitirdiniz/ })).toBeFocused();
});

for (const width of [375, 768, 1440])
  test(`the questions and the rules fit ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 375 ? 667 : 900 });
    await page.goto('/kazu/yol');
    await kurHazir(page);
    await page.getByRole('button', { name: 'Evet, konum belli' }).click();
    await page.getByRole('button', { name: /^Tezli yüksek lisans/ }).click();
    await page.getByRole('button', { name: '1. yarıyıl', exact: true }).click();
    await page.getByRole('button', { name: 'Şimdi geç' }).click();
    await page.getByRole('searchbox').fill('istanbul');
    await expect(page.getByRole('list', { name: 'Bulunan üniversiteler' })).toBeVisible();
    await temiz(page, 'search');
    await cek(page, `ara-${width}`);
    await universiteSec(page, okunmus.ad);
    const enstitu = page.getByRole('heading', { name: /Hangi enstitüdesiniz/ });
    const bitenler = page.getByRole('heading', { name: /Hangilerini bitirdiniz/ });
    await expect(enstitu.or(bitenler)).toBeFocused();
    if (await enstitu.isVisible()) {
      await cek(page, `enstitu-${width}`);
      await page.getByRole('button', { name: 'Şimdi geç' }).click();
    }
    await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
    await page.getByRole('button', { name: 'Devam et' }).click();
    await cek(page, `ozet-${width}`);
    await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
    await expect(kart(page)).toContainText(okunmus.ad);
    await temiz(page, 'map');
    await cek(page, `harita-${width}`);
    await hepsi(page);
    await temiz(page, 'rules');
    await cek(page, `hepsi-${width}`);
  });

test('the tallest question still fits in two heights of a small phone with a university chosen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/hukuki/cerezler');
  await page.evaluate(
    ([id, ad]) => {
      const yol = {
        duzey: 'dr',
        yariyil: 14,
        durumSoruldu: true,
        tamam: { danisman: true },
        isler: {},
        alanlar: {
          'izinler.veri': 'insan',
          'izinler.kaynaklar': 'insan,kapali,uretim,acik',
          'oneri.karar': 'ret_yeni',
          'oneri.kararTarihi': '2026-11-01',
        },
        yeterlikTarihi: '2026-01-05',
        duzeltmeTarihi: '',
        yorumlar: {},
      };
      localStorage.setItem('kazu.yol.v1', JSON.stringify(yol));
      localStorage.setItem(
        'kazu.kurum.v1',
        JSON.stringify({ universite: id, ad, tur: 'devlet', enstitu: null }),
      );
    },
    [okunmus.id, okunmus.ad] as const,
  );
  await page.goto('/kazu/yol#oneri/ver');
  await expect(page.locator('summary', { hasText: 'Üniversitenizin kuralı' })).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('.kazu')?.scrollHeight)).toBeLessThanOrEqual(
    2 * 667,
  );
});
