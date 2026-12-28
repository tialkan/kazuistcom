import { expect, type Page } from '@playwright/test';

/** The road map shows one thing at a time (ADR-0048); these lead a test from one view to another as a student goes. */
const kart = (page: Page, baslik: string) => page.locator('summary', { hasText: baslik });
const BITIR = 'Bu aşamayı tamamladım';
/** The student says that every permission is here in writing. */
export const izinGeldi = (page: Page) =>
  page.getByRole('checkbox', { name: /Gereken bütün izinler yazılı geldi/ });

/** To the first screen, with the single next job. */
export async function haritaya(page: Page) {
  const simdi = page.getByRole('region', { name: 'Şimdi' });
  const geri = page.getByRole('button', { name: 'Yol haritam', exact: true });
  await expect(simdi.or(geri).first()).toBeVisible();
  if (await geri.isVisible()) await geri.click();
  await expect(simdi).toBeVisible();
}
/** The closed list of all stages on the first screen, opened. */
export async function asamalariAc(page: Page) {
  await haritaya(page);
  const nav = page.getByRole('navigation', { name: 'Aşamalar' });
  if (!(await nav.isVisible())) await kart(page, 'Bütün aşamalar').click();
  await expect(nav).toBeVisible();
  return nav;
}
/** The backup file, closed under the next job. */
export async function yedegiAc(page: Page) {
  await haritaya(page);
  await kart(page, 'Yedek ve kayıt').click();
}
/** From a question to the whole stage in one list. */
export async function listeyeGec(page: Page) {
  await kart(page, 'Bu aşamanın soruları').click();
  await page.getByRole('button', { name: 'Bütün aşamayı tek listede göster' }).click();
  await expect(page.getByRole('button', { name: 'Soruları tek tek göster' })).toBeVisible();
}
/** The next question of a stage. */
export async function soruAc(page: Page, asama: string | RegExp) {
  await (await asamalariAc(page)).getByRole('button', { name: asama }).click();
  await expect(kart(page, 'Bu aşamanın soruları')).toBeVisible();
}
/** A whole stage in one list. */
export async function asamaAc(page: Page, asama: string | RegExp) {
  await soruAc(page, asama);
  await listeyeGec(page);
}
/** The stage of the next job in one list. */
export async function simdikiAsama(page: Page) {
  await (await asamalariAc(page)).locator('[aria-current=step]').click();
  await listeyeGec(page);
}

/** Finishes the open stage of the road map; with open jobs the page asks once, and the answer here is to go on. */
export async function tamamla(page: Page) {
  const bitir = page.getByRole('button', { name: BITIR });
  const simdi = page.getByRole('region', { name: 'Şimdi' });
  await expect(bitir.or(simdi).first()).toBeVisible();
  if (await simdi.isVisible()) await simdikiAsama(page);
  await bitir.click();
  const yine = page.getByRole('button', { name: 'Yine de tamamladım' });
  if (await yine.isVisible()) await yine.click();
}
