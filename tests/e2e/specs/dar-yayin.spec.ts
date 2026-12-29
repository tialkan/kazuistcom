import { expect, test, type Page } from '@playwright/test';
import { asamaAc } from './_kazu-yol.ts';

/**
 * Narrow launch (ADR-0047). Two things are checked on the running server:
 *  - with KAZUIST_E2E_DAR=1 (CI starts a second web container with the value of infra/docker-compose.launch.yml) the
 *    four modules are closed: their pages, and the endpoints that create or compute something for them;
 *  - in every setting no link inside the site ends in a 404. The crawl opens the pages in a browser, so links that
 *    only the client draws are found too, then the account pages with a fresh account.
 */
const DAR = process.env.KAZUIST_E2E_DAR === '1';
/** The release without accounts (ADR-0049), hesapsiz.spec.ts: the account and payment pages and every endpoint are 404. */
const HESAPSIZ = process.env.KAZUIST_E2E_HESAPSIZ === '1';

const KAPALI_SAYFALAR = [
  '/ara',
  '/ara?q=kira',
  '/yazma',
  '/yazma/sablon',
  '/tespit',
  '/tespit/yazim-kurallari.md',
  '/kaydettiklerim',
];
const KIMLIK = '00000000-0000-4000-8000-000000000000';
const KAPALI_UCLAR: [string, string][] = [
  ['GET', '/api/v1/search?q=kira'],
  ['POST', '/api/v1/answers'],
  ['POST', '/api/v1/answers/prepare'],
  ['POST', '/api/v1/answers/verify'],
  ['GET', `/api/v1/records/${KIMLIK}`],
  ['GET', '/api/v1/norms/resolve?q=TBK'],
  ['POST', '/api/v1/library'],
  ['POST', '/api/v1/templates/check'],
  ['POST', '/api/v1/templates/rules'],
  ['GET', '/api/v1/journals'],
  ['POST', '/api/v1/abbreviations'],
  ['POST', '/api/v1/writing-projects'],
  ['PATCH', `/api/v1/writing-projects/${KIMLIK}`],
];
/** Reading, downloading and deleting what an account already holds never closes; without a session it asks for one. */
const ACIK_UCLAR: [string, string][] = [
  ['GET', '/api/v1/library'],
  ['GET', '/api/v1/library/export?format=ris'],
  ['DELETE', `/api/v1/library/${KIMLIK}`],
  ['GET', '/api/v1/writing-projects'],
  ['GET', `/api/v1/writing-projects/${KIMLIK}`],
  ['DELETE', `/api/v1/writing-projects/${KIMLIK}`],
  ['GET', '/api/v1/me/export'],
];

test.describe('closed modules', () => {
  test.skip(!DAR, 'only against a server with the launch setting');

  for (const yol of KAPALI_SAYFALAR)
    test(`${yol} answers 404`, async ({ request }) => {
      expect((await request.get(yol)).status()).toBe(404);
    });

  for (const [method, yol] of KAPALI_UCLAR)
    test(`${method} ${yol} answers 404 before anything else`, async ({ request, baseURL }) => {
      const r = await request.fetch(yol, {
        method,
        headers: { origin: new URL(baseURL ?? '').origin },
        ...(method === 'GET' ? {} : { data: {} }),
      });
      expect(r.status()).toBe(404);
      expect(await r.json()).toMatchObject({ code: 'not_found' });
    });

  for (const [method, yol] of ACIK_UCLAR)
    test(`${method} ${yol} ${HESAPSIZ ? 'is closed with the accounts' : 'stays open for the owner'}`, async ({
      request,
      baseURL,
    }) => {
      const r = await request.fetch(yol, { method, headers: { origin: new URL(baseURL ?? '').origin } });
      expect(r.status()).toBe(HESAPSIZ ? 404 : 401);
    });
});

/** Same-site addresses a visitor can follow from what the page shows now; downloads and API calls included. */
const adresler = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('a[href]:not([href^="#"]), form[action]')]
      .map((e) => new URL(e.getAttribute('href') ?? e.getAttribute('action') ?? '', location.href))
      .filter((u) => u.origin === location.origin)
      .map((u) => u.pathname + u.search),
  );

/**
 * A closed tool by its name: a sentence sends the student there as well as a link does (second audit, D2). Words of
 * ordinary use ("kısaltmalar cetveli", "arama") are not names.
 */
const KAPALI_ARAC =
  /.{0,40}(?:Kazuist yazım kural|iz denetleyici|kaynaklı özet|Kaydettiklerim|Yazma zamanı|Kalemcik|Atıf ağı|\/tespit|\/yazma).{0,40}/gi;
/** Texts about the service as a whole and the research pages: not the product's own directions. */
const ANLATAN = /^\/(?:hukuki|tr|eski)(?:\/|$)/;
/** What a visitor or a search engine reads: closed parts of the page included. */
const yazilar = (page: Page) =>
  page.evaluate(() => {
    const govde = document.body.cloneNode(true) as HTMLElement;
    govde.querySelectorAll('script, style').forEach((e) => e.remove());
    return `${document.title}\n${document.querySelector('meta[name="description"]')?.getAttribute('content')}\n${govde.textContent}`;
  });

/** Follows every address once; returns the ones that answer 404 with the page that links to them. */
async function dolas(page: Page, bas: string[], ilk: [string, string][] = []) {
  const kuyruk: [string, string][] = [...bas.map((b): [string, string] => [b, 'start']), ...ilk];
  const gorulen = new Set<string>();
  const olu: string[] = [];
  const anilan: string[] = [];
  for (let k = kuyruk.shift(); k; k = kuyruk.shift()) {
    const [yol, nereden] = k;
    const u = new URL(yol, 'http://x');
    // One visit per path is enough; signing out and the endpoints of other people's data are not links.
    if (gorulen.has(u.pathname)) continue;
    gorulen.add(u.pathname);
    if (/^\/api\//.test(u.pathname) || /\.\w+$/.test(u.pathname)) {
      const r = await page.request.get(yol);
      if (r.status() === 404) olu.push(`${yol} (from ${nereden})`);
      continue;
    }
    const r = await page.goto(yol, { waitUntil: 'load' });
    if (r?.status() === 404) {
      olu.push(`${yol} (from ${nereden})`);
      continue;
    }
    if (DAR && !ANLATAN.test(u.pathname))
      for (const m of (await yazilar(page)).matchAll(KAPALI_ARAC)) anilan.push(`${u.pathname}: ${m[0]}`);
    kuyruk.push(...(await adresler(page)).map((a): [string, string] => [a, u.pathname]));
  }
  return { olu, gorulen, anilan };
}

test('no public page links to a 404', async ({ page, request }) => {
  test.setTimeout(180_000);
  const llms = await (await request.get('/llms.txt')).text();
  const harita = await (await request.get('/sitemap.xml')).text();
  const disaridan = [
    ...[...llms.matchAll(/\]\((https:\/\/kazuist\.com[^)\s]*)\)/g)].map((m) => [m[1], 'llms.txt']),
    ...[...harita.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => [m[1], 'sitemap.xml']),
  ].map(([u, n]): [string, string] => [new URL(u ?? '').pathname, n ?? '']);
  expect(disaridan.length).toBeGreaterThan(5);
  // The page of the 404 itself is where a lost visitor starts again.
  await page.goto('/boyle-bir-sayfa-yok');
  const yitik = (await adresler(page)).map((a): [string, string] => [a, '404 page']);
  const { olu, gorulen, anilan } = await dolas(
    page,
    ['/', '/kazu', '/kazu/yol', '/kazu/konu', '/hesap/yz-anahtari', '/eski', ...(HESAPSIZ ? [] : ['/odeme'])],
    [...yitik, ...disaridan],
  );
  expect(olu).toEqual([]);
  expect(anilan).toEqual([]);
  // llms.txt is one file for every setting; the sitemap follows the flag.
  expect(llms + (DAR ? harita : '')).not.toMatch(KAPALI_ARAC);
  // The countdown is over: its page stays, but nothing leads to it.
  expect(gorulen).not.toContain('/lansman');
  // The crawl really went through the site.
  for (const y of ['/rehberler/tez', '/rehberler/kontrol-listesi', '/hukuki/kosullar', '/fiyatlar', '/tr'])
    expect(gorulen, y).toContain(y);
});

test('the desk and the journey in use link to no 404', async ({ page }) => {
  await page.goto('/kazu');
  await page.getByRole('button', { name: 'Yazmaya başla' }).click();
  await expect(page.getByRole('textbox', { name: 'Metin', exact: true })).toBeVisible();
  const toplanan: [string, string][] = [];
  const panel = page.getByRole('complementary', { name: 'Kazu' });
  for (const adim of await panel.getByRole('list', { name: 'Adımlar' }).getByRole('button').all()) {
    await adim.click();
    toplanan.push(...(await adresler(page)).map((a): [string, string] => [a, 'desk']));
  }
  await page.goto('/kazu/yol');
  await page.getByRole('checkbox', { name: 'Hiçbiri' }).check();
  await page.getByRole('button', { name: 'Yol haritamı çıkar' }).click();
  await asamaAc(page, /Tez konusu ve araştırma sorusu/);
  for (const a of await page.locator('.kazu button[aria-expanded="false"]').all())
    if (await a.isVisible()) await a.click();
  toplanan.push(...(await adresler(page)).map((a): [string, string] => [a, 'journey']));
  expect((await dolas(page, [], toplanan)).olu).toEqual([]);
});

test('the account pages link to no 404', async ({ page, baseURL }) => {
  test.skip(HESAPSIZ, 'there are no accounts');
  test.setTimeout(120_000);
  const son = Math.random().toString(36).slice(2, 8);
  const up = await page.request.post('/api/auth/sign-up/email', {
    headers: { origin: new URL(baseURL ?? '').origin, 'x-real-ip': `203.0.113.${1 + (Date.now() % 250)}` },
    data: { email: `dar-${Date.now()}-${son}@example.invalid`, password: `dar-${son}-Parola1`, name: 'Dar' },
  });
  expect(up.status(), await up.text()).toBe(200);
  const { olu, gorulen, anilan } = await dolas(page, ['/hesap']);
  expect(olu).toEqual([]);
  expect(anilan).toEqual([]);
  for (const y of ['/hesap/verilerim', '/hesap/bildirimler', '/api/v1/me/export'])
    expect(gorulen, y).toContain(y);
});
