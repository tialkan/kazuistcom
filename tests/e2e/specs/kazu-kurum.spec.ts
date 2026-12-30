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
  alinti: string;
  sayi: number | null;
  birimler: string[] | null;
  uygulanir: { kime: string } | null;
  kosullar?: string[];
  sonuc?: string;
  dayanaklar?: { madde: string; alinti: string }[];
}
interface Hucre {
  durum: string;
  degerler?: Deger[];
  neden?: string;
  dayanaklar?: { madde: string; alinti: string }[];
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

/** The piece of the rules an answer of the server holds: the sentences, or the words of the sources. */
const duz = (s: string) => s.split(/['"\\]/).sort((a, b) => b.length - a.length)[0] ?? s;
const ornek = okunmusDeger();
function okunmusDeger() {
  const d = kurallar(okunmus.kural ?? '').alanlar.azamiSure?.yl.degerler?.[0];
  if (!d) throw new Error('not in the data');
  return d;
}
/** Every file with the sentences and with the quotations that the page asked for, and their sizes. */
function parcalar(page: Page) {
  const l = { cumle: [] as string[], soz: [] as string[], ikisi: [] as string[] };
  page.on('response', async (r) => {
    if (!/\/_next\/static\/.*\.js/.test(r.url())) return;
    const m = await r.text().catch(() => '');
    const [c, s] = [m.includes(duz(ornek.ozet)), m.includes(duz(ornek.alinti))];
    if (c && s) l.ikisi.push(r.url());
    else if (c) l.cumle.push(r.url());
    else if (s) l.soz.push(r.url());
  });
  return l;
}
/** Conditions behind a tap: all of them where none is put first. */
const KALAN = /^(Koşulları gör|Öbür koşullar) \(\d+\)$/;
const SOZ = /^Metnin kendi sözü/;

const kart = (page: Page) => page.getByRole('region', { name: 'Üniversitemin kuralları' });
const hepsi = (page: Page) => page.getByRole('button', { name: 'Bütün kuralları göster' }).click();
/** The same page, named after what is there for a university whose rules were not read. */
const sorulacaklar = (page: Page) =>
  page.getByRole('button', { name: 'Enstitünüze soracaklarınız', exact: true }).click();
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
  await expect(kart(page)).toContainText('Size uygulanacak kuralı enstitünüzden doğrulayın');
  const yayin = kurallar(okunmus.kural ?? '').alanlar.yayinSarti?.yl.degerler?.[0];
  if (yayin) await expect(kart(page)).toContainText(yayin.ozet);
  await temiz(page, 'all rules');
  await cek(page, 'okunmus-hepsi');
  // Closed at the opening: a list to find one in.
  await expect(kart(page).locator('details.yol-kart[open]')).toHaveCount(0);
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
  const okunur = test.info().project.name === 'chromium';
  // WebKit knows no such permission: there only the notice is checked.
  if (okunur) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { universite: okunmamis.ad });
  await expect(kart(page)).toContainText('Kurallarını henüz okumadık.');
  await expect(kart(page)).toContainText('Ulusal yönetmelik (m. 7/1)');
  await sorulacaklar(page);
  await page.getByRole('button', { name: 'Soruları kopyala' }).click();
  await expect(page.getByText('Sorular kopyalandı.')).toBeVisible();
  if (okunur)
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
      /^Merhaba[^]*1\. .*\?[^]*yayın/,
    );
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
    await (universite === okunmamis.ad ? sorulacaklar(page) : hepsi(page));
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

/** Every read rule with the university, the programme and the rule it belongs to. */
const hucreler = universiteler.flatMap((u) =>
  u.kural
    ? Object.entries(kurallar(u.kural).alanlar).flatMap(([alan, l]) =>
        (['yl', 'dr', 'drl'] as const).map((duzey) => ({ u, alan, duzey, h: l[duzey] })),
      )
    : [],
);
type Yer = (typeof hucreler)[number];
const genel = ({ h }: Yer) => (h.degerler ?? []).filter((d) => !d.birimler);
const boyu = (y: Yer) =>
  Math.max(0, ...genel(y).map((d) => (d.kosullar ?? []).join('').length + d.ozet.length));
const DURUMLAR: Record<string, Yer | undefined> = {
  'the longest conditions': [...hucreler].sort((a, b) => boyu(b) - boyu(a))[0],
  'a dismissal with conditions': hucreler.find((y) => genel(y).some((d) => d.sonuc && d.kosullar?.length)),
  ...Object.fromEntries(
    ['hacettepe', 'deu'].map((id) => [
      `students parted at ${id}`,
      hucreler.find((y) => y.u.kural === id && genel(y).length > 1 && genel(y).every((d) => d.uygulanir)),
    ]),
  ),
  'an unclear text with its quotations': hucreler.find(
    (y) => y.h.durum === 'belirsiz' && y.h.dayanaklar?.length,
  ),
  'institutes with a rule of their own': hucreler.find(
    (y) => genel(y).length > 0 && genel(y).length < (y.h.degerler?.length ?? 0),
  ),
};
const { yol } = JSON.parse(
  readFileSync(new URL('../../../packages/i18n/tr/kazu.json', import.meta.url), 'utf8'),
) as { yol: { kurum: { alan: Record<string, { ad: string }>; sonuc: Record<string, string> } } };

for (const width of [375, 768, 1440])
  for (const [ad, y] of Object.entries(DURUMLAR))
    test(`${ad} on the page of the rules at ${width} px`, async ({ page }) => {
      test.skip(!y, 'the data hold no such rule');
      if (!y) return;
      await page.setViewportSize({ width, height: width === 375 ? 667 : 900 });
      await page.goto('/hukuki/cerezler');
      await page.evaluate(
        ([duzey, id, isim, tur]) => {
          const bos = { tamam: {}, isler: {}, alanlar: {}, yorumlar: {} };
          const gun = { yeterlikTarihi: '', duzeltmeTarihi: '' };
          localStorage.setItem(
            'kazu.yol.v1',
            JSON.stringify({ duzey, yariyil: 2, durumSoruldu: true, ...bos, ...gun }),
          );
          localStorage.setItem('kazu.kurum.v1', JSON.stringify({ universite: id, ad: isim, tur }));
        },
        [y.duzey, y.u.id, y.u.ad, y.u.tur] as const,
      );
      await page.goto('/kazu/yol#kurallar');
      const isim = yol.kurum.alan[y.alan]?.ad ?? '';
      const k = page
        .locator('.kurum-sayfasi details.yol-kart')
        .filter({ has: page.locator('summary', { hasText: isim }) })
        .first();
      await expect(k).toBeVisible();
      if ((await k.getAttribute('open')) === null) await k.locator('summary').first().click();
      for (const d of genel(y)) {
        await expect(k.getByText(d.ozet, { exact: true }).first()).toBeVisible();
        for (const s of await k.locator('summary', { hasText: KALAN }).all())
          if (!(await s.evaluate((e) => (e.parentElement as HTMLDetailsElement).open))) await s.click();
        for (const x of d.kosullar ?? []) await expect(k.getByText(x, { exact: true }).first()).toBeVisible();
        if (d.uygulanir) await expect(k.getByText(d.uygulanir.kime).first()).toBeVisible();
        if (d.sonuc) await expect(k.getByText(yol.kurum.sonuc[d.sonuc] ?? '-').first()).toBeVisible();
      }
      if (genel(y).some((d) => d.sonuc))
        await expect(k.locator('summary').first()).toContainText('ilişik kesme');
      if (y.h.neden) await expect(k).toContainText(y.h.neden);
      for (const s of await k.locator('summary', { hasText: SOZ }).all()) await s.click();
      for (const x of [
        ...genel(y),
        ...genel(y).flatMap((d) => d.dayanaklar ?? []),
        ...(y.h.dayanaklar ?? []),
      ])
        await expect(k.getByText(x.alinti, { exact: true }).first()).toBeVisible();
      for (const b of (y.h.degerler ?? []).flatMap((d) => d.birimler ?? [])) await expect(k).toContainText(b);
      await temiz(page, ad);
      if (process.env.KAZU_OLCUM) {
        const boy = Math.ceil((await k.boundingBox())?.height ?? 0) + 400;
        await page.setViewportSize({ width, height: Math.max(boy, 900) });
        await k.scrollIntoViewIfNeeded();
        await k.screenshot({ path: `test-results/kurum/${ad.replaceAll(' ', '-')}-${width}.png` });
      }
    });

test('the map shortens a long list of conditions, and says a dismissal on the closed card', async ({
  page,
}) => {
  // The publication is the rule with the longest lists, and the map shows it early.
  const y = hucreler.find(
    (x) => x.alan === 'yayinSarti' && x.duzey === 'dr' && genel(x).some((d) => (d.kosullar?.length ?? 0) > 4),
  );
  test.skip(!y, 'no publication rule with a long list');
  if (!y) return;
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { program: 'dr', universite: y.u.ad });
  const k = kural(page, 'yayın şartı');
  if (genel(y).some((d) => d.sonuc)) await expect(k.locator('summary').first()).toContainText('ilişik kesme');
  await k.locator('summary').first().click();
  const son =
    genel(y)
      .find((d) => (d.kosullar?.length ?? 0) > 4)
      ?.kosullar?.at(-1) ?? '-';
  await expect(k.getByText(son, { exact: true }).first()).toBeHidden();
  await page.setViewportSize({ width: 375, height: 667 });
  await cek(page, 'harita-kisa-kosullar-375');
  for (const s of await k.locator('summary', { hasText: KALAN }).all()) await s.click();
  await cek(page, 'harita-kosullar-375');
  await expect(k.getByText(son, { exact: true }).first()).toBeVisible();
});

test('a student who passes the question by never loads the rules', async ({ page }) => {
  const l = parcalar(page);
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page);
  await page.waitForLoadState('networkidle');
  expect(l).toEqual({ cumle: [], soz: [], ikisi: [] });
  await page.getByRole('button', { name: 'Üniversitemi seç' }).click();
  await universiteSec(page, okunmus.ad);
  await expect.poll(() => l.cumle.length).toBe(1);
});

test('the words of the sources come with the first one that is opened, once and for every university alike', async ({
  browser,
}) => {
  const ikinci = bul(
    universiteler,
    (u) => !!u.kural && u.id !== okunmus.id && kurallar(u.kural).alanlar.azamiSure?.yl.durum === 'var',
  );
  const adresler: string[][] = [];
  for (const u of [okunmus, ikinci]) {
    const baglam = await browser.newContext();
    const page = await baglam.newPage();
    const l = parcalar(page);
    const istekler: string[] = [];
    page.on('request', (r) => istekler.push(r.url()));
    await page.goto('/kazu/yol');
    await kurHazir(page);
    await kurulum(page, { universite: u.ad });
    const sure = kural(page, 'En uzun süre');
    await sure.locator('summary').first().click();
    await page.waitForLoadState('networkidle');
    expect(l).toMatchObject({ soz: [], ikisi: [] });
    const once = istekler.length;
    await sure.locator('summary', { hasText: SOZ }).first().click();
    const d = kurallar(u.kural ?? '').alanlar.azamiSure?.yl.degerler?.find((x) => !x.birimler);
    await expect(sure.getByText(d?.alinti ?? '-', { exact: true }).first()).toBeVisible();
    const ders = kural(page, 'Dersleri bitirme süresi');
    await ders.locator('summary').first().click();
    await ders.locator('summary', { hasText: SOZ }).first().click();
    await expect(ders.locator('blockquote').first()).toBeVisible();
    expect(l.soz).toHaveLength(1);
    adresler.push(istekler.slice(once).filter((x) => x.includes('/_next/static/')));
    await baglam.close();
  }
  expect(adresler[0]).toHaveLength(1);
  expect(adresler[1]).toEqual(adresler[0]);
});

test('quotations that do not load leave the rule, the address of its source and another try', async ({
  page,
}) => {
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { universite: okunmus.ad });
  const sure = kural(page, 'En uzun süre');
  await sure.locator('summary').first().click();
  await page.waitForLoadState('networkidle');
  await page.route('**/_next/static/**', (r) => r.abort());
  await sure.locator('summary', { hasText: SOZ }).first().click();
  const uyari = sure.getByRole('alert');
  await expect(uyari).toContainText('Metnin kendi sözü yüklenemedi.');
  await expect(uyari.getByRole('link').first()).toHaveAttribute('href', /^https?:/);
  await expect(sure.getByText(ornek.ozet, { exact: true })).toBeVisible();
  await expect(kart(page)).not.toContainText('Üniversitenizin kuralları yüklenemedi');
  await temiz(page, 'quotation not loaded');
  await page.unroute('**/_next/static/**');
  await uyari.getByRole('button', { name: 'Yeniden dene' }).click();
  await expect(sure.getByText(ornek.alinti, { exact: true })).toBeVisible();
});

test('what a dismissal means is said once, before the rules that speak of it', async ({ page }) => {
  const y = bul(hucreler, (x) => x.alan === 'azamiSure' && x.duzey === 'yl' && genel(x).some((d) => d.sonuc));
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { universite: y.u.ad });
  const ne = page.getByText(/^İlişik kesilmesi, öğrenciliğinizin sona ermesi/);
  await expect(ne).toHaveCount(1);
  await expect(ne).toBeVisible();
  const [once, kartlar] = [await ne.boundingBox(), await kart(page).locator('details').first().boundingBox()];
  expect(once?.y ?? 0).toBeLessThan(kartlar?.y ?? 0);
  await hepsi(page);
  await expect(ne).toHaveCount(1);
});

test('on a phone the map is two screens at most and the page of the rules three', async ({ page }) => {
  const odtu = bul(universiteler, (u) => u.kural === 'odtu');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kazu/yol');
  await kurHazir(page);
  await kurulum(page, { universite: odtu.ad, yariyil: 2, bitenler: ['Danışmanım atandı'] });
  const boy = () => page.evaluate(() => document.querySelector('.kazu')?.scrollHeight);
  await expect(kart(page).locator('details').first()).toBeVisible();
  expect(await boy()).toBeLessThanOrEqual(2 * 844);
  await hepsi(page);
  await expect(kart(page).locator('details').first()).toBeVisible();
  expect(await boy()).toBeLessThanOrEqual(3 * 844);
});

/** A journey and a university already here; the clock stands still, so no text can depend on today. */
async function kurulu(page: Page, id: string, y: object, kurum: object = {}, adres = '/kazu/yol') {
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00'));
  await page.goto('/hukuki/cerezler');
  const u = bul(universiteler, (x) => x.kural === id);
  await page.evaluate(
    ([yol, k]) => {
      localStorage.setItem('kazu.yol.v1', yol);
      localStorage.setItem('kazu.kurum.v1', k);
      localStorage.setItem(
        'kazu.yariyil.v1',
        JSON.stringify({ yariyil: 3, gun: '2026-12-30', soruldu: '2026-12-30' }),
      );
    },
    [
      JSON.stringify({
        ...{ duzey: 'yl', yariyil: 3, durumSoruldu: true, isler: {}, alanlar: {}, yorumlar: {} },
        ...{ yeterlikTarihi: '', duzeltmeTarihi: '', tamam: { danisman: true, konu: true } },
        ...y,
      }),
      JSON.stringify({ universite: u.id, ad: u.ad, tur: u.tur, ...kurum }),
    ] as const,
  );
  await page.goto(adres);
  await expect(kart(page)).toContainText(u.ad);
  return u;
}
const dersli = { tamam: { danisman: true, konu: true, oneri: true, dersler: true } };

test('Hacettepe: a rule that changes with a term is not said to go by the date of enrolment', async ({
  page,
}) => {
  await kurulu(page, 'hacettepe', dersli);
  const sure = kural(page, 'En uzun süre');
  await sure.locator('summary').first().click();
  await expect(sure).toContainText('Bu kural belli bir tarihte bütün öğrenciler için değişiyor');
  await expect(sure).toContainText('2026-2027 bahar yarıyılı başladıysa alttaki metne bakın.');
  await expect(sure).toContainText('2026-2027 bahar yarıyılı başlayana kadar tüm öğrenciler.');
  await expect(kart(page)).not.toContainText('önce mi kaydoldunuz?');
  await hepsi(page);
  for (const s of await kart(page).locator('.kural > p:first-child').allTextContents())
    if (s.includes('kaydolduğunuz tarihe')) expect(s).toContain('yeterlik sınavına');
  // The duties of every semester are four, however many regulations repeat them.
  await expect(kural(page, 'Her yarıyıl yapacaklarınız').locator('summary').first()).toContainText('4 konu');
});

test('Dokuz Eylül: the date of enrolment is asked once, holds for every rule and can be changed', async ({
  page,
}) => {
  const u = await kurulu(page, 'deu', dersli);
  const soru = kart(page).getByRole('group', { name: /^Programınıza .* önce mi kaydoldunuz\?$/ });
  await expect(soru).toHaveCount(1);
  const sure = kural(page, 'En uzun süre');
  await expect(sure.locator('summary').first()).toContainText('2 metin');
  // On the first screen of a phone.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const x of await soru.getByRole('button').all()) await expect(x).toBeInViewport({ ratio: 1 });
  await soru.getByRole('button', { name: 'Önce', exact: true }).click();
  await expect(soru).toBeFocused();
  await expect(page.locator('.kazu-yol')).not.toContainText('kaydolduğunuz tarihe göre');
  await temiz(page, 'answered');
  await sure.locator('summary').first().click();
  const baska = sure.locator('details').filter({ hasText: 'Size uygulanmayan metin (1)' });
  await expect(baska).not.toHaveAttribute('open', '');
  const once = '7.10.2026 tarihinden önce kayıt olan öğrenciler.';
  await expect(sure.getByText(once)).toBeVisible();
  await expect(baska).not.toContainText(once);
  await expect(baska).toContainText('7.10.2026 tarihinde ve sonrasında kayıt olan öğrenciler.');
  // The courses are finished: the right that comes with the thesis is in sight.
  await expect(
    sure.locator('.kural > .kural__metin > .kural__ozet').getByText(/tezsiz diploması/),
  ).toBeVisible();
  await hepsi(page);
  await page.reload();
  await expect(kart(page).getByText('Kaydolduğunuz tarih: 7 Ekim 2026 tarihinden önce.')).toBeVisible();
  await expect(kart(page).locator('summary', { hasText: /[2-9] metin/ })).toHaveCount(0);
  // In this browser only, with the university.
  const kayitlar = await page.evaluate(() => ({ ...localStorage }));
  expect(kayitlar['kazu.kurum.v1']).toContain('"2026-10-07":"once"');
  await yedegiAc(page);
  const inen = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Yedeği indir/ }).click();
  const yol = await (await inen).path();
  const yedek = readFileSync(yol, 'utf8');
  expect(yedek).not.toContain('2026-10-07');
  expect(yedek).not.toContain(u.ad);
  await page.getByRole('button', { name: 'Kayıt tarihimi değiştir' }).click();
  await soru.getByRole('button', { name: 'Emin değilim' }).click();
  await expect(kart(page)).toContainText('iki metni de gösteriyoruz');
  await expect(sure.locator('summary').first()).toContainText('2 metin');
  // Another journey is here now: the file brings the old one and says that the university is not in it.
  await page.evaluate(() =>
    localStorage.setItem(
      'kazu.yol.v1',
      (localStorage.getItem('kazu.yol.v1') ?? '').replace('"yariyil":3', '"yariyil":2'),
    ),
  );
  await page.reload();
  await yedegiAc(page);
  page.on('dialog', (d) => void d.accept());
  await page
    .locator('.kazu-yedekten input')
    .setInputFiles({ name: 'yedek.json', mimeType: 'application/json', buffer: Buffer.from(yedek) });
  await expect(page.getByText(`bu tarayıcıda ${u.ad} seçili duruyor`)).toBeVisible();
});

test('Selçuk: a second date of enrolment is asked about after the first', async ({ page }) => {
  await kurulu(page, 'selcuk', { ...dersli, duzey: 'dr' });
  const soru = kart(page).getByRole('group', { name: /^Programınıza .* önce mi kaydoldunuz\?$/ });
  await expect(soru).toHaveCount(1);
  await soru.getByRole('button', { name: 'Emin değilim' }).click();
  await expect(soru).toHaveCount(2);
  await expect(soru.getByRole('button', { name: 'Emin değilim' })).toHaveCount(1);
});

for (const taslakli of [false, true])
  test(`a backup ${taslakli ? 'with a draft ' : ''}says that the university is not in it`, async ({
    page,
  }) => {
    await page.goto('/kazu/yol');

    await page.locator('.kazu-yedekten input').setInputFiles({
      name: 'yedek.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          ...{ bicim: 'kazuist-yedek', surum: 1, tarih: '2026-12-01T10:00:00.000Z', baslik: '' },
          taslak: taslakli
            ? {
                tur: 'tez',
                govde: {
                  type: 'doc',
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bir cümle.' }] }],
                },
              }
            : null,
          yolculuk: {
            ...{ duzey: 'yl', yariyil: 3, durumSoruldu: true, isler: {}, alanlar: {}, yorumlar: {} },
            ...{ yeterlikTarihi: '', duzeltmeTarihi: '', tamam: { danisman: true, konu: true } },
          },
        }),
      ),
    });
    await expect(page.getByText(/Üniversitenizi yeniden seçin/)).toBeVisible();
    // Gone once the student goes to do it.
    await kart(page).getByRole('button', { name: 'Üniversitemi seç' }).click();
    await expect(page.getByText(/Üniversitenizi yeniden seçin/)).toHaveCount(0);
  });

test('the desk says it too when the backup brings a draft and a journey', async ({ page }, info) => {
  await page.goto('/kazu');
  await page.locator('.kazu-yedekten input').setInputFiles({
    name: 'yedek.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        ...{ bicim: 'kazuist-yedek', surum: 1, tarih: '2026-12-01T10:00:00.000Z', baslik: '' },
        taslak: {
          tur: 'tez',
          govde: {
            type: 'doc',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bir cümle.' }] }],
          },
        },
        yolculuk: {
          ...{ duzey: 'yl', yariyil: 3, durumSoruldu: true, isler: {}, alanlar: {}, yorumlar: {} },
          ...{ yeterlikTarihi: '', duzeltmeTarihi: '', tamam: { danisman: true, konu: true } },
        },
      }),
    ),
  });
  await expect(page.getByText('Bir cümle.')).toBeVisible();
  await expect(page.getByText(/Üniversitenizi yeniden seçin/)).toBeVisible();
  // The desk is a layer over the page: what is behind it counts as visible, and is not.
  const soz = page.getByText(/Üniversitenizi yeniden seçin/);
  expect(
    await soz.evaluate((e) => {
      const k = e.getBoundingClientRect();
      const ust = document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2);
      return !!ust && (e.contains(ust) || ust.contains(e));
    }),
  ).toBe(true);
  await temiz(page, 'desk after a backup');
  await page.screenshot({ path: info.outputPath('masa.png') });
});
