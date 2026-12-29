import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { asamaAc } from './_kazu-yol.ts';

/**
 * Kazu's comments are a labelled trial (ADR-0049). Open: the label stands wherever a comment is asked for or shown, in
 * every state of the section. Closed (KAZUIST_KAZU_YORUM=0, a server of its own; KAZUIST_E2E_YORUM_KAPALI=1 turns these on
 * and the others off): no trace of a comment, an earlier one included, and the fixed questions stay.
 */
const KAPALI = process.env.KAZUIST_E2E_YORUM_KAPALI === '1';
const YOL = 'kazu.yol.v1';
const ANAHTAR = '/hesap/yz-anahtari';
const ESKI = 'Koşulu yazın.';

type Yorum = { t: string; [k: string]: unknown };
/** A journey with a research question; optionally an earlier comment, an answer about the rule, a key and a stub. */
async function kur(
  page: Page,
  { eski = false, kural = 'izin' as string | null, cevap = null as Yorum[] | null } = {},
) {
  await page.addInitScript(
    ([yol, metin, var_, k, anahtarli]) => {
      if (k) localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: k, tarih: '2026-12-01' }));
      if (anahtarli)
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
      if (localStorage.getItem(yol)) return;
      const yorum = { alan: 'konu.soru', alinti: 'hangi koşulda ihlal', tur: 'eksik', metin };
      localStorage.setItem(
        yol,
        JSON.stringify({
          duzey: 'yl',
          yariyil: 2,
          tamam: {},
          durumSoruldu: true,
          isler: {},
          alanlar: { 'konu.soru': 'Kamera özel hayatı hangi koşulda ihlal eder?' },
          yorumlar: var_
            ? { konu: { tarih: '2026-12-29', model: 'x', is: '', elenen: 0, yorumlar: [yorum] } }
            : {},
        }),
      );
    },
    [YOL, ESKI, eski, kural, !!cevap] as const,
  );
  await page.route('https://openrouter.ai/**', (route) =>
    route.fulfill({
      headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*' },
      body: `data: ${JSON.stringify({
        choices: [{ delta: { content: (cevap ?? []).map((s) => JSON.stringify(s)).join('\n') } }],
      })}\n\ndata: [DONE]\n\n`,
    }),
  );
  await page.goto('/kazu/yol');
  await asamaAc(page, /Tez konusu ve araştırma sorusu/);
}
const etiketler = (page: Page) => page.getByRole('note').filter({ hasText: /^Deneme/ });
/** What the label has to say, wherever it stands: too much, sometimes wrong, and who decides. */
async function etiketli(page: Page, kac: number) {
  await expect(etiketler(page)).toHaveCount(kac);
  for (const e of await etiketler(page).all()) {
    await expect(e).toBeVisible();
    await expect(e).toContainText(/gereğinden çok, bazen de yanlış.*son söz sizin ve danışmanınızındır/i);
    await expect(e.locator('button, a, summary')).toHaveCount(0);
  }
}
const YORUM = {
  t: 'yorum',
  alan: 'A1',
  alinti: 'hangi koşulda ihlal eder',
  tur: 'belirsiz',
  metin: 'Bir koşul seçin.',
};
const ekran = async (page: Page, ad: string) => {
  if (process.env.KAZUIST_E2E_EKRAN)
    await page.screenshot({ path: `${process.env.KAZUIST_E2E_EKRAN}/${ad}.png` });
};

test.describe('open', () => {
  test.skip(KAPALI, 'the comments are closed on this server');

  test('the label stands before the rule is answered, without a key and when the university says no', async ({
    page,
  }) => {
    await kur(page, { kural: null });
    await etiketli(page, 1);
    await page.getByRole('radio', { name: 'İzin veriyor', exact: true }).check();
    await page.getByRole('button', { name: 'Devam', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Anahtarınızı ekleyin' })).toBeVisible();
    await etiketli(page, 1);
    await page.getByRole('button', { name: 'Cevabı değiştir' }).click();
    await page.getByRole('radio', { name: 'İzin vermiyor' }).check();
    await page.getByRole('button', { name: 'Devam', exact: true }).click();
    await expect(page.getByText('hiçbir metninizi yapay zekâya göndermez')).toBeVisible();
    await etiketli(page, 1);
  });

  test('an earlier comment keeps its own label when nothing can be asked any more', async ({ page }) => {
    await kur(page, { eski: true, kural: 'yok' });
    await expect(page.getByText(ESKI)).toBeVisible();
    await etiketli(page, 2);
  });

  for (const [ad, cevap, gorunen] of [
    ['comments', [YORUM, { t: 'son' }], 'Bir koşul seçin.'],
    ['no comment', [{ t: 'son' }], 'Kazu bu metinde işi durduran bir sorun görmedi.'],
    [
      'only dropped comments',
      [{ ...YORUM, alinti: 'metinde olmayan yer' }, { t: 'son' }],
      'Kazu 1 yorum yazdı',
    ],
  ] as const)
    test(`the label stands over the button, the consent and an answer with ${ad}`, async ({ page }) => {
      await kur(page, { cevap: [...cevap] });
      await etiketli(page, 1);
      await page.getByRole('button', { name: "Kazu'ya sor" }).click();
      await expect(page.getByRole('group', { name: /OpenRouter'a gönderilecek/ })).toBeVisible();
      await etiketli(page, 1);
      await page.getByRole('button', { name: 'Onaylıyorum, gönder' }).click();
      await expect(page.getByText(gorunen)).toBeVisible();
      await etiketli(page, 2);
    });

  for (const width of WIDTHS)
    test(`the label can be read at ${width} px`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 900 });
      await kur(page, { eski: true, cevap: [] });
      await etiketli(page, 2);
      await etiketler(page).first().scrollIntoViewIfNeeded();
      await axeGate(page, info, `label ${width}`);
      await ekran(page, `deneme-${width}`);
    });
});

test.describe('closed', () => {
  test.skip(!KAPALI, 'only against a server started with KAZUIST_KAZU_YORUM=0');

  test('a step shows the fixed questions and nothing of a comment, and what was stored stays', async ({
    page,
  }) => {
    await kur(page, { eski: true, cevap: [YORUM] });
    await expect(page.getByRole('heading', { name: 'Kendinize sorun' })).toBeVisible();
    await expect(page.getByText(ESKI)).toHaveCount(0);
    await expect(etiketler(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: "Kazu'nun yorumu" })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Kazu'ya (yeniden )?sor/ })).toHaveCount(0);
    await expect(page.getByText('Üniversiteniz tez çalışmasında')).toHaveCount(0);
    await expect(page.locator(`a[href="${ANAHTAR}"]`)).toHaveCount(0);
    await page.getByLabel(/Neyi kapsam dışında/).fill('Kamu kurumları.');
    await expect
      .poll(() => page.evaluate((k) => localStorage.getItem(k), YOL))
      .toMatch(/Koşulu yazın\.[\s\S]*Kamu kurumları\.|Kamu kurumları\.[\s\S]*Koşulu yazın\./);
  });

  test('the revision round of the desk asks for no section to read', async ({ page }) => {
    await page.addInitScript(() => {
      const p = { type: 'paragraph', content: [{ type: 'text', text: 'Kararlar elle seçildi.' }] };
      const h = { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Yöntem' }] };
      const calisma = { iddia: { sorun: '', cevap: '', yakin: '', katki: '' } };
      localStorage.setItem(
        'kazu.taslak.v1',
        JSON.stringify({ tur: 'tez', baslik: 'Kararlar', govde: { type: 'doc', content: [h, p] }, calisma }),
      );
    });
    await page.goto('/kazu');
    await page.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
    await page.getByRole('button', { name: /Düzeltme turları/ }).click();
    await expect(page.getByRole('heading', { name: 'Kendinize sorun' })).toBeVisible();
    await expect(page.getByLabel('Okunacak bölüm')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: "Kazu'nun yorumu" })).toHaveCount(0);
  });

  test('the key page is gone and no page leads to it', async ({ page, request }) => {
    const r = await request.get(ANAHTAR);
    expect(r.status()).toBe(404);
    expect(await r.text()).not.toContain('OpenRouter');
    for (const yol of [
      '/',
      '/kazu',
      '/kazu/yol',
      '/kazu/konu',
      '/fiyatlar',
      '/rehberler',
      '/hukuki',
      '/hukuki/gizlilik',
      '/hukuki/yapay-zeka',
    ]) {
      expect((await page.goto(yol))?.status(), yol).toBe(200);
      await expect(page.locator(`a[href*="${ANAHTAR}"]`), yol).toHaveCount(0);
    }
  });

  for (const width of WIDTHS)
    test(`a step passes axe at ${width} px`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 900 });
      await kur(page, { eski: true });
      const soru = page.getByRole('heading', { name: 'Kendinize sorun' });
      await soru.scrollIntoViewIfNeeded();
      await axeGate(page, info, `closed ${width}`);
      await ekran(page, `kapali-${width}`);
    });
});
