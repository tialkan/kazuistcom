import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { bitenlereDek, bitenleriSec, haritayiCikar, kazuyuAc, kurHazir, kurulum } from './_kazu-yol.ts';

/**
 * The first five minutes of a beginner (roadmap package 1.8): what the server prints without scripts, one question at
 * the start, the desk on a phone with the keyboard open, 44 px targets and the toolbar keyboard pattern.
 */

const TELEFON = { width: 375, height: 667 };
/**
 * Assumed height of the on-screen keyboard with its suggestion row. Desktop Chrome opens no keyboard, so the tests
 * shrink the viewport by this much, which is what `interactive-widget=resizes-content` does on a phone. The number is
 * not measured on a device; it is chosen larger than the 260 px usually given for a 375x667 iPhone.
 */
const KLAVYE = 300;
const EN_AZ_SATIR = 5;
const HEDEF = 44;
const BASLIK = 'Kira uyarlaması';
const CUMLE = 'Kiracının bilgilendirilmesi tek başına yeterli değildir, zamanı ve içeriği de önem taşır. ';

const metin = (p: Page) => p.getByRole('textbox', { name: 'Metin', exact: true });
const cubuk = (p: Page) => p.getByRole('toolbar', { name: 'Biçim araçları' });
const panel = (p: Page) => p.getByRole('complementary', { name: 'Kazu' });

async function masa(p: Page) {
  await p.goto('/kazu');
  await p.getByLabel('Çalışmanın geçici başlığı').fill(BASLIK);
  await p.getByRole('button', { name: 'Yazmaya başla' }).click();
  await expect(metin(p)).toBeVisible();
}
async function uzunMetin(p: Page) {
  await metin(p).locator('p').first().click();
  await p.keyboard.insertText(CUMLE.repeat(12));
}

/** Lines of the draft a reader can see: both edges of the line are on the screen with nothing drawn over them. */
const gorunenSatir = (p: Page) =>
  p.evaluate(() => {
    const kok = document.querySelector('.kazu-metin');
    if (!kok) return 0;
    const satirlar = new Set<number>();
    const gez = document.createTreeWalker(kok, NodeFilter.SHOW_TEXT);
    while (gez.nextNode()) {
      const r = document.createRange();
      r.selectNodeContents(gez.currentNode);
      for (const k of r.getClientRects()) {
        if (k.width < 2) continue;
        const uclar = [k.top + 1, k.bottom - 1].map((y) => document.elementFromPoint(k.left + 2, y));
        if (uclar.every((e) => e && kok.contains(e))) satirlar.add(Math.round(k.top));
      }
    }
    return satirlar.size;
  });

/** Visible buttons, button-like links and form fields of /kazu smaller than the target, by name. */
const kucukler = (p: Page) =>
  p.evaluate((en) => {
    const secici =
      '.kazu button, .kazu summary, .kazu select, .kazu textarea, .kazu a.kazu-ikincil, .kazu a.kazu-birincil, ' +
      '.kazu a.kazu-marka, .kazu a.kazu-ust__bag, .kazu label:has(input), .kazu input:not([type=radio], [type=checkbox], [type=file])';
    return [...document.querySelectorAll<HTMLElement>(secici)].flatMap((e) => {
      const k = e.getBoundingClientRect();
      if (!k.width || getComputedStyle(e).visibility === 'hidden') return [];
      return k.width < en - 0.5 || k.height < en - 0.5
        ? [
            `${e.tagName} "${(e.textContent ?? '').slice(0, 40)}" ${k.width.toFixed(1)}x${k.height.toFixed(1)}`,
          ]
        : [];
    });
  }, HEDEF);

async function axe(p: Page) {
  const { violations } = await new AxeBuilder({ page: p })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return violations.map((v) => `${v.impact} ${v.id}: ${v.nodes[0]?.target.join(' ')}`);
}

const sayfa = async (b: Browser, baseURL: string | undefined, secenek = {}) =>
  (await b.newContext({ baseURL, locale: 'tr-TR', ...secenek })).newPage();

test.describe('before any script runs', () => {
  for (const [yol, baslik] of [
    ['/kazu', 'Ne yazıyoruz?'],
    ['/kazu/yol', 'Tez yol haritam'],
  ] as const)
    test(`${yol} has one h1 and at least 120 words of its own`, async ({ browser, baseURL }) => {
      const p = await sayfa(browser, baseURL, { javaScriptEnabled: false });
      await p.goto(yol);
      await expect(p.locator('h1')).toHaveCount(1);
      await expect(p.locator('h1')).toHaveText(baslik);
      // Only .kazu counts: the shell's footer alone would pass the limit.
      const kelime = (await p.locator('.kazu').innerText()).split(/\s+/).filter((k) => /\p{L}/u.test(k));
      expect(kelime.length).toBeGreaterThanOrEqual(120);
      await p.context().close();
    });

  test('the title of the server stays when the scripts take over', async ({ page }) => {
    const hatalar: string[] = [];
    page.on('pageerror', (e) => hatalar.push(e.message));
    page.on('console', (m) => (m.type() === 'error' ? hatalar.push(m.text()) : null));
    for (const yol of ['/kazu', '/kazu/yol']) {
      const ilk = /<h1[^>]*>([^<]+)</.exec(await (await page.request.get(yol)).text())?.[1];
      await page.goto(yol);
      await expect(page.getByRole('button', { name: /Yazmaya başla|Evet, konum belli/ })).toBeEnabled();
      await expect(page.locator('h1')).toHaveText(ilk ?? 'none');
    }
    expect(hatalar).toEqual([]);
  });
});

test('the home page opens the journey it speaks of with one click', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Yol haritanızı görün' }).click();
  await expect(page).toHaveURL(/\/kazu\/yol$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the home page opens the product with one click', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Yazım masasını açın' }).click();
  await expect(page).toHaveURL(/\/kazu$/);
  await expect(page.locator('h1')).toHaveText('Ne yazıyoruz?');
});

test('the start asks one question and offers one primary action that follows from the answer', async ({
  page,
}) => {
  await page.setViewportSize(TELEFON);
  await page.goto('/kazu');
  const birincil = page.locator('.kazu-birincil:visible');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.getByRole('radiogroup')).toHaveCount(1);
  await expect(page.getByRole('radio', { name: 'Tez' })).toBeChecked();
  await expect(birincil).toHaveText(['Tez yol haritamı aç']);
  await expect(birincil).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('radio', { name: 'Tez' })).toBeEnabled();
  await page.getByRole('radio', { name: 'Tez' }).press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Makale' })).toBeChecked();
  await expect(birincil).toHaveText(['Yazmaya başla']);
  await masa(page);
  await expect(page.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
  await page.goto('/kazu');
  await expect(birincil).toHaveText(['Kaldığınız yerden devam edin']);
  await expect(birincil).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.kazu-giris__yol')).toContainText(BASLIK);
});

test.describe('the desk on a phone', () => {
  test.use({ viewport: TELEFON, hasTouch: true });

  test('at least five lines of the draft stay visible with the keyboard open', async ({ page }) => {
    await masa(page);
    await uzunMetin(page);
    await page.setViewportSize({ ...TELEFON, height: TELEFON.height - KLAVYE });
    await expect.poll(() => gorunenSatir(page)).toBeGreaterThanOrEqual(EN_AZ_SATIR);
    // The line being written is one of them.
    await page.keyboard.insertText('SONSATIR');
    const imlecGorunur = () =>
      page.evaluate(() => {
        const k = getSelection()?.getRangeAt(0).getBoundingClientRect();
        const s = document.querySelector('.kazu-sayfa')?.getBoundingClientRect();
        return !!k && !!s && k.height > 0 && k.top >= s.top && k.bottom <= Math.min(s.bottom, innerHeight);
      });
    await expect.poll(imlecGorunur).toBe(true);
    expect(await gorunenSatir(page)).toBeGreaterThanOrEqual(EN_AZ_SATIR);
  });

  test('a browser that keeps its page size under the keyboard gets the visible height', async ({ page }) => {
    await masa(page);
    const yukseklik = () => page.locator('.kazu-masa').evaluate((e) => e.getBoundingClientRect().height);
    const gorunen = (height: number, scale: number) =>
      page.evaluate(
        ([h, s]) => {
          const v = window.visualViewport as VisualViewport;
          Object.defineProperty(v, 'height', { value: h, configurable: true });
          Object.defineProperty(v, 'scale', { value: s, configurable: true });
          v.dispatchEvent(new Event('resize'));
        },
        [height, scale],
      );
    const acik = TELEFON.height - KLAVYE;
    await gorunen(acik, 1);
    await expect.poll(yukseklik).toBe(acik);
    // Pinch zoom makes the visible part smaller too, and must not shrink the desk.
    await gorunen(TELEFON.height / 2, 2);
    await expect.poll(yukseklik).toBe(TELEFON.height);
  });

  test('the panel lies under the text, gives way to the keyboard and comes back when asked for', async ({
    page,
  }) => {
    await masa(page);
    await kazuyuAc(page);
    await uzunMetin(page);
    await expect(panel(page)).toBeVisible();
    const alt = await page.locator('.kazu-sayfa').boundingBox();
    const kutu = await panel(page).boundingBox();
    expect((alt?.y ?? 0) + (alt?.height ?? 0)).toBeLessThanOrEqual((kutu?.y ?? 0) + 0.5);
    expect((kutu?.y ?? 0) + (kutu?.height ?? 0)).toBeLessThanOrEqual(TELEFON.height + 0.5);
    expect(await gorunenSatir(page)).toBeGreaterThanOrEqual(EN_AZ_SATIR);
    await page.setViewportSize({ ...TELEFON, height: TELEFON.height - KLAVYE });
    await expect(panel(page)).toBeHidden();
    // Asking for the panel puts the keyboard away.
    await page.getByRole('button', { name: "Kazu'yu aç" }).click();
    await expect(metin(page)).not.toBeFocused();
    await page.setViewportSize(TELEFON);
    await expect(panel(page)).toBeVisible();
  });

  test('the cursor starts in a section to be written now, and every hint takes one line', async ({
    page,
  }) => {
    await masa(page);
    await expect(metin(page)).toBeFocused();
    const bolum = await page.evaluate(() => {
      const n = getSelection()?.anchorNode;
      const p = (n instanceof Element ? n : n?.parentElement)?.closest('p');
      return { baslik: p?.previousElementSibling?.textContent, ipucu: p?.getAttribute('data-placeholder') };
    });
    expect(bolum.baslik).not.toMatch(/^(Özet|Giriş|Sonuç|Kaynakça)/);
    expect(bolum.ipucu).toBe('Yazmaya buradan başlayın.');
    await expect(page.locator('.kazu-metin p[data-placeholder="Özet en son yazılır."]')).toHaveCount(1);
    // Nothing is written yet, so nothing asks for a backup.
    await expect(page.getByRole('button', { name: 'Yedeği indir' })).toHaveCount(0);
    const satirlar = await page.locator('.kazu-metin p.is-empty').evaluateAll((l) =>
      l.map((e) => {
        const y = e.appendChild(document.createElement('span'));
        y.textContent = e.getAttribute('data-placeholder');
        y.style.whiteSpace = 'nowrap';
        const en = y.getBoundingClientRect().width;
        y.remove();
        return { en, boy: e.clientWidth };
      }),
    );
    expect(satirlar.length).toBeGreaterThan(2);
    for (const { en, boy } of satirlar) expect(en).toBeLessThanOrEqual(boy);
  });

  test('the title of the work and the save state are readable in the top bar', async ({ page }) => {
    await masa(page);
    const baslik = page.getByRole('textbox', { name: 'Çalışmanın geçici başlığı' });
    await expect(baslik).toHaveValue(BASLIK);
    const { genis, sigar } = await baslik.evaluate((e) => ({
      genis: e.clientWidth,
      sigar: e.scrollWidth <= e.clientWidth,
    }));
    expect(genis).toBeGreaterThanOrEqual(150);
    expect(sigar).toBe(true);
    const durum = page.locator('.kazu-durum');
    await expect(durum).toBeVisible();
    await expect(durum).toContainText('Bu cihazda kaydedildi');
    expect(await durum.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  });

  test('when the storage is full the open panel makes room for the warning', async ({ page }) => {
    await page.addInitScript(() => {
      const yaz = IDBObjectStore.prototype.put;
      const doluysa = () => {
        if ((window as { dolu?: boolean }).dolu) throw new DOMException('full', 'QuotaExceededError');
      };
      IDBObjectStore.prototype.put = function (...a: Parameters<typeof yaz>) {
        doluysa();
        return yaz.apply(this, a);
      };
      const sakla = Storage.prototype.setItem;
      Storage.prototype.setItem = function (...a: Parameters<typeof sakla>) {
        doluysa();
        sakla.apply(this, a);
      };
    });
    await masa(page);
    await kazuyuAc(page);
    await page.evaluate(() => {
      (window as { dolu?: boolean }).dolu = true;
    });
    await page.getByRole('textbox', { name: 'Çalışmanın geçici başlığı' }).fill('Kira uyarlaması 2');
    const uyari = page.getByRole('alert').filter({ hasText: 'Tarayıcıda yer kalmadı' });
    await expect(uyari).toBeInViewport({ ratio: 1 });
    await expect(uyari.getByRole('button', { name: 'Yedeği indir' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: "Kazu'yu kapat" })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(panel(page)).toBeHidden();
  });
});

for (const width of [375, 768, 1440])
  test(`targets of 44 px and no axe finding at ${width} px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    const bak = async (yer: string) => {
      expect(await kucukler(page), `${yer}, ${width} px: small targets`).toEqual([]);
      expect(await axe(page), `${yer}, ${width} px: axe`).toEqual([]);
      const tasma = await page.evaluate(() => {
        const k = document.querySelector('.kazu');
        return k ? k.scrollWidth - k.clientWidth : 0;
      });
      expect(tasma, `${yer}, ${width} px: overflow`).toBeLessThanOrEqual(0);
    };
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Yazım masasını açın' })).toBeVisible();
    expect(await axe(page), `home, ${width} px: axe`).toEqual([]);
    await page.goto('/kazu');
    await expect(page.getByRole('button', { name: 'Yazmaya başla' })).toBeEnabled();
    await bak('start');
    await masa(page);
    for (const adim of await panel(page).getByRole('list', { name: 'Adımlar' }).getByRole('button').all()) {
      await adim.click();
      await bak(`panel step ${await adim.innerText()}`);
    }
    await page.goto('/kazu');
    await expect(page.getByRole('button', { name: 'Kaldığınız yerden devam edin' })).toBeVisible();
    await bak('start with a draft');
    await page.goto('/kazu/yol');
    await kurHazir(page);
    await bak('journey setup, first question');
    await bitenlereDek(page, { yariyil: 3 });
    await bak('journey setup, finished stages');
    await bitenleriSec(page);
    await bak('journey setup, summary');
    await haritayiCikar(page);
    await expect(page.getByRole('region', { name: 'Şimdi' })).toBeVisible();
    await bak('journey');
  });

test('the editor is not downloaded for the start screen, and a failed download changes nothing', async ({
  page,
  context,
}) => {
  const editorlu: string[] = [];
  const bakilan: Promise<void>[] = [];
  page.on('response', (r) => {
    if (!r.url().endsWith('.js')) return;
    bakilan.push(
      r.text().then(
        (t) => void (/ProseMirror/.test(t) && editorlu.push(r.url())),
        () => {},
      ),
    );
  });
  for (const yol of ['/kazu', '/kazu/yol']) {
    await page.goto(yol, { waitUntil: 'networkidle' });
    await expect(page.getByRole('button', { name: /Yazmaya başla|Evet, konum belli/ })).toBeEnabled();
    await Promise.all(bakilan);
    expect(editorlu, yol).toEqual([]);
  }

  await page.goto('/kazu');
  const basla = page.getByRole('button', { name: 'Yazmaya başla' });
  await expect(basla).toBeEnabled();
  await context.setOffline(true);
  await page.getByLabel('Çalışmanın geçici başlığı').fill(BASLIK);
  await basla.click();
  await expect(page.getByRole('status').filter({ hasText: 'Masa yüklenemedi.' })).toBeInViewport();
  await context.setOffline(false);
  await basla.click();
  await expect(metin(page)).toBeFocused();
  await expect(page.getByRole('textbox', { name: 'Çalışmanın geçici başlığı' })).toHaveValue(BASLIK);
});

test('the shell under the writing pages is out of reach, and back on the next page', async ({ page }) => {
  const kabuk = page.locator('.kabuk-ust, .kabuk-alt, .kz-atla');
  for (const yol of ['/kazu', '/kazu/yol']) {
    await page.goto(yol);
    await expect(kabuk).toHaveCount(3);
    for (const k of await kabuk.all()) await expect(k).toBeHidden();
  }
  await page.goto('/fiyatlar');
  await page
    .getByRole('navigation', { name: 'Modüller' })
    .getByRole('link', { name: 'Yazım masası' })
    .click();
  await expect(page.locator('h1')).toHaveText('Ne yazıyoruz?');
  await page.goBack();
  await expect(page.locator('.kabuk-ust')).toBeVisible();
});

test('setting up the journey leads on to the next job without a reload', async ({ page }) => {
  await page.goto('/kazu/yol');
  await kurulum(page);
  await expect(page.getByRole('heading', { name: 'Şimdi', exact: true })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Şimdi' })).toBeVisible();
  await expect(page.locator('h1')).toHaveText('Tez yol haritam');
});

test('with the panel open on a phone a footnote in the list is not covered when it takes the focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await masa(page);
  await kazuyuAc(page);
  await metin(page).locator('p').first().click();
  await page.keyboard.type('Cümle.');
  await page.keyboard.press('ControlOrMeta+Alt+f');
  await page.keyboard.type('Kaynak.');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeVisible();
  const not = page.getByRole('region', { name: 'Dipnotlar' }).getByRole('button');
  await not.focus();
  await expect(not).toBeInViewport({ ratio: 1 });
  const ustte = await not.evaluate((e) => {
    const k = e.getBoundingClientRect();
    return e.contains(document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2));
  });
  expect(ustte).toBe(true);
});

test('a read only tab on a phone can still be scrolled by keyboard and has no axe finding', async ({
  browser,
  baseURL,
}) => {
  const a = await sayfa(browser, baseURL, { viewport: TELEFON });
  await masa(a);
  await a.keyboard.type('Bir cümle.');
  await expect(a.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
  // The quiet line about backups scrolls with the text, so it takes no fixed room.
  await expect(a.locator('.kazu-sayfa .kazu-yedek')).toHaveCount(1);
  const b = await a.context().newPage();
  await b.goto('/kazu');
  await b.getByRole('button', { name: 'Kaldığınız yerden devam edin' }).click();
  await expect(b.getByText('Bu taslak başka bir sekmede açık.')).toBeVisible();
  await expect(b.locator('.kazu-sayfa')).toHaveAttribute('tabindex', '0');
  await expect(cubuk(b).locator('button[tabindex="0"]')).toHaveCount(0);
  expect(await axe(b)).toEqual([]);
  expect(await kucukler(b)).toEqual([]);
  await a.context().close();
});
