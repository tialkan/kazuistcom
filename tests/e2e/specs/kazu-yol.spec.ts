import { expect, test, type Page } from '@playwright/test';

/** /kazu/yol: a beginner must always see the stage they are in, the next job and the regulation's limit. */

const asamalar = (page: Page) => page.getByRole('navigation', { name: 'Aşamalar' });
const simdi = (page: Page) => page.getByRole('region', { name: 'Şimdi' });
async function kur(page: Page, bitenler: string[], yariyil = '1') {
  await page.goto('/kazu/yol');
  await page.getByLabel('Kaçıncı yarıyıldasınız?').selectOption(yariyil);
  for (const ad of bitenler) await page.getByRole('checkbox', { name: ad }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
}

test('a new master’s student is led from the first stage to the topic', async ({ page }) => {
  await page.goto('/kazu');
  await page.getByRole('link', { name: 'Tez yol haritamı aç' }).click();
  await page.getByLabel('Kaçıncı yarıyıldasınız?').selectOption('2');
  // Without an answer about the finished stages there is no road map, and no false alarm.
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Bitirdiklerinizi işaretleyin' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await expect(simdi(page)).toContainText('Danışman ve çalışma alanı');
  // Second semester and the student says there is no advisor yet: the limit of article 8/1 is behind.
  await expect(asamalar(page)).toContainText('1. yarıyılın sonuydu (m. 8/1)');
  await page.getByRole('button', { name: 'Bu aşamayı tamamladım' }).click();
  await expect(simdi(page)).toContainText('Tez konusu ve araştırma sorusu');
  await expect(simdi(page)).toContainText('Alanınızda birbiriyle çelişen');
  await page.getByRole('checkbox', { name: /Alanınızda birbiriyle çelişen/ }).check();
  await expect(simdi(page)).toContainText('Bunu soru işaretiyle biten tek bir cümleye çevirin');

  // One tap leads to the field of that job, also from another stage.
  await page.getByRole('button', { name: 'Bu işe git' }).click();
  await expect(page.getByLabel('Araştırma sorunuz')).toBeFocused();
  await page.getByRole('button', { name: /Dersler ve seminer/ }).click();
  await page.getByRole('button', { name: 'Bu işe git' }).click();
  await expect(page.getByLabel('Araştırma sorunuz')).toBeFocused();
  await expect(page.getByLabel('Araştırma sorunuz')).toBeInViewport();

  await page.getByLabel('Araştırma sorunuz').fill('Yeterli mi?');
  await page.reload();
  await expect(page.getByLabel('Araştırma sorunuz')).toHaveValue('Yeterli mi?');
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
  await expect(asamalar(page)).toContainText('Bunu tamamladınız mı?');
  await expect(asamalar(page)).not.toContainText('sonuydu');
  await page.getByRole('button', { name: 'Bitirdiklerimi işaretle' }).click();
  await expect(page.getByLabel('Kaçıncı yarıyıldasınız?')).toHaveValue('3');
  await page.getByRole('checkbox', { name: 'Danışmanım atandı' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await expect(asamalar(page)).not.toContainText('Bunu tamamladınız mı?');
  await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();
  await expect(page.getByLabel('Araştırma sorunuz')).toHaveValue('Eski soru?');
  await expect(page.getByRole('checkbox', { name: /Alanınızda birbiriyle çelişen/ })).toBeChecked();
});

const YAZIMDAN_ONCE = ['Danışmanım atandı', 'Tez konum enstitüde kesinleşti', 'Derslerimi ve seminerimi'];

test('a student who collects data from people is stopped at the permissions before the writing', async ({
  page,
}) => {
  await kur(page, YAZIMDAN_ONCE, '4');
  await expect(simdi(page)).toContainText('İzinler');
  await page.getByRole('button', { name: 'Bu işe git' }).click();
  const insan = page.getByRole('radio', { name: /İnsandan/ });
  await expect(insan).toBeFocused();
  // The stage cannot be ticked off before the question about the data is answered.
  await expect(page.getByRole('button', { name: 'Bu aşamayı tamamladım' })).toHaveCount(0);
  await insan.check();
  const uyari = page.getByRole('note').filter({ hasText: 'veri toplamaya başlamayın' });
  await expect(uyari).toBeVisible();
  await page.getByLabel('Onay tarihi').fill('2026-12-01');
  await expect(uyari).toBeVisible();
  // Marking the stage as finished does not silence it, and the writing stage repeats it.
  await page.getByRole('button', { name: 'Bu aşamayı tamamladım' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Araştırma ve yazım' })).toBeVisible();
  await expect(uyari).toBeVisible();
  await expect(asamalar(page)).toContainText('Onay tarihi ve sayısı eksik');
  await page.getByRole('button', { name: 'İzinler aşamasını aç' }).click();
  await page.getByLabel('Onay sayısı').fill('E-1');
  await expect(uyari).toHaveCount(0);
  await expect(asamalar(page)).not.toContainText('Onay tarihi ve sayısı eksik');
});

test('a student who uses only published sources passes the permissions with one mark', async ({ page }) => {
  await kur(page, YAZIMDAN_ONCE, '4');
  await page.getByRole('radio', { name: /Yalnız yayımlanmış/ }).check();
  await expect(simdi(page)).toContainText('Araştırma ve yazım');
  await expect(page.getByRole('note')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tamamlanmadı olarak işaretle' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sonraki aşamaya geç' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Araştırma ve yazım' })).toBeFocused();
});

test('a doctoral student gets the proposal date and a Word file of the proposal', async ({ page }) => {
  await page.goto('/kazu/yol');
  await page.getByLabel('Programınız').selectOption('dr');
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await page.getByRole('button', { name: /Yeterlik sınavı/ }).click();
  await page.getByLabel('Kitaba bakmadan yazdığınız cevap').fill('Güvenirlik ölçmenin tutarlılığıdır.');
  await page.getByRole('button', { name: /Tez önerisi savunması/ }).click();
  await page.getByLabel('Yeterlik sınavını geçtiğiniz tarih').fill('2026-12-23');
  await expect(page.getByText('en geç 23 Haziran 2027')).toBeVisible();
  await page.getByLabel('Araştırmanın amacı').fill('Bir amaç.');
  const indirme = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Word olarak indir' }).click();
  expect((await indirme).suggestedFilename()).toMatch(/\.docx$/);
});
