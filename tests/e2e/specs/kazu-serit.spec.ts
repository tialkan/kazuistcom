import { expect, test } from '@playwright/test';
import { axeGate } from './_axe.ts';

/** On a phone the desk opens with the text; Kazu waits as one line with the next job. */
test('the text has the phone until the student opens Kazu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kazu');
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  const metin = page.getByRole('textbox', { name: 'Metin', exact: true });
  await expect(metin).toBeVisible();
  const serit = page.getByRole('button', { name: /^Sıradaki iş:/ });
  const panel = page.getByRole('complementary');
  await expect(serit).toBeVisible();
  await expect(panel).toHaveCount(0);
  const sayfa = await page.locator('.kazu-sayfa').boundingBox();
  expect(sayfa?.height).toBeGreaterThan(844 / 2);
  expect((await serit.boundingBox())?.height).toBeLessThan(60);
  await axeGate(page, test.info(), 'strip');
  if (process.env.KAZU_OLCUM) await page.screenshot({ path: 'test-results/kurum/serit-390.png' });
  await serit.click();
  await expect(panel).toBeVisible();
  await expect(serit).toHaveCount(0);
  await page.getByRole('button', { name: "Kazu'yu kapat" }).click();
  await expect(serit).toBeVisible();
  // Beside the text there is room for both.
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(serit).toBeHidden();
  await page.reload({ waitUntil: 'networkidle' });
  await page
    .getByRole('button', { name: /Kaldığınız yerden|Yazmaya başla/ })
    .first()
    .click();
  await expect(panel).toBeVisible();
});
