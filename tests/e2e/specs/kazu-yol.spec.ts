import { expect, test } from '@playwright/test';

/** /kazu/yol: a beginner must always see the stage they are in, the next job and the regulation's limit. */

test('a new master’s student is led from the first stage to the topic', async ({ page }) => {
  await page.goto('/kazu');
  await page.getByRole('link', { name: 'Tez yol haritamı aç' }).click();
  await page.getByLabel('Kaçıncı yarıyıldasınız?').selectOption('2');
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  const simdi = page.getByRole('region', { name: 'Şimdi' });
  await expect(simdi).toContainText('Danışman ve çalışma alanı');
  // Second semester, no advisor yet: the limit of article 8/1 has passed.
  await expect(page.getByRole('navigation', { name: 'Aşamalar' })).toContainText('geçmiş görünüyor');
  await page.getByRole('button', { name: 'Bu aşamayı tamamladım' }).click();
  await expect(simdi).toContainText('Tez konusu ve araştırma sorusu');
  await expect(simdi).toContainText('Alanınızda birbiriyle çelişen');
  await page.getByRole('checkbox', { name: /Alanınızda birbiriyle çelişen/ }).check();
  await expect(simdi).toContainText('Bunu soru işaretiyle biten tek bir cümleye çevirin');
  await page.getByLabel('Araştırma sorunuz').fill('Yeterli mi?');
  await page.reload();
  await expect(page.getByLabel('Araştırma sorunuz')).toHaveValue('Yeterli mi?');
  await expect(page.getByRole('checkbox', { name: /Alanınızda birbiriyle çelişen/ })).toBeChecked();
});

test('a doctoral student gets the proposal date and a Word file of the proposal', async ({ page }) => {
  await page.goto('/kazu/yol');
  await page.getByLabel('Programınız').selectOption('dr');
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
