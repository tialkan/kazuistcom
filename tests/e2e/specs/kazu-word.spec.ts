import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { kayitliMetin as kayitli, kayitliyaYaz } from './_kazu-depo.ts';

/**
 * The thesis written on the /kazu desk leaves it as a Word file with real footnotes and a numbered table of contents
 * that asks nothing on opening; nothing written is lost on the way, not even text this editor does not know.
 */

/** The key of the earlier versions; a draft found there is moved to IndexedDB. */
const ANAHTAR = 'kazu.taslak.v1';
const metin = (page: Page) => page.getByRole('textbox', { name: 'Metin', exact: true });

async function tezBasla(page: Page) {
  await page.goto('/kazu');
  await page.getByRole('radio', { name: 'Tez' }).click();
  await page.getByLabel('Çalışmanın geçici başlığı').fill('Deneme tezi');
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await expect(metin(page)).toBeVisible();
}
/** Puts the cursor into the empty paragraph under a section of the skeleton. */
const bolumeTikla = (page: Page, baslik: string) =>
  page.locator(`.kazu-metin h2:has-text("${baslik}") + p`).click();

/** The parts of a .docx (a zip), read from its central directory. */
function parcalar(zip: Buffer): Map<string, string> {
  const son = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = zip.readUInt32LE(son + 16);
  const out = new Map<string, string>();
  for (let n = zip.readUInt16LE(son + 10); n > 0; n--) {
    const yontem = zip.readUInt16LE(p + 10);
    const boy = zip.readUInt32LE(p + 20);
    const adBoy = zip.readUInt16LE(p + 28);
    const yerel = zip.readUInt32LE(p + 42);
    const ad = zip.toString('utf8', p + 46, p + 46 + adBoy);
    const bas = yerel + 30 + zip.readUInt16LE(yerel + 26) + zip.readUInt16LE(yerel + 28);
    const veri = zip.subarray(bas, bas + boy);
    out.set(ad, (yontem === 8 ? inflateRawSync(veri) : veri).toString('utf8'));
    p += 46 + adBoy + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
  }
  return out;
}

async function indir(page: Page) {
  const bekle = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Word olarak indir' }).click();
  const dosya = await bekle;
  return parcalar(await readFile(await dosya.path()));
}

async function ihlalYok(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual(
    [],
  );
}

test('footnotes are added, edited, undone and deleted with the keyboard, and are saved', async ({ page }) => {
  await tezBasla(page);
  await bolumeTikla(page, 'Giriş');
  await page.keyboard.type('Denetim hakkı sınırlıdır.');
  await page.keyboard.press('ControlOrMeta+Alt+f');
  const not = page.getByRole('textbox', { name: 'Dipnot 1 metni' });
  await expect(not).toBeFocused();
  await page.keyboard.type('Ornek Yazar, ');
  await page.keyboard.press('ControlOrMeta+i');
  await page.keyboard.type('Ornek Eser');
  await page.keyboard.press('ControlOrMeta+i');
  await page.keyboard.type(', s. 4.');
  await expect(not).toContainText('Ornek Yazar, Ornek Eser, s. 4.');
  await expect.poll(() => kayitli(page)).toContain('"type":"dipnot"');
  await expect.poll(() => kayitli(page)).toContain('Ornek Eser');
  await expect(page.locator('.kazu-durum')).toContainText('dipnotlarda 6');
  await ihlalYok(page);

  // Back to the text: the cursor stands after the mark.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('textbox', { name: 'Dipnot 1 metni' })).toBeHidden();
  await page.keyboard.type(' Sonra.');
  await expect(metin(page)).toContainText('sınırlıdır.Dipnot  Sonra.');

  // One Backspace next to a mark only selects it; the second removes it, and undo brings it back.
  for (let i = 0; i < ' Sonra.'.length; i++) await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await expect(page.getByRole('textbox', { name: 'Dipnot 1 metni' })).toContainText('Ornek Yazar');
  await expect(page.locator('.kazu-dipnot-isareti')).toHaveCount(1);
  await page.keyboard.press('Backspace');
  await expect(page.locator('.kazu-dipnot-isareti')).toHaveCount(0);
  await page.getByRole('button', { name: 'Geri al' }).click();
  await expect(page.locator('.kazu-dipnot-isareti')).toHaveCount(1);
  await expect(metin(page)).toBeFocused();

  // The list under the page opens a note; Enter in a note keeps one footnote with two lines.
  await page.getByRole('button', { name: /^1 Ornek Yazar/ }).press('Enter');
  await expect(page.getByRole('textbox', { name: 'Dipnot 1 metni' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.type('ikinci satir');
  await expect
    .poll(() => kayitli(page))
    .toContain('"type":"hardBreak"},{"type":"text","text":"ikinci satir"');
  await expect(page.locator('.kazu-dipnot-isareti')).toHaveCount(1);
  await page.getByRole('button', { name: 'Dipnotu sil' }).click();
  await expect(page.locator('.kazu-dipnot-isareti')).toHaveCount(0);
  await expect.poll(() => kayitli(page)).not.toContain('"type":"dipnot"');
});

test('a copied passage takes its footnote along, with its own id', async ({ page }) => {
  await tezBasla(page);
  await bolumeTikla(page, 'Giriş');
  await page.keyboard.type('Kopyalanacak cümle.');
  await page.getByRole('button', { name: 'Dipnot ekle' }).click();
  await page.keyboard.type('Dipnot metni.');
  await page.getByRole('button', { name: 'Metne dön' }).click();
  await page.keyboard.press('Shift+Home');
  await page.keyboard.press('ControlOrMeta+c');
  await bolumeTikla(page, 'Sonuç');
  await page.keyboard.press('ControlOrMeta+v');
  await expect(page.locator('.kazu-dipnot-isareti')).toHaveCount(2);
  await expect(page.locator('.kazu-notlar li')).toHaveText(['1Dipnot metni.', '2Dipnot metni.']);
  await expect
    .poll(async () => {
      const ids = (await kayitli(page)).match(/"id":"[^"]+"/g) ?? [];
      return ids.length > 0 && ids.length === new Set(ids).size;
    })
    .toBe(true);
});

test('the download is a thesis with footnotes and a complete table of contents that asks nothing', async ({
  page,
}) => {
  await tezBasla(page);
  await bolumeTikla(page, 'Özet');
  await page.keyboard.type('Özet metni.');
  await bolumeTikla(page, 'Giriş');
  await page.keyboard.type('Giriş metni.');
  await page.keyboard.press('ControlOrMeta+Alt+f');
  await page.keyboard.type('Birinci dipnot.');
  await expect.poll(() => kayitli(page)).toContain('Birinci dipnot.');

  const z = await indir(page);
  const belge = z.get('word/document.xml') ?? '';
  expect(z.get('word/footnotes.xml')).toContain('Birinci dipnot.');
  expect(belge).toContain('<w:footnoteReference ');
  expect(z.get('word/settings.xml')).not.toContain('updateFields');
  expect(belge).not.toContain('w:dirty');
  const satirlar = (belge.match(/<w:p>.*?<\/w:p>/gs) ?? []).filter((s) => /w:val="TOC\d"/.test(s));
  // one row per heading of the skeleton, each with its page number
  expect(satirlar).toHaveLength(await page.locator('.kazu-metin h2').count());
  for (const s of satirlar)
    expect(s).toMatch(/PAGEREF [^<]*<\/w:instrText>.*?<w:t[^>]*>([ivx]+|\d+)<\/w:t>/s);
  expect(belge.match(/<w:sectPr>/g)).toHaveLength(3);
  await expect(page.getByRole('status').filter({ hasText: 'tahminidir' })).toBeVisible();
  await ihlalYok(page);
});

test('an older draft opens with ids and keeps its text; unknown content is never overwritten', async ({
  page,
}) => {
  const eski = {
    tur: 'tez',
    baslik: 'Eski taslak',
    govde: {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Eski metin.' }] }],
    },
  };
  await page.addInitScript(
    ({ k, v }) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v);
    },
    { k: ANAHTAR, v: JSON.stringify(eski) },
  );
  await page.goto('/kazu');
  await page.getByRole('button', { name: /Kaldığınız yerden devam edin/ }).click();
  await expect(metin(page)).toContainText('Eski metin.');
  await expect.poll(() => kayitli(page)).toMatch(/"id":"k1-/);

  const yeni = JSON.stringify({
    ...eski,
    govde: { type: 'doc', content: [{ type: 'table', content: [] }, ...eski.govde.content] },
  });
  await kayitliyaYaz(page, yeni);
  await page.goto('/kazu');
  await page.getByRole('button', { name: /Kaldığınız yerden devam edin/ }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'tablo' })).toBeVisible();
  await expect(metin(page)).toBeHidden();
  await page.waitForTimeout(1_500); // longer than the autosave delay
  expect(await kayitli(page)).toBe(yeni);
  await ihlalYok(page);
});

/** Needs KAZUIST_KAZU_HESAP=1 on the server, like kazu-hesap.spec.ts. */
test('two devices open an account draft from before paragraph ids and neither is asked to choose', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(90_000);
  const origin = new URL(baseURL ?? 'http://localhost:3300').origin;
  const hesap = {
    email: `kalite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.invalid`,
    password: `kalite-${Math.random().toString(36).slice(2)}-Parola1`,
  };
  const oturum = async (p: Page, uc: 'sign-up' | 'sign-in') => {
    const r = await p.request.post(`/api/auth/${uc}/email`, {
      headers: { origin, 'x-real-ip': `198.51.100.${Math.floor(Math.random() * 250) + 1}` },
      data: { ...hesap, ...(uc === 'sign-up' ? { name: 'Kalite Deneme' } : {}) },
    });
    expect(r.status(), await r.text()).toBe(200);
  };
  await oturum(page, 'sign-up');
  const govde = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Eski metin.' }] }],
  };
  // As the desk before paragraph ids stored it: the panel's (still empty) work next to the text.
  const calisma = {
    iddia: { sorun: '', cevap: '', yakin: '', katki: '' },
    kaynaklar: [],
    vakalar: [],
    itiraz: '',
    cevap: '',
    tur: 1,
    isaret: {},
    yorumlar: {},
  };
  const kur = await page.request.post('/api/v1/kazu-documents', {
    headers: { origin },
    data: { kind: 'taslak', title: 'Eski taslak', body: { tur: 'tez', calisma, govde } },
  });
  expect(kur.status(), await kur.text()).toBe(201);

  const ikinci = await (await browser.newContext({ baseURL, locale: 'tr-TR' })).newPage();
  await oturum(ikinci, 'sign-in');
  for (const p of [page, ikinci]) {
    await p.goto('/kazu');
    await p.getByRole('button', { name: 'Hesabımdaki çalışmayı aç' }).click();
    await p.getByRole('button', { name: /Eski taslak/ }).click();
    await expect(metin(p)).toContainText('Eski metin.');
    await expect(p.getByText('Hesabınıza kaydedildi.')).toBeVisible();
  }
  // Opening gave every block an id here, which is no change of the text: nothing is sent.
  await page.waitForTimeout(7_000); // longer than the account save delay
  expect(JSON.stringify(await (await page.request.get('/api/v1/kazu-documents')).json())).toContain(
    '"version":1',
  );
  const soru = (p: Page) =>
    p.getByRole('alert').filter({ hasText: 'başka bir sekmede ya da cihazda da değişti' });

  await metin(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(' Yeni cümle.');
  await expect
    .poll(async () => JSON.stringify(await (await page.request.get('/api/v1/kazu-documents')).json()), {
      timeout: 15_000,
    })
    .toContain('"version":2');

  await ikinci.reload();
  await ikinci.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
  await expect(metin(ikinci)).toContainText('Yeni cümle.');
  for (const p of [page, ikinci]) await expect(soru(p)).toBeHidden();
  await ikinci.context().close();
});
