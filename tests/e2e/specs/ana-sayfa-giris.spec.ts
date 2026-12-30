import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { kurulum } from './_kazu-yol.ts';

/** The way in (package A4): the keyboard, zoom, scripts off, and the student who comes back. */
const DEVAM = 'Kaldığınız yerden devam edin';
const yollar = (page: Page) => page.getByRole('navigation', { name: "Kazuist'e giriş" }).getByRole('link');
const yasal = (page: Page) => page.getByRole('navigation', { name: 'Site ve hukuki metinler' });

/** Every stop of the Tab key: what it is, and what is wrong with it. */
async function duraklar(page: Page) {
  const sonuc: { href: string; kusur: string[] }[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab');
    const d = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const kusur: string[] = [];
      if (r.width < 24 || r.height < 24) kusur.push(`small ${r.width}x${r.height}`);
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) kusur.push('off screen');
      if (!u || !(e.contains(u) || u.contains(e))) kusur.push('covered');
      if (s.outlineStyle === 'none' || parseFloat(s.outlineWidth) < 2) kusur.push('no ring');
      return { href: e.getAttribute('href') ?? e.tagName, kusur };
    });
    if (!d) break;
    sonuc.push(d);
  }
  return sonuc;
}

for (const javaScriptEnabled of [true, false])
  test.describe(`scripts ${javaScriptEnabled ? 'on' : 'off'}`, () => {
    test.use({ javaScriptEnabled });
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [667, 375],
      [768, 1024],
      [1440, 900],
    ] as const)
      test(`every stop of the Tab key on the home page is seen, ${width}x${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto('/');
        const d = await duraklar(page);
        expect(d.filter((x) => x.kusur.length)).toEqual([]);
        const adresler = d.map((x) => x.href);
        expect(adresler.slice(0, 3)).toEqual(['/', '/kazu/yol', '/kazu']);
        for (const y of ['aydinlatma', 'gizlilik', 'kosullar', 'cerezler', 'uyari'])
          expect(adresler).toContain(`/hukuki/${y}`);
        expect(adresler).toContain('/rehberler');
        expect(adresler).toContain('/fiyatlar');
        // No link lies over the text or over another link.
        const kutular = await Promise.all(
          [page.locator('.kzw-soz'), yasal(page), page.locator('.kzw-ust')].map((l) => l.boundingBox()),
        );
        const [soz, alt, ust] = kutular;
        if (!soz || !alt || !ust) throw new Error('a part of the home page is missing');
        expect(soz.y + soz.height).toBeLessThanOrEqual(alt.y);
        expect(ust.y + ust.height).toBeLessThanOrEqual(soz.y);
        // The way in stands on the slip that says what it leads to.
        const giris = await yollar(page).first().boundingBox();
        expect(giris && giris.y > soz.y && giris.y + giris.height < soz.y + soz.height).toBe(true);
      });
  });

test('scripts off: the text is there and both ways lead on', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) });
  const page = await c.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kazuist ana sayfa' })).toBeVisible();
  await yollar(page).first().click();
  await expect(page).toHaveURL(/\/kazu\/yol$/);
  await expect(page.locator('h1')).toBeVisible();
  await c.close();
});

/** Two fingers move apart in the middle of a phone's screen; answers how far the page was enlarged. */
async function ikiParmakla(page: Page, cdp: CDPSession) {
  await cdp.send('Input.synthesizePinchGesture', {
    x: 180,
    y: 330,
    scaleFactor: 2,
    gestureSourceType: 'touch',
  });
  const olcek = () => page.evaluate(() => visualViewport?.scale ?? 1);
  await expect
    .poll(olcek, { timeout: 3000 })
    .toBeGreaterThan(1.5)
    .catch(() => undefined);
  return olcek();
}

test('two fingers and the zoom wheel enlarge the home page', async ({ browser, baseURL }, info) => {
  const c = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 375, height: 667 },
    ...(baseURL ? { baseURL } : {}),
  });
  const page = await c.newPage();
  await page.goto('/');
  await expect(page.locator('.kzw-poz').first()).toBeAttached();
  const cdp = await c.newCDPSession(page);

  // What forbids zooming, asked one by one; this holds in every browser build.
  const meta = (await page.locator('meta[name="viewport"]').getAttribute('content')) ?? '';
  expect(meta).toContain('width=device-width');
  expect(meta).not.toMatch(/user-scalable|maximum-scale/);
  const engel = await page.evaluate(() => {
    const kapali = new Set<string>();
    for (let x = 5; x < innerWidth; x += 20)
      for (let y = 5; y < innerHeight; y += 20)
        for (let e = document.elementFromPoint(x, y); e; e = e.parentElement) {
          const t = getComputedStyle(e).touchAction;
          if (!/auto|manipulation|pinch-zoom/.test(t)) kapali.add(`${e.tagName}.${e.className}: ${t}`);
        }
    return [...kapali];
  });
  expect(engel).toEqual([]);
  // Real touches through the browser: no listener of the page cancels a two finger move.
  await page.evaluate(() => {
    const kayit: { parmak: number; iptal: boolean }[] = [];
    Object.assign(window, { kayit });
    for (const tur of ['touchstart', 'touchmove'])
      // Capture on the window comes first; the answer is read after every other listener has run.
      window.addEventListener(
        tur,
        (e) =>
          setTimeout(() =>
            kayit.push({ parmak: (e as TouchEvent).touches.length, iptal: e.defaultPrevented }),
          ),
        { capture: true, passive: true },
      );
  });
  const parmaklar = (ara: number) => [
    { x: 180, y: 330 - ara, id: 0 },
    { x: 180, y: 330 + ara, id: 1 },
  ];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: parmaklar(30) });
  for (const ara of [50, 70, 90])
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: parmaklar(ara) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const dokunus = () =>
    page.evaluate(() => (window as unknown as { kayit: { parmak: number; iptal: boolean }[] }).kayit);
  await expect.poll(async () => (await dokunus()).filter((d) => d.parmak === 2).length).toBeGreaterThan(1);
  expect((await dokunus()).filter((d) => d.iptal)).toEqual([]);

  // The enlargement itself, wherever this browser enlarges a blank page with the same gesture.
  const bos = await c.newPage();
  await bos.setContent(`<!doctype html><meta name="viewport" content="${meta}"><p>x</p>`);
  const bosOlcek = await ikiParmakla(bos, await c.newCDPSession(bos));
  await bos.close();
  info.annotations.push({ type: 'pinch on a blank page', description: String(bosOlcek) });
  if (bosOlcek > 1.5) {
    await page.reload();
    await expect(page.locator('.kzw-poz').first()).toBeAttached();
    expect(await ikiParmakla(page, cdp)).toBeGreaterThan(1.5);
  } else console.log(`pinch: this browser leaves a blank page at ${bosOlcek}; only the rules were checked`);
  // Ctrl and the wheel belong to the browser; the wheel alone moves the sun.
  const birakilan = (ctrlKey: boolean) =>
    page.evaluate(
      (k) =>
        document
          .querySelector('.kzw')
          ?.dispatchEvent(
            new WheelEvent('wheel', { deltaY: 10, ctrlKey: k, cancelable: true, bubbles: true }),
          ),
      ctrlKey,
    );
  expect(await birakilan(true)).toBe(true);
  expect(await birakilan(false)).toBe(false);
  await c.close();
});

test('the way to the journey comes before the desk in the menu, the footer and on the 404 page', async ({
  page,
}) => {
  test.setTimeout(90_000);
  for (const width of [375, 1440])
    for (const yol of ['/rehberler', '/boyle-bir-sayfa-yok']) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(yol);
      const menu = page.getByRole('navigation', { name: 'Modüller' }).getByRole('link');
      await expect(menu.nth(0)).toHaveText('Yol haritam');
      await expect(menu.nth(0)).toBeInViewport({ ratio: 1 });
      await expect(menu.nth(1)).toHaveText('Yazım masası');
      const alt = page.locator('footer').getByRole('link', { name: 'Yol haritam' });
      await expect(alt).toHaveAttribute('href', '/kazu/yol');
    }
  await expect(page.locator('main').getByRole('link', { name: 'Yol haritam' })).toHaveAttribute(
    'href',
    '/kazu/yol',
  );
});

const yolKur = async (page: Page) => {
  await page.goto('/kazu/yol');
  await kurulum(page);
  await expect(page.getByRole('region', { name: 'Şimdi' })).toBeVisible();
};
const GIZLI_BASLIK = 'Kira uyarlaması';
const CUMLE = 'Kaybolmaması gereken cümle.';
const taslakYaz = async (page: Page) => {
  await page.goto('/kazu');
  await page.getByLabel('Çalışmanın geçici başlığı').fill(GIZLI_BASLIK);
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await page.getByRole('textbox', { name: 'Metin', exact: true }).locator('p').first().click();
  await page.keyboard.type(CUMLE);
  await expect(page.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
};
/** Opens the home page as a full load and adds up what moved. */
async function anaSayfa(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { kayma: number };
    w.kayma = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) w.kayma += (e as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  const giden: string[] = [];
  page.on('request', (r) => giden.push(`${r.url()} ${r.postData() ?? ''}`));
  await page.goto('/');
  return giden;
}
const kayma = (page: Page) => page.evaluate(() => (window as unknown as { kayma: number }).kayma);

test('first visit: no "continue", and looking for a record leaves none behind', async ({ page }) => {
  await anaSayfa(page);
  await expect(page.locator('.kzw-poz').first()).toBeAttached();
  await expect(yollar(page).nth(0)).toHaveAccessibleName('Yol haritanızı görün');
  await expect(yollar(page).nth(1)).toHaveAccessibleName('Yazım masasını açın');
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  // A database made here without its stores would make every later save on the desk fail.
  await taslakYaz(page);
  await page.goto('/kazu');
  await expect(page.getByText(GIZLI_BASLIK).first()).toBeVisible();
});

for (const width of [320, 375, 768, 1440]) {
  test(`a stored journey: the home page leads back to it, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await yolKur(page);
    const giden = await anaSayfa(page);
    await expect(yollar(page).nth(0)).toHaveAccessibleName(DEVAM);
    for (const l of await yollar(page).all()) await expect(l).toBeInViewport({ ratio: 1 });
    expect(await kayma(page)).toBe(0);
    expect(giden.join('\n')).not.toContain('kazu.yol.v1');
    await yollar(page).nth(0).click();
    await expect(page.getByRole('region', { name: 'Şimdi' })).toBeVisible();
  });

  test(`a stored draft and no journey: back to the text, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await taslakYaz(page);
    const giden = await anaSayfa(page);
    await expect(yollar(page).nth(0)).toHaveAccessibleName(DEVAM);
    await expect(yollar(page).nth(1)).toHaveAccessibleName('Yol haritanızı görün');
    await expect(yollar(page).nth(1)).toHaveAttribute('href', '/kazu/yol');
    for (const l of await yollar(page).all()) await expect(l).toBeInViewport({ ratio: 1 });
    expect(await kayma(page)).toBe(0);
    // Shared computers: that there is a text is said, not what it is; and nothing of it leaves the browser.
    for (const s of [
      await page.content(),
      decodeURIComponent(giden.join('\n').replace(/%(?![0-9a-f]{2})/gi, '')),
    ]) {
      expect(s).not.toContain(GIZLI_BASLIK);
      expect(s).not.toContain(CUMLE);
    }
    await yollar(page).nth(0).click();
    await expect(page.getByRole('textbox', { name: 'Metin', exact: true })).toContainText(CUMLE);
  });
}

test('no topic yet: the same door, the first question, and the way to a topic as the first job', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await expect(page.getByText('Konunuz henüz yoksa da buradan başlayın')).toBeInViewport({ ratio: 1 });
  await yollar(page).nth(0).click();
  await kurulum(page, { konu: false });
  const simdi = page.getByRole('region', { name: 'Şimdi' });
  await expect(simdi).toContainText('Size uygun bir tez konusu bulun.');
  await expect(simdi.getByRole('link', { name: 'Konu bulmaya başla' })).toBeInViewport({ ratio: 1 });
  await simdi.getByRole('link', { name: 'Konu bulmaya başla' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sizi ne şaşırttı?');
  await expect(page.locator('.konu-ic textarea')).toBeEnabled();
  // The desk still names the way for a student who came straight to it.
  await page.goto('/kazu');
  await expect(page.getByRole('link', { name: /Tez konunuz yoksa buradan başlayın/ })).toBeVisible();
  // A topic on its own, without a journey.
  await page.evaluate(() => localStorage.clear());
  await page.goto('/kazu/konu');
  await expect(page.locator('.konu-ic textarea')).toBeEnabled();
  await page.locator('.konu-ic textarea').fill(CUMLE);
  // The unfinished candidate: that there is one is said, not what it is.
  const giden = await anaSayfa(page);
  await expect(yollar(page).nth(0)).toHaveAccessibleName(DEVAM);
  await expect(yollar(page).nth(1)).toHaveAccessibleName('Yol haritanızı görün');
  expect(await kayma(page)).toBe(0);
  expect(await page.content()).not.toContain(CUMLE);
  expect(giden.join('\n')).not.toContain('kazu.konu.v1');
  await yollar(page).nth(0).click();
  await expect(page.locator('.konu-ic textarea')).toHaveValue(CUMLE);
});

test('a draft without a title is named by its kind and day, with the way to the journey', async ({
  page,
}) => {
  await yolKur(page);
  await page.goto('/kazu');
  await page.getByRole('radio', { name: 'Makale' }).check();
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await page.getByRole('textbox', { name: 'Metin', exact: true }).locator('p').first().click();
  await page.keyboard.type(CUMLE);
  await expect(page.locator('.kazu-durum')).toContainText('Bu cihazda kaydedildi');
  await page.goto('/kazu');
  const kart = page.locator('.kazu-giris__yol');
  await expect(kart).toContainText(/Makale, adı yok\s*\d+ kelime · Son kayıt: \d+ \S+ \d{4}/);
  await page.getByRole('radio', { name: 'Makale' }).check();
  await expect(page.getByRole('link', { name: 'Tez yol haritamı aç' })).toBeVisible();
  // A draft from before the day was kept.
  await page.evaluate(() => localStorage.removeItem('kazu.taslak.tarih.v1'));
  await page.reload();
  await expect(kart).toContainText('Makale, adı yok');
  await expect(kart).not.toContainText('Son kayıt');
});

test('blocked storage: the home page stays as it is', async ({ page }) => {
  const hatalar: string[] = [];
  page.on('pageerror', (e) => hatalar.push(e.message));
  await page.addInitScript(() => {
    for (const ad of ['localStorage', 'indexedDB'])
      Object.defineProperty(window, ad, {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
  });
  await page.goto('/');
  await expect(page.locator('.kzw-poz').first()).toBeAttached();
  await expect(yollar(page).nth(0)).toHaveAccessibleName('Yol haritanızı görün');
  expect(hatalar).toEqual([]);
});
