import { expect, test, type Page } from '@playwright/test';
import { geriGelecek as kayitli } from './_kazu-depo.ts';

/** /kazu keeps the only copy of a draft in this browser, so it may neither lose it silently nor claim a false save. */

/** The key of the earlier versions; a draft found there is moved to IndexedDB. */
const ANAHTAR = 'kazu.taslak.v1';

async function basla(page: Page, baslik: string) {
  await page.goto('/kazu');
  await page.getByLabel('Çalışmanın geçici başlığı').fill(baslik);
  // With a saved draft the button says that the work will be a new one.
  await page.getByRole('button', { name: /^(Yazmaya başla|Yeni çalışma başlat)$/ }).click();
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
  await expect.poll(() => sorular.length).toBe(1);
  expect(sorular[0]).toContain('Birinci taslak');
  await expect(page.getByRole('button', { name: 'Yeni çalışma başlat' })).toBeVisible();
  expect(await kayitli(page)).toContain('Birinci taslak');
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Yeni çalışma başlat' }).click();
  await expect(page.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
  expect(await kayitli(page)).toContain('İkinci taslak');
});

test('a failed save is said, never shown as saved', async ({ page }) => {
  await page.addInitScript(() => {
    const dolu = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
    Storage.prototype.setItem = dolu;
    IDBObjectStore.prototype.put = dolu;
  });
  await basla(page, 'Dolu depolama');
  await expect(page.getByRole('alert').filter({ hasText: 'kaydedilemiyor' })).toBeVisible();
  await expect(page.locator('.kazu-durum')).not.toContainText('kaydedildi');
});

test('the panel keeps its work and the check follows the text', async ({ page }) => {
  await basla(page, 'Panel taslağı');
  const panel = page.getByRole('complementary', { name: 'Kazu' });
  // The text takes the focus as it opens; a fill that began before that would land in the text.
  await expect(page.getByRole('textbox', { name: 'Metin' })).toBeFocused();
  await panel
    .getByRole('textbox', { name: 'Bir cümlelik cevabınız ne?' })
    .fill('Bilgilendirme tek başına yetmez.');
  await panel.getByRole('button', { name: /Teslim öncesi kontrol/ }).click();
  const ozet = panel.getByRole('listitem').filter({ hasText: 'Özet bölümü boş değil' });
  await expect(ozet).toContainText('Eksik');
  await page.getByRole('textbox', { name: 'Metin' }).locator('p').first().click();
  await page.keyboard.type('Bu çalışma bir iddia kurar.');
  await expect(ozet).toContainText('Tamam');
  await expect(page.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
  await page.reload();
  // The panel opens at the step that was open last.
  await expect(ozet).toContainText('Tamam');
  await panel.getByRole('button', { name: /İddia kartı/ }).click();
  await expect(panel.getByRole('textbox', { name: 'Bir cümlelik cevabınız ne?' })).toHaveValue(
    'Bilgilendirme tek başına yetmez.',
  );
});

test('a draft saved before the panel existed still opens with its claim card', async ({ page }) => {
  await page.addInitScript((k) => {
    if (localStorage.getItem(k)) return;
    const govde = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Eski metin.' }] }],
    };
    const iddia = { sorun: 'Eski sorun', cevap: '', yakin: '', katki: '' };
    localStorage.setItem(k, JSON.stringify({ tur: 'tez', baslik: 'Eski taslak', govde, iddia }));
  }, ANAHTAR);
  await page.goto('/kazu');
  await page.getByRole('button', { name: /Kaldığınız yerden devam edin/ }).click();
  await expect(page.getByRole('textbox', { name: 'Metin' })).toContainText('Eski metin.');
  await expect(page.getByRole('textbox', { name: 'Araştırma sorunuz ne?' })).toHaveValue('Eski sorun');
});
