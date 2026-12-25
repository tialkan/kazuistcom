import { expect, test, type Page } from '@playwright/test';

/** From Kazu to the key page and back to the same work (council finding B8). */
const ANAHTAR = 'sk-or-v1-test-0000000000000000000000000000000000';
const kuralIzin = (page: Page) =>
  page.addInitScript(() =>
    localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'izin', tarih: '2026-12-01' })),
  );
const donus = (page: Page) => page.getByRole('link', { name: 'Kaldığınız işe dönün' });

async function anahtarKaydet(page: Page) {
  await expect(page).toHaveURL(/\/hesap\/yz-anahtari$/);
  await expect(page.getByRole('heading', { name: 'Kazu için anahtar' })).toBeVisible();
  await page.getByLabel('OpenRouter API anahtarı').fill(ANAHTAR);
  await page.getByRole('button', { name: 'Kaydet', exact: true }).click();
  await expect(page.getByText('Anahtarınız bu sekme için kaydedildi.')).toBeVisible();
  // Said where the student is looking, not only at the top of the page.
  await expect(donus(page).last()).toBeInViewport();
  await donus(page).last().click();
}

test('the desk: the saved draft opens again with one click and Kazu can be asked', async ({ page }) => {
  await kuralIzin(page);
  await page.goto('/kazu');
  await page.getByLabel('Çalışmanın geçici başlığı').fill('Kira uyarlaması');
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await page.getByRole('textbox', { name: 'Metin', exact: true }).locator('p').first().click();
  await page.keyboard.type('Kaybolmaması gereken cümle.');
  const ekle = page.getByRole('link', { name: 'Anahtarınızı ekleyin' }).first();
  await ekle.click();
  await anahtarKaydet(page);
  await expect(page.getByRole('textbox', { name: 'Metin', exact: true })).toContainText(
    'Kaybolmaması gereken cümle.',
  );
  await expect(page.getByRole('link', { name: 'Anahtarınızı ekleyin' })).toHaveCount(0);
});

test('the journey: back to the journey', async ({ page }) => {
  await kuralIzin(page);
  await page.goto('/kazu/yol');
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();
  await page.getByRole('link', { name: 'Anahtarınızı ekleyin' }).first().click();
  await anahtarKaydet(page);
  await expect(page).toHaveURL(/\/kazu\/yol$/);
  await expect(page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ })).toBeVisible();
});

test('the way back is only ever one of our own two pages', async ({ page, request }) => {
  for (const referer of [
    'https://kotu.example/kazu/../../x',
    'javascript:alert(1)//kazu',
    '//kotu.example',
    'http://localhost/hesap',
    'http://localhost/kazuist',
  ]) {
    const html = await (await request.get('/hesap/yz-anahtari', { headers: { referer } })).text();
    expect(html, referer).not.toContain('Kaldığınız işe dönün');
  }
  await page.goto('/hesap/yz-anahtari');
  await expect(donus(page)).toHaveCount(0);
  // No price is promised; the account, the limit and the expiry are told.
  const metin = await page.locator('main').innerText();
  expect(metin).toMatch(/harcama sınırı/i);
  expect(metin).toMatch(/son kullanma/i);
  expect(metin).not.toMatch(/\d+([.,]\d+)?\s*(TL|dolar|\$|USD|kuruş|sent)/i);
});
