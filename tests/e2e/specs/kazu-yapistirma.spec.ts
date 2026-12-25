import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';
import { parcalar } from './_docx.ts';
import {
  basliklar,
  dipnotMetinleri,
  DOKUMANLAR,
  dugumler,
  isaretliler,
  kayitliBelge,
  LIBRE,
  WORD,
  WORD_SADE,
  yapistir,
  yazi,
} from './_pano.ts';

/**
 * What a paste from Word, Google Docs or LibreOffice becomes on the /kazu desk: footnotes stay footnotes, headings
 * keep their level, what was deleted or said in a comment stays out, and everything that cannot come along is named
 * and counted. The clipboard contents are made by hand or cut from an export; see _pano.ts.
 */
const metin = (page: Page) => page.getByRole('textbox', { name: 'Metin', exact: true });
/** What the desk says after a paste. */
const not = (page: Page) => page.locator('.kazu-word');

/** A thesis draft with the cursor in the empty paragraph under "Giriş". */
async function yeni(page: Page) {
  await page.goto('/kazu');
  await page.getByRole('radio', { name: 'Tez' }).click();
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await page.locator('.kazu-metin h2:has-text("Giriş") + p').click();
}
const govdeYazisi = (d: Parameters<typeof yazi>[0]) =>
  dugumler(d)
    .filter((x) => x.type === 'paragraph' || x.type === 'heading')
    .map((x) => yazi(x))
    .join('\n');

test('from Word, footnotes become footnotes and headings keep their level', async ({ page }) => {
  await yeni(page);
  await yapistir(page, WORD);
  const b = await kayitliBelge(page, 'Kaplumbağaoğlu');

  expect(basliklar(b)).toEqual(
    expect.arrayContaining([
      '2:BİRİNCİ BÖLÜM',
      '3:1.1. Kavram',
      '3:Özel stilli başlık',
      '4:A. Tanım',
      '5:1. Öğretide',
      '6:a) İlk görüş',
      '6:Altıncı düzey',
    ]),
  );
  expect(dipnotMetinleri(b)).toEqual([
    'Zürafagiller, Uydurma Eser, s. 1.\nİkinci paragraf.',
    'Kaplumbağaoğlu, s. 2a.',
    'Sondaki not.',
  ]);
  const govde = govdeYazisi(b);
  expect(govde).not.toMatch(/\[\d\]|\[i\]|Zürafagiller|Kaplumbağaoğlu|Sondaki not/);
  expect(govde).not.toContain('SİLİNEN');
  expect(govde).not.toMatch(/Kaynağı neden yok|AD1/);
  expect(govde).toContain('Kalan EKLENEN ifade.');
  expect(govde).toContain('Yorumlu cümle.');
  expect(isaretliler(b, 'superscript')).toEqual(['6', 'a']);
  expect(isaretliler(b, 'subscript')).toEqual(['2']);
  expect(isaretliler(b, 'strike')).toEqual([]);
  // The footnote's own formatting stays with it.
  expect(isaretliler(b, 'italic')).toEqual(expect.arrayContaining(['cümle', 'Uydurma Eser']));
});

test('what cannot come along is named and counted', async ({ page }) => {
  await yeni(page);
  await yapistir(page, WORD);
  await expect(not(page)).toContainText('1 tablo (hücrelerdeki yazı düz metin olarak geldi)');
  await expect(not(page)).toContainText('1 görsel, 1 formül');
  await expect(not(page)).toContainText('1 yorum alınmadı');
  await expect(not(page)).toContainText('silinmiş 2 ifade alınmadı');
  await expect(not(page)).toContainText('1 liste maddesi düz paragraf olarak geldi');
  await expect(not(page)).toContainText('1 son not dipnota çevrildi');
  await expect(not(page)).toContainText('1 başlık beşinci düzeye alındı');
});

test('footnotes are read from their links when the Word styles are gone', async ({ page }) => {
  await yeni(page);
  await yapistir(page, WORD_SADE);
  const b = await kayitliBelge(page, 'Faiz indirilebilir.');
  expect(dipnotMetinleri(b)).toEqual(['Zürafagiller, s. 3.']);
  expect(govdeYazisi(b)).not.toMatch(/\[1\]|Zürafagiller/);
  expect(dugumler(b).filter((x) => x.type === 'horizontalRule')).toEqual([]);
});

test('a footnote inside deleted text goes with it', async ({ page }) => {
  await yeni(page);
  await yapistir(
    page,
    WORD_SADE.replace('Faiz indirilebilir.', 'Faiz indirilebilir.<del cite="mailto:d">Eski söz.').replace(
      '</a></p>',
      '</a></del></p>',
    ),
  );
  const b = await kayitliBelge(page, 'Faiz indirilebilir.');
  expect(dipnotMetinleri(b)).toEqual([]);
  expect(govdeYazisi(b)).not.toMatch(/Eski söz|Zürafagiller|\[1\]/);
  await expect(not(page)).toContainText('silinmiş 1 ifade alınmadı');
});

test('a footnote with a raised letter opens in the note box and keeps it when edited', async ({ page }) => {
  await yeni(page);
  await yapistir(page, WORD);
  await kayitliBelge(page, 'Kaplumbağaoğlu');
  await page.locator('.kazu-metin .kazu-dipnot-isareti').nth(1).click();
  const kutu = page.getByRole('textbox', { name: /^Dipnot 2/ });
  await expect(kutu).toContainText('Kaplumbağaoğlu');
  await kutu.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Ek.');
  const b = await kayitliBelge(page, ' Ek.');
  expect(dipnotMetinleri(b)[1]).toBe('Kaplumbağaoğlu, s. 2a. Ek.');
  expect(isaretliler(b, 'superscript')).toEqual(['6', 'a']);
});

test('a footnote whose text is not on the clipboard arrives empty, and that is said', async ({ page }) => {
  await yeni(page);
  await yapistir(page, WORD_SADE.slice(0, WORD_SADE.indexOf('<div>')));
  const b = await kayitliBelge(page, 'Faiz indirilebilir.');
  expect(dipnotMetinleri(b)).toEqual(['']);
  await expect(not(page)).toContainText('1 dipnotun metni panoda yoktu');
});

test('from LibreOffice, footnotes and headings stay, and the unmarked deletions are warned about', async ({
  page,
}) => {
  await yeni(page);
  await yapistir(page, LIBRE);
  const b = await kayitliBelge(page, 'Uydurma Eser');
  expect(basliklar(b)).toEqual(
    expect.arrayContaining([
      '2:BİRİNCİ BÖLÜM',
      '3:I. Kavram',
      '4:A. Tanım',
      '5:1. Öğretide',
      '6:a) İlk görüş',
    ]),
  );
  expect(dipnotMetinleri(b)).toHaveLength(2);
  expect(dipnotMetinleri(b)[0]).toBe('Uydurma Yazar, Uydurma Eser (Ankara, 2020), 1.');
  expect(govdeYazisi(b)).not.toMatch(/Uydurma Yazar|Kaynağı neden/);
  expect(isaretliler(b, 'superscript')).toEqual([]);
  await expect(not(page)).toContainText('1 yorum alınmadı');
  await expect(not(page)).toContainText('1 tablo');
  await expect(not(page)).toContainText('LibreOffice');
});

test('from Google Docs, headings, bold, superscript, lists and footnotes arrive', async ({ page }) => {
  await yeni(page);
  await yapistir(page, DOKUMANLAR);
  const b = await kayitliBelge(page, 'madde');
  expect(basliklar(b)).toEqual(expect.arrayContaining(['2:Bölüm', '3:Alt bölüm']));
  expect(dipnotMetinleri(b)).toEqual(['Zürafagiller, s. 4.']);
  expect(isaretliler(b, 'bold')).toEqual([' kalın']);
  expect(isaretliler(b, 'superscript')).toEqual(['6']);
  expect(dugumler(b).filter((x) => x.type === 'bulletList')).toHaveLength(1);
  expect(govdeYazisi(b)).not.toMatch(/\[1\]|\[a\]|Kaynağı neden/);
  await expect(not(page)).toContainText('1 yorum alınmadı');
});

test('a plain web page is taken as it is', async ({ page }) => {
  await yeni(page);
  await yapistir(page, '<h2>Ara başlık</h2><p>Bir <del>eski</del> söz.</p>');
  const b = await kayitliBelge(page, 'Ara başlık');
  expect(basliklar(b)).toContain('3:Ara başlık');
  // A struck word on a web page is text, not a tracked change.
  expect(isaretliler(b, 'strike')).toEqual(['eski']);
  await expect(not(page)).toHaveCount(0);
});

test('what the desk copied comes back unchanged', async ({ page }) => {
  await yeni(page);
  await yapistir(
    page,
    '<h2 data-id="k1" data-pm-slice="0 0 []">Bir</h2><h4 data-id="k2">Üç</h4><p data-id="k3">x<sup>2</sup>' +
      '<span data-id="k4" data-dipnot="">Kendi notum</span></p>',
  );
  const b = await kayitliBelge(page, 'Kendi notum');
  expect(basliklar(b)).toEqual(expect.arrayContaining(['2:Bir', '4:Üç']));
  expect(dipnotMetinleri(b)).toEqual(['Kendi notum']);
  expect(isaretliler(b, 'superscript')).toEqual(['2']);
});

test('another ProseMirror editor is not taken for the desk', async ({ page }) => {
  await yeni(page);
  await yapistir(
    page,
    '<h1 data-pm-slice="0 0 []">Başka düzenleyici</h1><p>metin</p><table><tr><td>hücre</td></tr></table>' +
      '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">',
  );
  const b = await kayitliBelge(page, 'hücre');
  expect(basliklar(b)).toContain('2:Başka düzenleyici');
  await expect(not(page)).toContainText('1 tablo (hücrelerdeki yazı düz metin olarak geldi), 1 görsel');
});

test('the pasted footnotes and marks leave as Word footnotes and heading styles', async ({ page }) => {
  await yeni(page);
  await yapistir(page, WORD);
  await kayitliBelge(page, 'Kaplumbağaoğlu');
  const bekle = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Word olarak indir' }).click();
  const p = parcalar(await readFile(await (await bekle).path()));
  const belge = p.get('word/document.xml') ?? '';
  const dipnot = p.get('word/footnotes.xml') ?? '';
  expect(belge.match(/<w:footnoteReference /g)).toHaveLength(3);
  expect(dipnot).toContain('Zürafagiller');
  expect(belge).not.toContain('Zürafagiller');
  expect(belge).toContain('<w:vertAlign w:val="superscript"/>');
  expect(belge).toContain('<w:vertAlign w:val="subscript"/>');
  expect(dipnot).toContain('<w:vertAlign w:val="superscript"/>');
  for (const n of [1, 2, 3, 4, 5]) expect(belge).toContain(`<w:pStyle w:val="Heading${n}"/>`);
});

test('no word of a pasted footnote goes to the model', async ({ page }) => {
  const istekler: string[] = [];
  await page.addInitScript(() => {
    localStorage.setItem('kazu.yz.kural.v1', JSON.stringify({ cevap: 'izin', tarih: '2026-12-01' }));
    localStorage.setItem('kazu.yz.izin.v1', JSON.stringify({ gonderim: '2026-12-01', ucretsiz: false }));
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
  await page.route('https://openrouter.ai/api/v1/chat/completions', async (route) => {
    istekler.push(route.request().postData() ?? '');
    await route.fulfill({
      status: 200,
      headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*' },
      body: `data: ${JSON.stringify({ choices: [{ delta: { content: '{"t":"son"}' } }] })}\n\ndata: [DONE]\n\n`,
    });
  });
  await yeni(page);
  await yapistir(page, WORD);
  await kayitliBelge(page, 'Kaplumbağaoğlu');
  await page.getByRole('button', { name: /Düzeltme turları/ }).click();
  const bolum = page.getByLabel('Okunacak bölüm');
  const deger = await bolum.locator('option', { hasText: /^BİRİNCİ BÖLÜM/ }).getAttribute('value');
  await bolum.selectOption(deger);
  // The preview shows what is sent, raised and lowered figures behind their signs.
  await page.getByText('Gönderilecek metni göster').click();
  const onizleme = page.getByRole('group', { name: 'Gönderilecek metin' });
  await expect(onizleme).toContainText('Deney 10^6 çevrim sürdü ve H_2O ölçüldü.');
  await page.getByRole('button', { name: "Kazu'ya sor" }).click();
  await expect.poll(() => istekler.length).toBe(1);
  const giden = istekler.join('');
  expect(giden).toContain('[dipnot 1]');
  expect(giden).toContain('Deney 10^6 çevrim sürdü ve H_2O ölçüldü.');
  expect(giden).not.toMatch(/Zürafagiller|Kaplumbağaoğlu|Uydurma Eser|Sondaki not|SİLİNEN|Kaynağı neden/);
});

test('a hostile clipboard runs nothing and keeps no script address', async ({ page }) => {
  const disari: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('kotu.invalid')) disari.push(r.url());
  });
  await yeni(page);
  await yapistir(
    page,
    '<img src="https://kotu.invalid/a.png" onerror="window.__kotu=1"><script>window.__kotu=2</script>' +
      '<style>@import url(https://kotu.invalid/a.css);</style><svg onload="window.__kotu=3"></svg>' +
      '<p class=MsoNormal onclick="window.__kotu=4">önce <a href="javascript:window.__kotu=5">bağ</a>' +
      '<a href="#_ftn1">[1]</a></p><div id=ftn1><p><a href="#_ftnref1">[1]</a> not ' +
      '<img src="https://kotu.invalid/b.png" onerror="window.__kotu=6"><iframe src="https://kotu.invalid/c"></iframe>' +
      '<a href="javascript:window.__kotu=7">tıkla</a></p></div>',
  );
  const b = await kayitliBelge(page, 'tıkla');
  expect(JSON.stringify(b)).not.toContain('javascript:');
  expect(dipnotMetinleri(b)).toEqual(['not tıkla']);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as { __kotu?: number }).__kotu)).toBeUndefined();
  expect(disari).toEqual([]);
});

test('a Word file given to the backup button says where its text goes', async ({ page }) => {
  await page.goto('/kazu');
  await expect(page.getByRole('button', { name: 'Yazmaya başla' })).toBeEnabled();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'tez.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: Buffer.from('PK\u0003\u0004'),
  });
  await expect(page.getByText("Word'den kopyalayıp masaya yapıştırın")).toBeVisible();
});

for (const width of WIDTHS)
  test(`the notice after a paste fits at ${width} px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 800 });
    await yeni(page);
    await yapistir(page, WORD);
    await expect(not(page)).toContainText('alınmadı');
    await axeGate(page, info, `desk after a Word paste at ${width}`);
    await info.attach(`paste ${width}.png`, { body: await page.screenshot(), contentType: 'image/png' });
    await expect(metin(page)).toBeVisible();
  });
