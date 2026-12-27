import { expect, test, type Page } from '@playwright/test';
import { asamalariAc, listeyeGec } from './_kazu-yol.ts';
import { outsideRequests } from './_ag.ts';
import { axeGate, WIDTHS } from './_axe.ts';

/**
 * Release gate rows 6 and 11 (docs/uzmanlik/kalite-guvenlik.md) for /kazu and /kazu/yol in use: a draft with an open
 * footnote and every step of the panel, and the journey after its setup. The pages as they open the first time are in
 * ANA_SAYFALAR (adresler.ts).
 */

/** Messages of the browser about something the Content-Security-Policy stopped. */
function cspViolations(page: Page): string[] {
  const seen: string[] = [];
  page.on('console', (m) => {
    if (/Content[- ]Security[- ]Policy/i.test(m.text())) seen.push(m.text());
  });
  return seen;
}

/** A made-up key and an answered university rule, so that "Kazu'ya sor" and its consent step are on the page. */
const readyToAsk = (page: Page) =>
  page.addInitScript(() => {
    localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'izin', tarih: '2026-12-01' }));
    sessionStorage.setItem(
      'kazuist.byok.v1',
      JSON.stringify({
        v: 1,
        provider: 'openrouter',
        model: 'anthropic/claude-haiku-5.5',
        apiKey: 'sk-or-v1-test-0000000000000000000000000000000000',
        zdr: false,
      }),
    );
  });

for (const width of WIDTHS) {
  test.describe(`in use at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('/kazu with a draft, an open footnote and every panel step', async ({ page, baseURL }, info) => {
      test.setTimeout(90_000);
      const outside = await outsideRequests(page, baseURL);
      const csp = cspViolations(page);
      await readyToAsk(page);
      await page.goto('/kazu');
      await page.getByRole('radio', { name: 'Tez' }).click();
      await page.getByLabel('Çalışmanın geçici başlığı').fill('Deneme tezi');
      await page.getByRole('button', { name: 'Yazmaya başla' }).click();
      await page.getByRole('textbox', { name: 'Metin', exact: true }).locator('p').first().click();
      await page.keyboard.type('Denetim hakkı sınırlıdır.');
      await page.keyboard.press('ControlOrMeta+Alt+f');
      await page.keyboard.type('Örnek Yazar, Örnek Eser, s. 4.');
      const panel = page.getByRole('complementary', { name: 'Kazu' });
      const footnote = page.getByRole('textbox', { name: 'Dipnot 1 metni' });
      await expect(footnote).toBeVisible();
      await axeGate(page, info, '/kazu open footnote');
      // On a narrow screen the open footnote takes the place of the panel (kazu.css); beside it on a wide one.
      if (width < 900) await page.keyboard.press('Escape');
      await expect(panel).toBeVisible();

      const steps = panel.getByRole('list', { name: 'Adımlar' }).getByRole('button');
      const names = await steps.allInnerTexts();
      expect(names.length).toBeGreaterThan(1);
      for (const [i, name] of names.entries()) {
        await steps.nth(i).click();
        // The steps that start as an empty list are measured with one entry in them.
        for (const add of await panel.getByRole('button', { name: /ekle$/ }).all()) await add.click();
        await expect(footnote).toBeVisible({ visible: width >= 900 });
        await axeGate(page, info, `/kazu panel ${name.replace(/\s+/g, ' ')}`);
      }

      await steps.nth(1).click();
      await panel.getByRole('textbox').first().fill('Denetim hakkı hangi koşulda sınırlanır?');
      await panel.getByRole('button', { name: "Kazu'ya sor" }).click();
      await expect(panel.getByRole('group', { name: /OpenRouter'a gönderilecek/ })).toBeVisible();
      await axeGate(page, info, '/kazu consent before sending');
      expect(csp).toEqual([]);
      expect(outside).toEqual([]);
    });

    test('/kazu/yol after its setup, every stage', async ({ page, baseURL }, info) => {
      test.setTimeout(240_000);
      const outside = await outsideRequests(page, baseURL);
      const csp = cspViolations(page);
      await readyToAsk(page);
      await page.goto('/kazu/yol');
      await page.getByLabel('Programınız').selectOption('dr');
      await page.getByLabel('Kaçıncı yarıyıldasınız?').selectOption('2');
      await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
      await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
      const stages = (await asamalariAc(page)).getByRole('button');
      await axeGate(page, info, '/kazu/yol the next job and the stages');
      const n = await stages.count();
      expect(n).toBeGreaterThan(5);
      for (let i = 0; i < n; i++) {
        await asamalariAc(page);
        await stages.nth(i).click();
        const h2 = await page.locator('h2').first().innerText();
        await axeGate(page, info, `/kazu/yol question of stage ${i + 1} ${h2}`);
        await listeyeGec(page);
        await axeGate(page, info, `/kazu/yol stage ${i + 1} ${h2}`);
      }
      expect(csp).toEqual([]);
      expect(outside).toEqual([]);
    });
  });
}
