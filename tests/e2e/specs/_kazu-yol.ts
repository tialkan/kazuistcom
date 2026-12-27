import type { Page } from '@playwright/test';

/** Finishes the open stage of the road map; with open jobs the page asks once, and the answer here is to go on. */
export async function tamamla(page: Page) {
  await page.getByRole('button', { name: 'Bu aşamayı tamamladım' }).click();
  const yine = page.getByRole('button', { name: 'Yine de tamamladım' });
  if (await yine.isVisible()) await yine.click();
}
