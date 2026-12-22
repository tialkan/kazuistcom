import { expect, test, type Page } from '@playwright/test';

/** /kazu keeps the only copy of a draft in this browser, so it may neither lose it silently nor claim a false save. */

const ANAHTAR = 'kazu.taslak.v1';
const kayitli = (page: Page) => page.evaluate((k) => localStorage.getItem(k) ?? '', ANAHTAR);

async function basla(page: Page, baslik: string) {
  await page.goto('/kazu');
  await page.getByLabel('Çalışmanın geçici başlığı').fill(baslik);
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
}

test('typing without a pause is saved, and leaving the page saves the last words', async ({ page }) => {
  await basla(page, 'Birinci taslak');
  const metin = page.getByRole('textbox', { name: 'Metin' });
  await metin.locator('p').first().click();
  // About 3 s of typing, every pause shorter than the save delay.
  await page.keyboard.type('kesintisiz yazilan metin '.repeat(2), { delay: 60 });
  expect(await kayitli(page)).toContain('kesintisiz yazilan');
  await page.keyboard.type('sonsoz');
  await page.goto('/rehberler');
  expect(await kayitli(page)).toContain('sonsoz');
});

test('a new draft replaces the saved one only after a yes', async ({ page }) => {
  await basla(page, 'Birinci taslak');
  await expect(page.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
  const sorular: string[] = [];
  page.once('dialog', (d) => {
    sorular.push(d.message());
    void d.dismiss();
  });
  await basla(page, 'İkinci taslak');
  expect(sorular[0]).toContain('Birinci taslak');
  await expect(page.getByRole('button', { name: 'Yazmaya başla' })).toBeVisible();
  expect(await kayitli(page)).toContain('Birinci taslak');
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await expect(page.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
  expect(await kayitli(page)).toContain('İkinci taslak');
});

test('a failed save is said, never shown as saved', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await basla(page, 'Dolu depolama');
  await expect(page.getByRole('alert').filter({ hasText: 'kaydedilemiyor' })).toBeVisible();
  await expect(page.locator('.kazu-durum')).not.toContainText('kaydedildi');
});
