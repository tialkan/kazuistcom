import { expect, test, type Page } from '@playwright/test';

/**
 * The university's AI rule in front of "Kazu'ya sor". A student whose university forbids it must not send anything by
 * accident, so the tests count requests to any other site, not only to OpenRouter.
 */
const SORU = 'Üniversiteniz tez çalışmasında yapay zekâ kullanımına izin veriyor mu?';

async function hazirla(
  page: Page,
  baseURL: string | undefined,
  kural?: string,
  model = 'anthropic/claude-haiku-5.5',
) {
  const disari: string[] = [];
  await page.addInitScript(
    ([k, m]) => {
      sessionStorage.setItem(
        'kazuist.byok.v1',
        JSON.stringify({
          v: 1,
          provider: 'openrouter',
          model: m,
          apiKey: 'sk-or-v1-test-0000000000000000000000000000000000',
          zdr: false,
        }),
      );
      // A student who gave the general consent before this question existed is asked all the same.
      localStorage.setItem('kazu.yz.izin.v1', JSON.stringify({ gonderim: '2026-12-01', ucretsiz: true }));
      if (k && !localStorage.getItem('kazu.yz.kural.v1'))
        localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: k, tarih: '2026-12-25' }));
      if (localStorage.getItem('kazu.taslak.v1')) return;
      const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
      const h = (text: string) => ({
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text }],
      });
      localStorage.setItem(
        'kazu.taslak.v1',
        JSON.stringify({
          tur: 'tez',
          baslik: 'Deneme',
          govde: { type: 'doc', content: [h('Yöntem'), p('Katılımcılar iki okuldan elle seçildi.')] },
          calisma: { iddia: { sorun: 'Soru nedir?', cevap: 'Cevap budur.', yakin: '', katki: '' } },
        }),
      );
    },
    [kural, model] as const,
  );
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (/^https?:$/.test(u.protocol) && u.origin !== new URL(baseURL ?? '').origin) disari.push(u.origin);
  });
  await page.route('https://openrouter.ai/**', (r) => r.abort());
  return disari;
}

async function yolda(page: Page) {
  await page.goto('/kazu/yol');
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı hangi koşulda ihlal eder?');
}
async function savunmada(page: Page) {
  await page.getByRole('button', { name: /Tez savunması/ }).click();
  await page.getByLabel(/Neden bu yöntem/).fill('Görüşme yaptım, çünkü süreci soruyorum.');
}
async function masada(page: Page) {
  await page.goto('/kazu');
  await page.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
  await page.getByRole('button', { name: /Düzeltme turları/ }).click();
  await expect(page.getByLabel('Okunacak bölüm')).toContainText('Yöntem');
}
const cevapla = async (page: Page, ad: string) => {
  await page.getByRole('group', { name: SORU }).getByRole('radio', { name: ad }).check();
  await page.getByRole('button', { name: 'Devam', exact: true }).click();
};
const sorDugmesi = (page: Page) => page.getByRole('button', { name: "Kazu'ya sor" });

for (const [ad, ac] of [
  ['/kazu/yol', yolda],
  ['/kazu', masada],
] as const) {
  test(`${ad}: "not allowed" closes every request and leaves a fixed list`, async ({ page, baseURL }) => {
    const disari = await hazirla(page, baseURL);
    await ac(page);
    await expect(sorDugmesi(page)).toHaveCount(0);
    await cevapla(page, 'İzin vermiyor');
    await expect(page.getByText('Kazu hiçbir metninizi yapay zekâya göndermez.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kendinize sorun' })).toBeVisible();
    await expect(sorDugmesi(page)).toHaveCount(0);
    await page.reload();
    await ac2(page, ad);
    await expect(page.getByText(/cevabınız: "İzin vermiyor"/)).toBeVisible();
    await expect(sorDugmesi(page)).toHaveCount(0);
    expect(disari).toEqual([]);
  });

  test(`${ad}: the sender checks the rule too, not only the button`, async ({ page, baseURL }) => {
    const disari = await hazirla(page, baseURL, 'izin');
    await ac(page);
    await expect(sorDugmesi(page)).toBeEnabled();
    // The answer changes elsewhere while this page still shows an open button.
    await page.evaluate(() =>
      localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'yok', tarih: '2026-12-25' })),
    );
    await sorDugmesi(page).click();
    await expect(page.getByText('Metniniz gönderilmedi.')).toBeVisible();
    expect(disari).toEqual([]);
  });
}

/** Back to the same step after a reload; the journey is already set up. */
async function ac2(page: Page, ad: string) {
  if (ad === '/kazu') await masada(page);
  else await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();
}

test('a student who does not know the rule gets the fixed list first, then the risk, then the button', async ({
  page,
  baseURL,
}) => {
  const disari = await hazirla(page, baseURL);
  await yolda(page);
  await cevapla(page, 'Bilmiyorum');
  const liste = page.getByRole('heading', { name: 'Kendinize sorun' });
  await expect(liste).toHaveCount(1);
  const risk = page.getByText('Göndermeden önce enstitünüze sorun.');
  await expect(sorDugmesi(page)).toBeEnabled();
  const y = async (l: typeof risk) => (await l.boundingBox())?.y ?? 0;
  expect(await y(liste)).toBeLessThan(await y(risk));
  expect(await y(risk)).toBeLessThan(await y(sorDugmesi(page)));
  expect(disari).toEqual([]);
});

test('a university that allows AI but forbids uploading drafts keeps the desk closed', async ({
  page,
  baseURL,
}) => {
  const disari = await hazirla(page, baseURL);
  await masada(page);
  await cevapla(page, 'İzin veriyor, ama tez taslağını');
  await expect(page.getByText('Üniversiteniz taslak yüklemeyi yasakladığı için')).toBeVisible();
  await expect(sorDugmesi(page)).toHaveCount(0);
  await expect(page.getByText('Bekleyen iş:')).toHaveCount(0);
  await yolda(page);
  await expect(sorDugmesi(page)).toBeEnabled();
  // The answers for the defence are a summary of the thesis.
  await savunmada(page);
  await expect(page.getByText('Katkınızı tek cümleyle söyleyebiliyor musunuz?')).toBeVisible();
  await expect(sorDugmesi(page)).toHaveCount(0);
  expect(disari).toEqual([]);
});

test('thesis text stays closed for a free model, even with an earlier consent; the question stays open', async ({
  page,
  baseURL,
}) => {
  const disari = await hazirla(page, baseURL, 'izin', 'deneme/model:free');
  await masada(page);
  await expect(page.getByText('Seçtiğiniz model ücretsiz.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ücretli bir model seçin' })).toHaveAttribute(
    'href',
    '/hesap/yz-anahtari',
  );
  await expect(page.getByRole('heading', { name: 'Kendinize sorun' })).toBeVisible();
  await expect(sorDugmesi(page)).toHaveCount(0);
  await yolda(page);
  await expect(sorDugmesi(page)).toBeEnabled();
  await savunmada(page);
  await expect(page.getByText('Seçtiğiniz model ücretsiz.')).toBeVisible();
  await expect(sorDugmesi(page)).toHaveCount(0);
  expect(disari).toEqual([]);
});

test('"I do not know" keeps thesis text closed and gives the student the job of asking', async ({
  page,
  baseURL,
}) => {
  const disari = await hazirla(page, baseURL);
  await masada(page);
  await cevapla(page, 'Bilmiyorum');
  await expect(page.getByText('Kuralı öğrenene kadar')).toBeVisible();
  await expect(sorDugmesi(page)).toHaveCount(0);
  await page.getByText('Bekleyen iş: enstitünüze yapay zekâ kuralını sorun').click();
  await expect(page.getByRole('link', { name: /Hacettepe Üniversitesi rehberi/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ankara Üniversitesi yönergesi/ })).toBeVisible();

  // The question itself may still be discussed.
  await yolda(page);
  await expect(sorDugmesi(page)).toBeEnabled();
  await expect(page.getByText('Bekleyen iş: enstitünüze yapay zekâ kuralını sorun')).toBeVisible();
  await savunmada(page);
  await expect(sorDugmesi(page)).toHaveCount(0);
  await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();

  // Once the rule is known, the answer is changed on the spot and the job is gone.
  await page.getByRole('button', { name: 'Cevabı değiştir' }).click();
  await cevapla(page, 'İzin vermiyor');
  await expect(sorDugmesi(page)).toHaveCount(0);
  await expect(page.getByText('Bekleyen iş:')).toHaveCount(0);
  expect(disari).toEqual([]);
});

test('the desk gives the fixed list to a student without a key and to one who does not know the rule', async ({
  page,
  baseURL,
}) => {
  const disari = await hazirla(page, baseURL, 'izin');
  await page.addInitScript(() => sessionStorage.removeItem('kazuist.byok.v1'));
  await masada(page);
  const liste = page.getByRole('heading', { name: 'Kendinize sorun' });
  await expect(liste).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Anahtarınızı ekleyin' })).toBeVisible();
  await page.getByRole('button', { name: 'Cevabı değiştir' }).click();
  await expect(page.getByText(/YÖK'ün Mayıs 2024 tarihli etik rehberi/)).toBeVisible();
  await cevapla(page, 'Bilmiyorum');
  await expect(liste).toHaveCount(1);
  await expect(sorDugmesi(page)).toHaveCount(0);
  expect(disari).toEqual([]);
});

test('a chapter pasted into the question field waits until it is shortened', async ({ page, baseURL }) => {
  const disari = await hazirla(page, baseURL, 'taslak_yasak');
  await yolda(page);
  const alan = page.getByLabel('Hangi sorun dikkatinizi çekti?');
  await alan.fill('Katılımcılar iki okuldan seçildi. '.repeat(80));
  await expect(page.getByText(/alanında 2\.719 karakter var\. .*en çok 2\.000 karakter/)).toBeVisible();
  await expect(sorDugmesi(page)).toBeDisabled();
  await alan.fill('Aynı olayda mahkemeler iki ayrı sonuca varıyor.');
  await expect(sorDugmesi(page)).toBeEnabled();
  await expect(page.getByText(/karakter var\./)).toHaveCount(0);
  await cevapVer(page, 'izin');
  await alan.fill('Katılımcılar iki okuldan seçildi. '.repeat(80));
  await expect(sorDugmesi(page)).toBeEnabled();
  expect(disari).toEqual([]);
});

/** The same page after the answer to the rule was changed in another tab. */
async function cevapVer(page: Page, cevap: string) {
  await page.evaluate((c) => {
    localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: c, tarih: '2026-12-25' }));
    window.dispatchEvent(new Event('focus'));
  }, cevap);
}
