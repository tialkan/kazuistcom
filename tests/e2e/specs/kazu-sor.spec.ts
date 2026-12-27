import { expect, test, type Page } from '@playwright/test';
import { kayitliMetin } from './_kazu-depo.ts';

/**
 * "Kazu'ya sor" (FR-112) against a stubbed OpenRouter: what leaves the browser, what is shown and what is kept.
 * The stub proves the plumbing only; whether the advice is good needs a real model.
 */
const ANAHTAR = 'sk-or-v1-test-0000000000000000000000000000000000';
type Istek = { model: string; messages: { role: string; content: string }[]; provider: unknown };

/** The university's rule is asked before anything else (kazu-kural.spec.ts); here it is already answered. */
const kuralIzin = (page: Page) =>
  page.addInitScript(() =>
    localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'izin', tarih: '2026-12-01' })),
  );

async function kur(
  page: Page,
  satirlar: object[],
  { model = 'anthropic/claude-haiku-5.5', durum = 200, bekle = 0 } = {},
) {
  const istekler: Istek[] = [];
  const kazuist: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' && !r.url().startsWith('https://openrouter.ai/')) kazuist.push(r.url());
  });
  await page.addInitScript(
    ([k, m]) =>
      sessionStorage.setItem(
        'kazuist.byok.v1',
        JSON.stringify({ v: 1, provider: 'openrouter', model: m, apiKey: k, zdr: false }),
      ),
    [ANAHTAR, model] as const,
  );
  await kuralIzin(page);
  await page.route('https://openrouter.ai/api/v1/chat/completions', async (route) => {
    istekler.push(route.request().postDataJSON() as Istek);
    if (bekle) await new Promise((r) => setTimeout(r, bekle));
    const metin = satirlar.map((s) => JSON.stringify(s)).join('\n');
    await route.fulfill({
      status: durum,
      headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*' },
      body: `data: ${JSON.stringify({ choices: [{ delta: { content: metin } }] })}\n\ndata: [DONE]\n\n`,
    });
  });
  return { istekler, kazuist };
}

async function konuAsamasi(page: Page) {
  await page.goto('/kazu/yol');
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();
}

const YORUM = {
  t: 'yorum',
  alan: 'A1',
  alinti: 'hangi koşulda ihlal eder',
  tur: 'belirsiz',
  metin: 'Hangi koşulu aradığınız belli değil. Bir koşul seçip gerekçesini yazın.',
};

test('without a key nothing is sent and the student is told what to do', async ({ page }) => {
  await kuralIzin(page);
  await konuAsamasi(page);
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı hangi koşulda ihlal eder?');
  await expect(page.getByRole('link', { name: 'Anahtarınızı ekleyin' })).toHaveAttribute(
    'href',
    '/hesap/yz-anahtari',
  );
  await expect(page.getByRole('heading', { name: 'Kendinize sorun' })).toHaveCount(1);
  await expect(page.getByRole('button', { name: "Kazu'ya sor" })).toHaveCount(0);
});

test('the first question asks for consent, sends masked text and keeps what was typed meanwhile', async ({
  page,
}) => {
  const { istekler, kazuist } = await kur(
    page,
    [
      YORUM,
      { ...YORUM, alinti: 'metinde olmayan bir yer' },
      { t: 'is', metin: 'Aradığınız koşulu yazın.' },
      { t: 'son' },
    ],
    { bekle: 800 },
  );
  await konuAsamasi(page);
  await expect(page.getByRole('button', { name: "Kazu'ya sor" })).toBeDisabled();
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı hangi koşulda ihlal eder?');
  await page.getByLabel(/en yakın üç çalışma/).fill('Ahmet Yılmaz ile görüştüm, 0532 123 45 67.');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  const onay = page.getByRole('group', { name: /OpenRouter'a gönderilecek/ });
  await expect(onay).toContainText('[KİŞİ-1] ile görüştüm, [TELEFON-1]');
  // The programme and semester go along with the text, so they are shown too.
  await expect(onay).toContainText(/Çalışma türü ya da program.*yarıyıl/);
  expect(istekler).toHaveLength(0);
  await page.getByRole('button', { name: 'Onaylıyorum, gönder' }).click();
  await page.getByLabel(/Neyi kapsam dışında/).fill('Kamu kurumları.');

  await expect(page.getByText('Hangi koşulu aradığınız belli değil.')).toBeVisible();
  await expect(page.getByText(/^1 yorum gösterilmedi\./)).toBeVisible();
  await expect(page.getByText('Aradığınız koşulu yazın.')).toBeVisible();
  await expect(page.getByLabel(/Neyi kapsam dışında/)).toHaveValue('Kamu kurumları.');
  expect(istekler).toHaveLength(1);
  const govde = JSON.stringify(istekler[0]);
  expect(govde).not.toMatch(/Ahmet|Yılmaz|0532/);
  expect(istekler[0]?.provider).toMatchObject({ data_collection: 'deny' });
  expect(kazuist).toEqual([]);

  // A comment on words that are gone says so, and answers survive a reload with the rest of the journey.
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı ne zaman ihlal eder?');
  await expect(page.getByText('Bu yeri değiştirdiniz.')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();
  await expect(page.getByText('Hangi koşulu aradığınız belli değil.')).toBeVisible();
  await expect(page.getByLabel(/Neyi kapsam dışında/)).toHaveValue('Kamu kurumları.');

  await page.getByRole('button', { name: /Teslim ve benzerlik raporu/ }).click();
  const beyan = page.getByRole('textbox', { name: 'Beyan taslağı' });
  await expect(beyan).toHaveValue(
    /Tez konusu ve araştırma sorusu: 1 kez, .*anthropic\/claude-haiku-5\.5\. Amaç: .* Bölüm: araştırma sorusu/,
  );
  await expect(beyan).not.toHaveValue(/Metni ben yazdım|soru ve eleştiri/);
  await page.getByRole('checkbox', { name: 'Bana soru ve eleştiri iletildi.' }).check();
  await expect(beyan).toHaveValue(/gönderildi\. Bana soru ve eleştiri iletildi\./);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Beyanı kopyala' }).click();
  await expect(page.getByText('Doğrulama yolu boş.')).toBeVisible();
  await page.getByLabel(/yorumlarını nasıl doğruladınız/).fill('Her yorumu asıl kaynaktan denetledim.');
  await page.getByRole('checkbox', { name: 'Metni ben yazdım.' }).check();
  await page.getByRole('button', { name: 'Beyanı kopyala' }).click();
  await expect(page.getByText('Doğrulama yolu boş.')).toHaveCount(0);
  const kopya = await page.evaluate(() => navigator.clipboard.readText());
  expect(kopya).toContain('Doğrulama: Her yorumu asıl kaynaktan denetledim.');
  expect(kopya).toContain('Metni ben yazdım. Çalışmanın sorumluluğu bana aittir.');
});

test('in the writing desk only the chosen section and the claim are sent', async ({ page }) => {
  const { istekler } = await kur(page, [{ t: 'is', metin: 'Sonraki bölüme geçin.' }, { t: 'son' }]);
  await page.addInitScript(() => {
    localStorage.setItem('kazu.yz.izin.v1', JSON.stringify({ gonderim: '2026-12-01', ucretsiz: false }));
    if (localStorage.getItem('kazu.taslak.v1')) return;
    const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
    const h = (text: string) => ({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text }] });
    localStorage.setItem(
      'kazu.taslak.v1',
      JSON.stringify({
        tur: 'tez',
        baslik: 'Deneme',
        govde: {
          type: 'doc',
          content: [h('Giriş'), p('Giriş metni burada duruyor.'), h('Yöntem'), p('Kararlar elle seçildi.')],
        },
        calisma: { iddia: { sorun: 'Soru nedir?', cevap: 'Cevap budur.', yakin: 'Gizli not', katki: '' } },
      }),
    );
  });
  await page.goto('/kazu');
  await page.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
  await page.getByRole('button', { name: /Düzeltme turları/ }).click();
  await page.getByLabel('Okunacak bölüm').selectOption({ label: 'Yöntem (3 kelime)' });
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect(page.getByText('Kazu bu metinde işi durduran bir sorun görmedi.')).toBeVisible();
  const giden = istekler[0]?.messages[1]?.content ?? '';
  expect(giden).toContain('Kararlar elle seçildi.');
  expect(giden).toContain('Cevap budur.');
  expect(giden).not.toMatch(/Giriş metni|Gizli not/);
});

test('the declaration on the desk names the sections it knows and keeps the answers', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'kazu.yz.kayit.v1',
      JSON.stringify([
        { no: '1', tarih: '2026-12-20', adim: 'bolum2', model: 'anthropic/claude-haiku-5.5' },
        { no: '2', tarih: '2026-12-21', adim: 'bolum2', model: 'anthropic/claude-haiku-5.5' },
      ]),
    );
    if (localStorage.getItem('kazu.taslak.v1')) return;
    const p = { type: 'paragraph', content: [{ type: 'text', text: 'Kararlar elle seçildi.' }] };
    localStorage.setItem(
      'kazu.taslak.v1',
      JSON.stringify({ tur: 'tez', baslik: 'Deneme', govde: { type: 'doc', content: [p] } }),
    );
  });
  const ac = async () => {
    await page.goto('/kazu');
    await page.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
    await page.getByRole('button', { name: /Teslim öncesi kontrol/ }).click();
  };
  await ac();
  await page.getByLabel(/yorumlarını nasıl doğruladınız/).fill('Her yorumu asıl kaynaktan denetledim.');
  await page.getByLabel(/Hangi bölümler için/).fill('Yöntem');
  await page.getByRole('checkbox', { name: 'Metni ben yazdım.' }).check();
  await expect(page.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
  await expect.poll(() => kayitliMetin(page)).toMatch(/asıl kaynaktan.*"metin":true/);
  await ac();
  await expect(page.getByRole('textbox', { name: 'Beyan taslağı' })).toHaveValue(
    /2 kez, 20 Aralık 2026 ile 21 Aralık 2026 arasında.*Bölüm: Yöntem\.\nDoğrulama: Her yorumu asıl kaynaktan denetledim\.\nMetni ben yazdım\. Çalışmanın sorumluluğu bana aittir\.$/,
  );
});

test('a free model needs its own consent', async ({ page }) => {
  const { istekler } = await kur(page, [{ t: 'son' }], { model: 'deneme/model:free' });
  await page.addInitScript(() =>
    localStorage.setItem('kazu.yz.izin.v1', JSON.stringify({ gonderim: '2026-12-01', ucretsiz: false })),
  );
  await konuAsamasi(page);
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı hangi koşulda ihlal eder?');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect(page.getByRole('button', { name: 'Onaylıyorum, gönder' })).toBeDisabled();
  expect(istekler).toHaveLength(0);
  await page.getByRole('checkbox', { name: /Seçtiğim model ücretsiz/ }).check();
  await page.getByRole('button', { name: 'Onaylıyorum, gönder' }).click();
  await expect.poll(() => istekler.length).toBe(1);
});

const izinVar = (page: Page) =>
  page.addInitScript(() =>
    localStorage.setItem('kazu.yz.izin.v1', JSON.stringify({ gonderim: '2026-12-01', ucretsiz: false })),
  );

test('a text that went out without an answer is in the declaration, and is closed by a later answer', async ({
  page,
}) => {
  const { istekler } = await kur(page, [YORUM, { t: 'son' }], { bekle: 1_500 });
  await izinVar(page);
  await konuAsamasi(page);
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı hangi koşulda ihlal eder?');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect(page.getByText('Kazu okuyor.')).toBeVisible();
  await page.getByRole('button', { name: 'Vazgeç' }).click();
  await expect(page.getByText('Cevap beklenmedi. Metniniz gönderilmiş olduğu için')).toBeVisible();
  expect(istekler).toHaveLength(1);

  const teslim = page.getByRole('button', { name: /Teslim ve benzerlik raporu/ });
  const beyan = page.getByRole('textbox', { name: 'Beyan taslağı' });
  await teslim.click();
  await expect(beyan).toHaveValue(
    /yapay zekâdan yorum istedim[\s\S]*1 kez, [^\n]*Kullanılabilir bir cevap alınmadı\./,
  );
  await expect(beyan).not.toHaveValue(/yorum aldım|Doğrulama:/);

  await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect(page.getByText('Hangi koşulu aradığınız belli değil.')).toBeVisible();
  await teslim.click();
  await expect(beyan).toHaveValue(
    /yorum aldım[\s\S]*: 2 kez, [^\n]*Bu gönderimlerin 1 tanesinden kullanılabilir bir cevap alınmadı\./,
  );
});

test('an answer of which nothing can be shown says so and leaves questions to work with', async ({
  page,
}) => {
  await kur(page, [
    { ...YORUM, metin: 'Bu çalışma jüriye hazırdır.' },
    { ...YORUM, alinti: 'metinde olmayan bir yer' },
    { t: 'is', metin: 'Bu bölüm jüriye hazırdır.' },
    { t: 'son' },
  ]);
  await izinVar(page);
  await konuAsamasi(page);
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı hangi koşulda ihlal eder?');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect(page.getByText('Kazu 2 yorum yazdı, ama gösterilebilecek olan çıkmadı.')).toBeVisible();
  await expect(page.getByText("Kazu'nun sıradaki iş önerisi gösterilmedi.")).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kendinize sorun' })).toBeVisible();
  await expect(page.getByText("Kazu'nun yorumu hazır.")).toHaveCount(0);
  await expect(page.getByText(/jüriye hazırdır|sorun görmedi/)).toHaveCount(0);
});

test('a long number is shown before it goes out, and asked about once', async ({ page }) => {
  const { istekler } = await kur(page, [YORUM, { t: 'son' }]);
  await izinVar(page);
  await konuAsamasi(page);
  await page
    .getByLabel('Araştırma sorunuz')
    .fill('20214567123: Kamera özel hayatı hangi koşulda ihlal eder? Tel: +49 151 23456789');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  const onay = page.getByRole('group', { name: /OpenRouter'a gönderilecek/ });
  await expect(onay).toBeFocused();
  await expect(onay).toContainText('gizlenmeden gönderilir: 20214567123.');
  await expect(onay).toContainText('Tel: [TELEFON-1]');
  expect(istekler).toHaveLength(0);
  await page.getByRole('button', { name: 'Onaylıyorum, gönder' }).click();
  await expect(page.getByText('Hangi koşulu aradığınız belli değil.')).toBeVisible();
  await page.getByRole('button', { name: "Kazu'ya yeniden sor" }).click();
  await expect.poll(() => istekler.length).toBe(2);
  expect(JSON.stringify(istekler)).not.toContain('23456789');
});

test('a word that may name a school is asked about, and one press hides it', async ({ page }) => {
  const { istekler } = await kur(page, [YORUM, { t: 'son' }]);
  await izinVar(page);
  await konuAsamasi(page);
  await page
    .getByLabel('Araştırma sorunuz')
    .fill('Yıldıztepe İlkokulu örneğinde kamera özel hayatı hangi koşulda ihlal eder?');
  const sor = page.getByRole('button', { name: "Kazu'ya sor" });
  await sor.click();
  const onay = page.getByRole('group', { name: /OpenRouter'a gönderilecek/ });
  await expect(onay).toBeFocused();
  const kutu = page.getByRole('checkbox', { name: 'Yıldıztepe İlkokulu, gizle' });
  await expect(kutu).not.toBeChecked();
  expect(istekler).toHaveLength(0);
  await kutu.focus();
  await page.keyboard.press('Space');
  await expect(kutu).toBeChecked();
  await expect(kutu).toBeFocused();
  await expect(onay).toContainText('[KİŞİ-1] örneğinde');
  await page.getByRole('button', { name: 'Onaylıyorum, gönder' }).click();
  await expect(page.getByText('Hangi koşulu aradığınız belli değil.')).toBeVisible();
  // Asked once: the next question goes straight out, with the word still hidden.
  await page.getByRole('button', { name: "Kazu'ya yeniden sor" }).click();
  await expect.poll(() => istekler.length).toBe(2);
  expect(JSON.stringify(istekler)).not.toContain('Yıldıztepe');
});

test('a refused key is explained and the text stays', async ({ page }) => {
  await kur(page, [], { durum: 401 });
  await page.addInitScript(() =>
    localStorage.setItem('kazu.yz.izin.v1', JSON.stringify({ gonderim: '2026-12-01', ucretsiz: false })),
  );
  await konuAsamasi(page);
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı hangi koşulda ihlal eder?');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect(page.getByText('OpenRouter anahtarınızı kabul etmedi.')).toBeVisible();
  await expect(page.getByLabel('Araştırma sorunuz')).toHaveValue(/hangi koşulda/);
});

test('no word of a footnote is previewed or sent, and the preview says so', async ({ page }) => {
  const { istekler } = await kur(page, [{ t: 'son' }]);
  await page.addInitScript(() => {
    localStorage.setItem('kazu.yz.izin.v1', JSON.stringify({ gonderim: '2026-12-01', ucretsiz: false }));
    const t = (text: string) => ({ type: 'text', text });
    // The desk still hands the panel a draft without footnotes, so a typed mark stands in for the one it will give.
    localStorage.setItem(
      'kazu.taslak.v1',
      JSON.stringify({
        tur: 'tez',
        baslik: 'Deneme',
        govde: {
          type: 'doc',
          content: [
            { type: 'heading', attrs: { level: 2 }, content: [t('Yöntem')] },
            {
              type: 'paragraph',
              content: [
                t('Kararlar iki yıldan[dipnot 1] seçildi.'),
                { type: 'dipnot', content: [t('Zürafagiller, s. 12')] },
              ],
            },
          ],
        },
      }),
    );
  });
  await page.goto('/kazu');
  await page.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
  await page.getByRole('button', { name: /Düzeltme turları/ }).click();
  await page.getByText('Gönderilecek metni göster').click();
  await expect(page.getByText('Dipnotlarınızın metni gönderilmez;')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Gönderilecek metin' })).not.toContainText('Zürafagiller');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect.poll(() => istekler.length).toBe(1);
  expect(JSON.stringify(istekler)).toContain('[dipnot 1');
  expect(JSON.stringify(istekler)).not.toContain('Zürafagiller');
});

test('a dropped "no permission needed" sends the student to the institute', async ({ page }) => {
  await kur(page, [{ ...YORUM, metin: 'Bu veri için izin gerekmez.' }, YORUM, { t: 'son' }]);
  await izinVar(page);
  await konuAsamasi(page);
  await page.getByLabel('Araştırma sorunuz').fill('Kamera özel hayatı hangi koşulda ihlal eder?');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect(page.getByText('Hangi koşulu aradığınız belli değil.')).toBeVisible();
  await expect(page.getByText(/enstitünüze ya da ilgili kurula yazılı olarak sorun/)).toBeVisible();
  await expect(page.getByText('Bu veri için izin gerekmez.')).toHaveCount(0);
});

test('the declaration opens for a student who never used Kazu, and other tools stand on their own', async ({
  page,
}) => {
  await konuAsamasi(page);
  await page.getByRole('button', { name: /Teslim ve benzerlik raporu/ }).click();
  await expect(page.getByText('Bu tarayıcıda kayıt bulunamadı.')).toBeVisible();
  const beyan = page.getByRole('textbox', { name: 'Beyan taslağı' });
  await expect(beyan).toHaveCount(0);
  const diger = page.getByLabel('Başka yapay zekâ aracı kullandınız mı?');
  await diger.pressSequentially('DeepL, 3 Kasım 2026, özet çevirisi');
  await expect(diger).toBeFocused();
  await expect(beyan).toHaveValue(
    /^Bu çalışmayı hazırlarken şu yapay zekâ araçlarını kullandım:\n- DeepL, 3 Kasım 2026, özet çevirisi\n/,
  );
  await expect(page.getByRole('checkbox', { name: 'Bana soru ve eleştiri iletildi.' })).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: /Teslim ve benzerlik raporu/ }).click();
  await expect(diger).toHaveValue(/DeepL/);
});

test('broken days in the stored record, rule and answers do not take the page down', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'izin', tarih: 'dün' }));
    localStorage.setItem(
      'kazu.yz.kayit.v1',
      JSON.stringify([{ no: '1', tarih: 'dün', adim: 'konu', model: 'Bu alan bir cümle taşıyor.' }]),
    );
    if (localStorage.getItem('kazu.yol.v1')) return;
    const yorum = { alan: 'konu.soru', alinti: 'hangi koşulda ihlal', tur: 'eksik', metin: 'Koşulu yazın.' };
    localStorage.setItem(
      'kazu.yol.v1',
      JSON.stringify({
        duzey: 'yl',
        yariyil: 2,
        tamam: {},
        durumSoruldu: true,
        isler: {},
        alanlar: { 'konu.soru': 'Kamera özel hayatı hangi koşulda ihlal eder?' },
        yorumlar: { konu: { tarih: 'dün', model: 'x', is: '', elenen: 0, yorumlar: [yorum] } },
      }),
    );
  });
  await page.goto('/kazu/yol');
  await page.getByRole('button', { name: /Tez konusu ve araştırma sorusu/ }).click();
  await expect(page.getByText('Koşulu yazın.')).toBeVisible();
  await page.getByRole('button', { name: /Teslim ve benzerlik raporu/ }).click();
  await expect(page.getByRole('textbox', { name: 'Beyan taslağı' })).toHaveValue(
    /Kullanım tarihi: \[tarihi yazın\]\.[\s\S]*Model: \[modeli yazın\]/,
  );
});
