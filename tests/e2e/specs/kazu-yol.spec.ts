import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { parcalar } from './_docx.ts';
import { geriGelecek } from './_kazu-depo.ts';
import {
  asamaAc,
  asamalariAc,
  bitenlereDek,
  bitenleriSec,
  haritaya,
  haritayiCikar,
  izinGeldi,
  kurulum,
  listeyeGec,
  ozetteDegistir,
  simdikiAsama,
  soruAc,
  tamamla,
} from './_kazu-yol.ts';

/** /kazu/yol: a beginner must always see the stage they are in, the next job and the regulation's limit. */

const asamalar = (page: Page) => page.getByRole('navigation', { name: 'Aşamalar' });
const simdi = (page: Page) => page.getByRole('region', { name: 'Şimdi' });
async function kur(page: Page, bitenler: string[], yariyil = '1') {
  await page.goto('/kazu/yol');
  await kurulum(page, { yariyil: Number(yariyil), bitenler });
}

test('a new master’s student is led from the first stage to the topic', async ({ page }) => {
  await page.goto('/kazu');
  await page.getByRole('link', { name: 'Tez yol haritamı aç' }).click();
  await bitenlereDek(page, { yariyil: 2 });
  // Without an answer about the finished stages there is no road map, and no false alarm.
  await page.getByRole('button', { name: 'Devam et' }).click();
  const hata = page.getByRole('alert').filter({ hasText: 'Bitirdiklerinizi işaretleyin' });
  await expect(hata).toBeInViewport();
  const gonder = page.getByRole('button', { name: 'Devam et' });
  await expect(gonder).toBeFocused();
  const [h, g] = [await hata.boundingBox(), await gonder.boundingBox()];
  expect(Math.abs((g?.y ?? 0) - (h?.y ?? 1e6) - (h?.height ?? 0))).toBeLessThan(40);
  await expect(page.getByText(/boş bırakın/)).toHaveCount(0);
  await bitenleriSec(page);
  await haritayiCikar(page);
  await expect(simdi(page)).toContainText('Danışman ve çalışma alanı');
  // Second semester and the student says there is no advisor yet: the limit of article 8/1 is behind.
  await expect(simdi(page)).toContainText('1. yarıyılın sonuydu (m. 8/1)');
  await asamalariAc(page);
  await expect(asamalar(page)).toContainText('1. yarıyılın sonuydu (m. 8/1)');
  await tamamla(page);
  await haritaya(page);
  await expect(simdi(page)).toContainText('Tez konusu ve araştırma sorusu');
  // The topic is known, so the first question is the research question.
  await expect(simdi(page)).toContainText('Tek cümleyle neyi soruyorsunuz?');

  // One tap leads to the question, and what is written there does the job.
  const git = page.getByRole('button', { name: 'Bu işe git' });
  await git.click();
  await expect(page.getByRole('heading', { level: 2, name: /Tek cümleyle neyi/ })).toBeFocused();
  await page.getByLabel('Araştırma sorunuz').fill('Yeterli mi?');
  await page.getByRole('button', { name: 'Kaydet, sıradaki soru' }).click();
  await expect(page.getByLabel('Hangi sorun dikkatinizi çekti?')).toBeInViewport();
  // Also from another stage.
  await soruAc(page, /Dersler ve seminer/);
  await haritaya(page);
  await expect(simdi(page)).toContainText('Konunuz hangi sorundan çıkıyor?');
  await git.click();
  await page.getByLabel('Hangi sorun dikkatinizi çekti?').fill('İki karar çelişiyor.');
  await page.reload();
  await expect(page.getByLabel('Hangi sorun dikkatinizi çekti?')).toHaveValue('İki karar çelişiyor.');
  await page.getByRole('button', { name: 'Kaydet, sıradaki soru' }).click();
  await listeyeGec(page);
  await expect(page.getByRole('checkbox', { name: /Alanınızda birbiriyle çelişen/ })).toBeChecked();
});

test('a journey saved before the setup asked about finished stages opens without a false alarm', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('kazu.yol.v1')) return;
    localStorage.setItem(
      'kazu.yol.v1',
      JSON.stringify({
        duzey: 'dr',
        yariyil: 3,
        tamam: {},
        isler: { 'konu.1': true },
        alanlar: { 'konu.soru': 'Eski soru?' },
        yeterlikTarihi: '',
        duzeltmeTarihi: '',
        yorumlar: {},
      }),
    );
  });
  await page.goto('/kazu/yol');
  await asamalariAc(page);
  await expect(asamalar(page)).toContainText('Bunu tamamladınız mı?');
  await expect(asamalar(page)).not.toContainText('sonuydu');
  await page.getByRole('button', { name: 'Bitirdiklerimi işaretle' }).click();
  // Only what was never asked is asked; the answers of that time stand in the summary.
  await bitenleriSec(page, ['Danışmanım atandı']);
  await expect(page.getByText('3. yarıyıl', { exact: true })).toBeVisible();
  await haritayiCikar(page);
  await asamalariAc(page);
  await expect(asamalar(page)).not.toContainText('Bunu tamamladınız mı?');
  await asamaAc(page, /Tez konusu ve araştırma sorusu/);
  await expect(page.getByLabel('Araştırma sorunuz')).toHaveValue('Eski soru?');
  await expect(page.getByRole('checkbox', { name: /Alanınızda birbiriyle çelişen/ })).toBeChecked();
});

const YAZIMDAN_ONCE = [
  'Danışmanım atandı',
  'Tez konum enstitüde kesinleşti',
  'Tez önerim ya da konu formum onaylandı',
  'Derslerimi ve seminerimi',
];

test('a student who collects data from people is stopped at the permissions before the writing', async ({
  page,
}) => {
  await kur(page, YAZIMDAN_ONCE, '4');
  await expect(simdi(page)).toContainText('İzinler');
  await page.getByRole('button', { name: 'Bu işe git' }).click();
  const insan = page.getByRole('checkbox', { name: /İnsandan/ });
  await expect(insan).toBeInViewport();
  // The stage cannot be left behind before the question about the data is answered, one by one or in the list.
  await page.getByRole('button', { name: 'Kaydet, sıradaki soru' }).click();
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toBeVisible();
  await expect(insan).toBeVisible();
  await listeyeGec(page);
  await expect(page.getByRole('button', { name: 'Bu aşamayı tamamladım' })).toHaveCount(0);
  await insan.check();
  await expect(page.getByRole('checkbox', { name: /onam metnini hazırlayın/ })).toBeVisible();
  // The instrument comes before the application, and the rules of the ministry are named with their source.
  await haritaya(page);
  await expect(simdi(page)).toContainText('Kimden, neyle veri alacaksınız?');
  await page.getByRole('button', { name: 'Bu işe git' }).click();
  await expect(page.getByRole('checkbox', { name: /son hâli hazır mı/ })).toBeVisible();
  await listeyeGec(page);
  await expect(page.locator('.yol-meb')).toContainText('veli onam formu');
  await expect(page.locator('.yol-meb').getByRole('link')).toHaveAttribute(
    'href',
    'https://mevzuat.meb.gov.tr/dosyalar/2275.pdf',
  );
  const uyari = page.getByRole('note').filter({ hasText: 'veri toplamaya başlamayın' });
  await expect(uyari).toBeVisible();
  // The first of several permissions has a date and a number too; they do not end the warning.
  await page.getByLabel('Onay tarihi').fill('2026-12-01');
  await page.getByLabel('Onay sayısı').fill('E-1');
  await expect(uyari).toBeVisible();
  // The stage cannot be finished without the permission: the student waits, and gets work that needs no data.
  await page.getByRole('button', { name: 'İzni bekliyorum' }).click();
  await page.getByRole('group').getByRole('button', { name: 'İzni bekliyorum' }).click();
  await expect(page.getByText('İzni beklediğiniz kaydedildi.')).toBeVisible();
  await expect(simdi(page)).toContainText('İzni beklerken okuyun ve kuramsal bölümü yazın.');
  await expect(simdi(page)).not.toContainText('Veri toplama');
  await expect(uyari).toBeVisible();
  await asamalariAc(page);
  await expect(asamalar(page)).toContainText('Yazılı izin bekleniyor');
  for (const ad of ['Veri toplama ve çözümleme', 'Araştırma ve yazım']) {
    await asamaAc(page, ad);
    await expect(uyari).toBeVisible();
  }
  await page.getByRole('button', { name: 'İzinler aşamasını aç' }).click();
  await page.getByLabel('Onay tarihi').fill('');
  await izinGeldi(page).check();
  await expect(uyari).toHaveCount(0);
  await tamamla(page);
  await expect(page.getByRole('heading', { level: 2, name: 'Veri toplama ve çözümleme' })).toBeVisible();
  // Without the date the student went on; the list reminds of it.
  await asamalariAc(page);
  await expect(asamalar(page)).toContainText('Onay tarihi ve sayısı eksik');
  await asamaAc(page, 'İzinler');
  await page.getByLabel('Onay tarihi').fill('2026-12-01');
  await asamalariAc(page);
  await expect(asamalar(page)).not.toContainText('Onay tarihi ve sayısı eksik');
});

test('a student who uses only published sources passes the permissions with one mark', async ({ page }) => {
  await kur(page, YAZIMDAN_ONCE, '4');
  await simdikiAsama(page);
  await page.getByRole('checkbox', { name: /Yalnız yayımlanmış/ }).check();
  await expect(page.getByText('izin beklemezsiniz')).toHaveCount(0);
  await expect(page.getByRole('note')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tamamlanmadı olarak işaretle' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sonraki aşamaya geç' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Kaynak toplama ve çözümleme' })).toBeFocused();
  await haritaya(page);
  await expect(simdi(page)).toContainText('Kaynak toplama ve çözümleme');
});

test('finishing a stage with open jobs is asked about once, and allowed', async ({ page }) => {
  await kur(page, []);
  await simdikiAsama(page);
  const bitir = page.getByRole('button', { name: 'Bu aşamayı tamamladım' });
  const soru = page.getByRole('group', { name: 'Bu aşamada işaretlemediğiniz işler: 3 / 4' });
  const kutular = page.locator('.kazu-yol__asama input[type=checkbox]');
  await expect(kutular).toHaveCount(4);
  await kutular.nth(1).check();
  await bitir.click();
  await expect(soru).toBeFocused();
  await expect(soru.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('heading', { level: 2, name: 'Danışman ve çalışma alanı' })).toBeVisible();
  await soru.getByRole('button', { name: 'İşlere dön' }).click();
  await expect(soru).toHaveCount(0);
  await expect(kutular.first()).toBeFocused();
  await bitir.click();
  await soru.getByRole('button', { name: 'Yine de tamamladım' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Tez konusu ve araştırma sorusu' })).toBeFocused();
  // With every job ticked there is nothing to ask.
  const sayi = await kutular.count();
  for (let i = 0; i < sayi; i++) await kutular.nth(i).check();
  await bitir.click();
  await haritaya(page);
  await expect(simdi(page)).not.toContainText('Tez konusu ve araştırma sorusu');
});

test('waiting corrections are counted beside the next job, one tap from the list', async ({ page }) => {
  await kur(page, []);
  await expect(simdi(page)).not.toContainText('Düzeltme listenizde');
  await page.evaluate(() => {
    const satir = (id: string, durum: string) => ({
      id,
      kaynak: 'danisman',
      istek: 'Yöntemi açın.',
      yer: '',
      durum,
      yanit: '',
      eklendi: '2026-12-01',
    });
    localStorage.setItem(
      'kazu.duzeltme.v1',
      JSON.stringify({
        surum: 1,
        satirlar: [satir('a', 'bekliyor'), satir('b', 'bekliyor'), satir('c', 'yaptim')],
      }),
    );
  });
  await page.reload();
  await expect(simdi(page)).toContainText('Düzeltme listenizde bekleyen istek: 2');
  await simdi(page).getByRole('button', { name: 'Düzeltme listesini aç' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Düzeltme listesi' })).toBeFocused();
  await expect(page.getByText('Yöntemi açın.').first()).toBeVisible();
});

test('a survey with company data shows both notes, and a laboratory brings no lasting warning', async ({
  page,
}) => {
  await kur(page, YAZIMDAN_ONCE, '4');
  await simdikiAsama(page);
  const kaynak = (ad: RegExp) => page.getByRole('checkbox', { name: ad });
  await kaynak(/İnsandan/).check();
  await kaynak(/Kapalı bir kaynaktan/).check();
  await expect(page.getByText('Başvurulacak kurul üniversiteye ve alana göre değişir')).toBeVisible();
  await expect(page.getByText('Veriyi elinde tutan kurumdan yazılı izin alın.')).toBeVisible();
  await page.reload();
  await expect(kaynak(/İnsandan/)).toBeChecked();
  await expect(kaynak(/Kapalı bir kaynaktan/)).toBeChecked();
  await kaynak(/İnsandan/).uncheck();
  await kaynak(/Kapalı bir kaynaktan/).uncheck();
  await kaynak(/Kendi ürettiğim veriden/).check();
  await expect(page.getByRole('note')).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: /onam metnini/ })).toHaveCount(0);
  await haritaya(page);
  await expect(simdi(page)).toContainText('Bu veri için izin gerekiyor mu?');
  await page.getByRole('button', { name: 'Bu işe git' }).click();
  await page.getByRole('checkbox', { name: /Danışmanıma ve enstitüme sordum/ }).check();
  await page.getByRole('button', { name: 'Kaydet, aşamayı bitir' }).click();
  await expect(simdi(page)).toContainText('Veri toplama ve çözümleme');
});

test('an answer about the data saved before there were five sources opens as it was', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('kazu.yol.v1')) return;
    const tamam = { danisman: true, konu: true, oneri: true, dersler: true };
    const alanlar = { 'izinler.veri': 'kapali', 'izinler.kim': 'Şirket kayıtları' };
    localStorage.setItem(
      'kazu.yol.v1',
      JSON.stringify({ duzey: 'yl', yariyil: 4, durumSoruldu: true, tamam, isler: {}, alanlar }),
    );
  });
  await page.goto('/kazu/yol');
  await simdikiAsama(page);
  await expect(page.getByRole('checkbox', { name: /Kapalı bir kaynaktan/ })).toBeChecked();
  await expect(page.getByLabel(/hangi araçla veri alacaksınız/)).toHaveValue('Şirket kayıtları');
  await asamalariAc(page);
  await expect(asamalar(page)).toContainText('Yazılı izin bekleniyor');
});

test('the monitoring report is a job of the semester, and the hand-in asks for three', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurulum(page, {
    program: 'dr',
    yariyil: 6,
    bitenler: [
      'Danışmanım atandı',
      'Tez konum enstitüde kesinleşti',
      'Derslerimi ve seminerimi',
      'Yeterlik sınavını geçtim',
      'Tez önerim kabul edildi',
    ],
  });
  // Said without a tap while the report is not ticked.
  await expect(simdi(page)).toContainText('Tez izleme raporunuz henüz işaretlenmedi');
  await page.getByRole('button', { name: 'Tez izleme raporlarını aç' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Tez izleme raporları/ })).toBeFocused();
  await soruAc(page, /Teslim ve benzerlik raporu/);
  const uyari = page.getByRole('note').filter({ hasText: 'en az üç tez izleme raporu' });
  await uyari.getByRole('button', { name: 'Tez izleme raporlarını aç' }).click();
  await listeyeGec(page);
  await tamamla(page);
  await soruAc(page, /Teslim ve benzerlik raporu/);
  await expect(uyari).toHaveCount(0);
  await haritaya(page);
  await expect(simdi(page)).not.toContainText('henüz işaretlenmedi');
  await expect(page.getByRole('checkbox', { name: /Tez izleme raporunuzu hazırlayın/ })).toHaveCount(0);
});

test('a doctoral student gets the proposal date and a Word file of the proposal', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurulum(page, { program: 'dr' });
  await asamaAc(page, /Yeterlik sınavı/);
  await page.getByLabel('Kitaba bakmadan yazdığınız cevap').fill('Güvenirlik ölçmenin tutarlılığıdır.');
  await asamaAc(page, /Tez önerisi savunması/);
  await page.getByLabel('Yeterlik sınavını geçtiğiniz tarih').fill('2026-12-23');
  await expect(page.getByText('en geç 23 Haziran 2027')).toBeVisible();
  await page.getByLabel('Araştırmanın amacı').fill('Bir amaç.');
  const indirme = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Word olarak indir' }).click();
  const dosya = await indirme;
  expect(dosya.suggestedFilename()).toMatch(/\.docx$/);
  // What the advisor looks for first; an empty one is said to be empty.
  const oku = async (d: typeof dosya) =>
    parcalar(readFileSync(await d.path())).get('word/document.xml') ?? '';
  const bos = await oku(dosya);
  expect(bos.indexOf('Araştırma sorusu yazılmadı.')).toBeGreaterThan(-1);
  expect(bos.indexOf('Araştırma sorusu yazılmadı.')).toBeLessThan(bos.indexOf('Araştırmanın amacı'));
  await asamaAc(page, /Tez konusu ve araştırma sorusu/);
  await page.getByLabel('Araştırma sorunuz', { exact: true }).fill('Denetim başarıyı etkiler mi?');
  await asamaAc(page, /Tez önerisi savunması/);
  const ikinci = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Word olarak indir' }).click();
  const dolu = await oku(await ikinci);
  expect(dolu).not.toContain('Araştırma sorusu yazılmadı.');
  expect(dolu.indexOf('Denetim başarıyı etkiler mi?')).toBeGreaterThan(-1);
  expect(dolu.indexOf('Denetim başarıyı etkiler mi?')).toBeLessThan(dolu.indexOf('Araştırmanın amacı'));
});

test('a master’s student writes the proposal on the institute’s terms, without a date of ours', async ({
  page,
}) => {
  await kur(page, YAZIMDAN_ONCE.slice(0, 2), '2');
  await expect(simdi(page)).toContainText('Tez önerisi');
  await simdikiAsama(page);
  const asama = page.getByRole('region', { name: 'Tez önerisi' });
  await expect(asama).toContainText('Dayanak: enstitünüzün kuralı');
  await expect(asama).not.toContainText('m. 21');
  await expect(asama.getByText('Yeterlik sınavını geçtiğiniz tarih')).toHaveCount(0);
  await expect(asama).not.toContainText('en geç');
  const son = page.getByLabel('Enstitünüzün öneri için verdiği son tarih');
  await son.fill('2027-03-01');
  await expect(asama).toContainText('en geç 1 Mart 2027 tarihine kadar verin (enstitünüzün kuralı)');
});

test('semesters that do not count are taken off before a limit is called passed', async ({ page }) => {
  await kur(page, [...YAZIMDAN_ONCE, 'Tezin bütün bölümlerini yazdım'], '7');
  await expect(simdi(page)).toContainText('6. yarıyılın sonuydu (m. 7/1)');
  await asamalariAc(page);
  await expect(asamalar(page)).toContainText('6. yarıyılın sonuydu (m. 7/1)');
  await page.getByRole('button', { name: 'Program, yarıyıl ve bitenleri değiştir' }).click();
  await ozetteDegistir(page, 'Süreden sayılmayan');
  await page.getByRole('button', { name: '2 yarıyıl', exact: true }).click();
  await haritayiCikar(page);
  await asamalariAc(page);
  await expect(asamalar(page)).not.toContainText('sonuydu');
  await expect(asamalar(page)).toContainText('En geç 8. yarıyılın sonu, 1 yarıyıl var');
  // The regulation leaves these semesters out of the longest duration only, so an earlier limit says so.
  await expect(asamalar(page)).not.toContainText('yalnız azami süre için');
  await page.getByRole('button', { name: 'Program, yarıyıl ve bitenleri değiştir' }).click();
  await ozetteDegistir(page, 'Yarıyıl');
  await page.getByRole('button', { name: '6. yarıyıl', exact: true }).click();
  await ozetteDegistir(page, 'Bitirdikleriniz');
  await page.getByRole('checkbox', { name: 'Derslerimi ve seminerimi' }).uncheck();
  await page.getByRole('button', { name: 'Devam et' }).click();
  await haritayiCikar(page);
  await asamalariAc(page);
  await expect(asamalar(page)).toContainText('yalnız azami süre için');
});

test('the institute’s rules are asked once and stand again before the thesis is handed in', async ({
  page,
}) => {
  await kur(page, YAZIMDAN_ONCE.slice(0, 1), '2');
  await page.getByText('Enstitünüzün kuralları').click();
  await page.getByLabel('Benzerlik oranı en çok ne olabilir?').fill('Belgedeki sayı');
  await page.getByLabel('Kuralın yayımlandığı sayfa').fill('javascript:alert(1)');
  await expect(page.getByText('Adres https:// ya da http:// ile başlamalı.')).toBeVisible();
  await expect(page.getByRole('link', { name: /Kural sayfasını aç/ })).toHaveCount(0);
  await page.getByLabel('Kuralın yayımlandığı sayfa').fill('https://ornek.edu.tr/kural');
  await expect(page.getByRole('link', { name: /Kural sayfasını aç/ })).toHaveAttribute(
    'href',
    'https://ornek.edu.tr/kural',
  );
  await page.reload();
  await asamaAc(page, /Teslim ve benzerlik raporu/);
  const asama = page.getByRole('region', { name: 'Teslim ve benzerlik raporu' });
  await expect(asama).toContainText('Belgedeki sayı');
  await asama.getByRole('button', { name: 'Enstitü kurallarını aç' }).click();
  // The first rule that is still missing takes the focus.
  await expect(page.getByLabel('Bu orana neler katılmaz?')).toBeFocused();
});

test('the field changes the first questions, and the search opens at the source', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurulum(page, { alan: 'Sağlık bilimleri', bitenler: ['Danışmanım atandı'] });
  await simdikiAsama(page);
  const konu = page.getByRole('region', { name: 'Tez konusu ve araştırma sorusu' });
  await expect(konu).toContainText('En çok hangi sonuca bakacaksınız');
  await page.getByLabel('Arama sözcükleri').fill('uyku & bellek');
  const q = 'uyku%20%26%20bellek';
  // Addresses only: the test never leaves the site.
  for (const [ad, adres] of [
    [/DergiPark/, `https://dergipark.org.tr/tr/search?q=${q}`],
    [/TR Dizin/, new RegExp(`^https://search\\.trdizin\\.gov\\.tr/tr/yayin/ara\\?q=${q}&`)],
    [/YÖK Ulusal Tez Merkezi/, 'https://tez.yok.gov.tr/UlusalTezMerkezi/'],
  ] as const) {
    const bag = konu.getByRole('link', { name: ad });
    await expect(bag).toHaveAttribute('href', adres);
    await expect(bag).toHaveAttribute('rel', 'noopener noreferrer');
  }
});

test('a rejected doctoral proposal gets the date of the second defence', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurulum(page, { program: 'dr' });
  await asamaAc(page, /Tez önerisi savunması/);
  await page.getByLabel('Komitenin kararı').selectOption('ret_ayni');
  await page.getByLabel('Kararın tarihi').fill('2026-12-23');
  await expect(page.getByText('en geç 23 Mart 2027')).toBeVisible();
  await page.getByLabel('Komitenin kararı').selectOption('');
  await expect(page.getByLabel('Kararın tarihi')).toHaveCount(0);
});

test('nobody is taken for a law student: without a field the desk asks for one', async ({ page }) => {
  await page.goto('/kazu');
  await page.getByLabel('Çalışmanın geçici başlığı').fill('Deneme');
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  const panel = page.getByRole('complementary', { name: 'Kazu' });
  await expect(panel.getByLabel('Araştırma sorunuz ne?')).not.toHaveAttribute('placeholder', /kanun/);
  await panel.getByRole('button', { name: /Sınama ve karşı görüş/ }).click();
  await expect(panel.getByText('Yukarıdan alanınızı seçin.')).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Vaka ekle' })).toHaveCount(0);
  await panel.getByLabel(/En güçlü itiraz/).fill('Bir itiraz.');
  await panel.getByLabel('Alanınız').selectOption('hukuk');
  await expect(panel.getByRole('button', { name: 'Vaka ekle' })).toBeVisible();
  await expect(panel.getByLabel(/En güçlü itiraz/)).toHaveValue('Bir itiraz.');
});

test('hard cases written before the field question stay on a desk without a field', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('kazu.taslak.v1')) return;
    const vakalar = [{ tur: 'sinir', mevcut: 'Eski vakam', oneri: '', fark: '', kabul: '' }];
    localStorage.setItem(
      'kazu.taslak.v1',
      JSON.stringify({ tur: 'tez', baslik: 'Eski taslak', calisma: { vakalar } }),
    );
  });
  await page.goto('/kazu');
  await page.getByRole('button', { name: /Kaldığınız yerden devam edin/ }).click();
  const panel = page.getByRole('complementary', { name: 'Kazu' });
  await panel.getByRole('button', { name: /Zor vaka ve karşı görüş/ }).click();
  await expect(panel.locator('textarea').first()).toHaveValue('Eski vakam');
  await expect(panel.getByRole('button', { name: 'Vaka ekle' })).toBeVisible();
  await expect(panel.getByRole('heading', { name: "Kazu'nun yorumu" })).toBeVisible();
});

test('outside law the desk asks for a rival explanation instead of a case', async ({ page }) => {
  await page.goto('/kazu');
  await page.getByLabel('Çalışmanın geçici başlığı').fill('Deneme');
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  const panel = page.getByRole('complementary', { name: 'Kazu' });
  await expect(panel.getByRole('button', { name: /Zor vaka ve karşı görüş/ })).toHaveCount(0);
  await panel.getByLabel('Alanınız').selectOption('fen');
  await panel.getByRole('button', { name: /Rakip açıklama ve karşı görüş/ }).click();
  await panel.getByLabel('Aynı bulguyu sizinkinden başka ne açıklayabilir?').fill('Ölçüm sapması.');
  await expect(panel.getByRole('button', { name: 'Vaka ekle' })).toHaveCount(0);
  await expect(page.getByText('Bu cihazda kaydedildi')).toBeVisible();
  await page.reload();
  expect(await geriGelecek(page)).toContain('Ölçüm sapması.');
});

for (const w of WIDTHS)
  test(`the setup error, permissions, open jobs, sources and corrections at ${w} px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: w, height: 900 });
    const bak = async (ad: string) => {
      await axeGate(page, info, `yol, ${ad}, ${w}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      await page.screenshot({ path: info.outputPath(`${ad}-${w}.png`) });
    };
    await page.addInitScript(() =>
      localStorage.setItem(
        'kazu.duzeltme.v1',
        JSON.stringify({
          surum: 1,
          satirlar: [{ id: 'a', kaynak: 'danisman', istek: 'Yöntemi açın.', durum: 'bekliyor' }],
        }),
      ),
    );
    await page.goto('/kazu/yol');
    await bitenlereDek(page, { yariyil: 4 });
    await page.getByRole('button', { name: 'Devam et' }).click();
    await bak('kurulum');
    await bitenleriSec(page, YAZIMDAN_ONCE);
    await bak('ozet');
    await haritayiCikar(page);
    const enAz = async (ad: string) =>
      expect((await page.getByRole('button', { name: ad }).boundingBox())?.height).toBeGreaterThanOrEqual(44);
    for (const ad of ['Düzeltme listesini aç', 'Benden değişiklik istendi']) await enAz(ad);
    await simdi(page).screenshot({ path: info.outputPath(`simdi-${w}.png`) });
    await simdikiAsama(page);
    await page.getByRole('checkbox', { name: /İnsandan/ }).check();
    await page.getByRole('button', { name: 'İzni bekliyorum' }).click();
    await expect(page.getByRole('group', { name: /işaretlemediğiniz işler/ })).toBeFocused();
    for (const ad of ['İşlere dön', 'İzni bekliyorum']) await enAz(ad);
    // The question and both answers fit on one screen of a phone.
    await expect(page.getByRole('button', { name: 'İzni bekliyorum' })).toBeInViewport();
    await bak('izinler');
    await page.locator('.yol-meb').screenshot({ path: info.outputPath(`meb-${w}.png`) });
    await page.getByRole('checkbox', { name: /İnsandan/ }).uncheck();
    await page.getByRole('checkbox', { name: /Yalnız yayımlanmış/ }).check();
    await page.getByRole('button', { name: 'Sonraki aşamaya geç' }).click();
    await bak('kaynaklar');
    // Nothing is filled in yet: no words of the stage for people or raw data are left over.
    await expect(page.locator('.kazu-yol__asama')).not.toContainText(
      /onam|açık rıza|ham veri|katılımcı|izin|saklama|anket/i,
    );
    // Without a key the fixed questions stand in the place of the button.
    await page.evaluate(() =>
      localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'bilinmiyor', tarih: '2026-12-01' })),
    );
    await page.reload();
    await asamaAc(page, /Tez konusu ve araştırma sorusu/);
    await expect(page.getByRole('heading', { name: 'Kendinize sorun' })).toHaveCount(1);
    await page.getByRole('heading', { name: 'Kendinize sorun' }).scrollIntoViewIfNeeded();
    await bak('anahtarsiz');
  });
