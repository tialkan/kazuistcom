import { expect, test, type Page } from '@playwright/test';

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

test('two fingers and the zoom wheel enlarge the home page', async ({ browser, baseURL }) => {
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
  await cdp.send('Input.synthesizePinchGesture', {
    x: 180,
    y: 330,
    scaleFactor: 2,
    gestureSourceType: 'touch',
  });
  await expect.poll(() => page.evaluate(() => visualViewport?.scale ?? 1)).toBeGreaterThan(1.5);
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
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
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
  await expect(yollar(page).nth(1)).toHaveAccessibleName('Yazmaya başlayın');
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  // A database made here without its stores would make every later save on the desk fail.
  await taslakYaz(page);
  await page.reload();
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
