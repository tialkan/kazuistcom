import http from 'node:http';
import https from 'node:https';
import { expect, test, type Page } from '@playwright/test';
import { axeGate, WIDTHS } from './_axe.ts';

/**
 * The release without accounts (ADR-0049), against a server started from infra/docker-compose.hesapsiz.yml: no database,
 * Valkey or mail behind it. KAZUIST_E2E_HESAPSIZ=1 turns these on; dar-yayin.spec.ts adds the closed modules and the crawl.
 * Everything here reads only, so it can be run against the rehearsal address as well.
 */
test.skip(process.env.KAZUIST_E2E_HESAPSIZ !== '1', 'only against a server without accounts');

type Cevap = { status: number; headers: http.IncomingHttpHeaders; body: string };
/** The request target as written: a browser and fetch() would tidy it up before sending it. */
function iste(
  baseURL: string,
  path: string,
  { method = 'GET', headers = {} as Record<string, string>, body = '' } = {},
): Promise<Cevap> {
  const u = new URL(baseURL);
  return new Promise((ok, hata) => {
    const q = (u.protocol === 'https:' ? https : http).request(
      { host: u.hostname, port: u.port || undefined, path, method, headers },
      (r) => {
        let b = '';
        r.setEncoding('utf8');
        r.on('data', (d: string) => (b += d));
        r.on('end', () => ok({ status: r.statusCode ?? 0, headers: r.headers, body: b }));
      },
    );
    q.on('error', hata);
    q.end(body);
  });
}
const taban = (b: string | undefined) => b ?? 'http://localhost:3300';

const SAYFALAR = [
  '/giris',
  '/kayit',
  '/parola-sifirla',
  '/hesap',
  '/hesap/kvkk',
  '/hesap/verilerim',
  '/hesap/yonetim/atif-kuyrugu',
  '/odeme',
  '/odeme/donus',
];
const UCLAR = [
  '/api/auth/get-session',
  '/api/auth/sign-up/email',
  '/api/auth/sign-in/email',
  '/api/v1/me',
  '/api/v1/prices',
  '/api/v1/kvkk-requests/guest',
  '/api/v1/kvkk-requests/guest/verify',
  '/api/v1/takedown-requests',
  '/api/v1/kazu-documents',
  '/api/v1/webhooks/iyzico',
  '/api/v1/yok-boyle-bir-uc',
];
const YONTEMLER = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'TRACE', 'PROPFIND'];
const BASLIKLAR: Record<string, string>[] = [
  {},
  { rsc: '1' },
  { rsc: '1', 'next-router-prefetch': '1' },
  { rsc: '1', 'next-router-segment-prefetch': '/_tree' },
  { purpose: 'prefetch' },
  { 'x-middleware-subrequest': 'src/proxy:src/proxy:src/proxy:src/proxy:src/proxy' },
  { 'x-forwarded-host': 'localhost', 'x-original-url': '/kazu', 'x-invoke-path': '/kazu' },
];
test('www does not move a closed address, and an upgrade request is answered like any other', async ({
  baseURL,
}) => {
  for (const path of ['/giris', '/api/v1/me']) {
    const r = await iste(taban(baseURL), path, { headers: { host: 'www.kazuist.com' } });
    expect([r.status, r.headers.location], path).toEqual([404, undefined]);
  }
  const headers = { connection: 'Upgrade', upgrade: 'websocket' };
  for (const [path, status] of [
    ['/kazu', 200],
    ['/giris', 404],
    ['/yok-boyle-bir-sayfa', 404],
  ] as const)
    expect((await iste(taban(baseURL), path, { headers })).status, path).toBe(status);
});

/** Set while a request carries a session that was never issued. */
const UYDURMA = {
  cookie: 'better-auth.session_token=uydurma.imza; __Secure-better-auth.session_token=uydurma',
};

for (const yol of [...SAYFALAR, ...UCLAR])
  test(`${yol} answers 404 to every method and header`, async ({ baseURL }) => {
    for (const method of YONTEMLER)
      for (const h of BASLIKLAR) {
        const r = await iste(taban(baseURL), yol, {
          method,
          headers: { ...h, ...UYDURMA },
          body: ['POST', 'PUT', 'PATCH'].includes(method) ? '{}' : '',
        });
        expect(r.status, `${method} ${JSON.stringify(h)}`).toBe(404);
        expect(r.headers['set-cookie']).toBeUndefined();
      }
  });

test('no other spelling of a closed address opens it', async ({ baseURL }) => {
  const yazimlar = [
    ...['/giris', '/hesap', '/odeme', '/api/v1/me', '/api/auth/get-session'].flatMap((y) => [
      `${y}/`,
      `${y}?_rsc=1a2b3`,
      `${y}/?_rsc=1a2b3`,
      y.toUpperCase(),
      `/${y}`,
      `/.${y}`,
      `/kazu/..${y}`,
      `/kazu/%2e%2e${y}`,
      `/%${y.charCodeAt(1).toString(16)}${y.slice(2)}`,
      `/%25${y.charCodeAt(1).toString(16)}${y.slice(2)}`,
      `${y}%2F`,
      `${y}.rsc`,
      `${y}.segments/_tree.segment.rsc`,
      `/%2F${y.slice(1)}`,
      `/\\${y.slice(1)}`,
      `http://localhost${y}`,
    ]),
    '/hesap/yz-anahtari/../verilerim',
    '/hesap/yz-anahtari/x',
    '/api/health/',
    '/api/health/../v1/me',
    '/api',
  ];
  for (const y of yazimlar) {
    const r = await iste(taban(baseURL), y, { headers: UYDURMA });
    expect(r.status, y).toBe(404);
    expect(r.headers['set-cookie'], y).toBeUndefined();
  }
});

test('health and version answer, and health asks for nothing', async ({ request }) => {
  const h = await request.get('/api/health');
  expect(h.status()).toBe(200);
  expect(await h.json()).toEqual({ status: 'ok' });
  expect((await request.get('/api/version')).status()).toBe(200);
});

const ACIK = [
  '/',
  '/kazu',
  '/kazu/yol',
  '/kazu/konu',
  '/hesap/yz-anahtari',
  '/fiyatlar',
  '/rehberler',
  '/hukuki',
  '/hukuki/uyari',
];

test('nine legal texts are served and the five about accounts and sales are not', async ({ request }) => {
  const dizin = await (await request.get('/hukuki')).text();
  const adlar = (s: string) => [...new Set([...s.matchAll(/href="\/hukuki\/([^"]+)"/g)].map((m) => m[1]))];
  expect(adlar(dizin)).toHaveLength(9);
  for (const b of adlar(dizin)) expect((await request.get(`/hukuki/${b}`)).status(), b).toBe(200);
  const harita = await (await request.get('/sitemap.xml')).text();
  for (const b of ['acik-riza', 'iade-ve-kredi', 'on-bilgilendirme', 'mesafeli-satis', 'abonelik']) {
    expect((await request.get(`/hukuki/${b}`)).status(), b).toBe(404);
    expect(harita).not.toContain(`/hukuki/${b}`);
  }
});

/** What the page says and where it leads, closed parts included. OpenRouter's account is not ours. */
const hesapSozu = (page: Page) =>
  page.evaluate(() => {
    const g = document.body.cloneNode(true) as HTMLElement;
    g.querySelectorAll('script, style').forEach((e) => e.remove());
    return [
      ...(g.textContent ?? '').matchAll(
        /.{0,60}(?:giriş yap|hesabınız|hesabım|kayıt olun|oturum aç).{0,40}/giu,
      ),
    ]
      .map((m) => m[0])
      .filter((m) => !m.includes('OpenRouter'));
  });

for (const yol of ACIK)
  test(`${yol} writes no cookie, asks no other site and offers no account`, async ({
    page,
    context,
    baseURL,
  }) => {
    const kendi = new URL(taban(baseURL)).origin;
    const disari: string[] = [];
    const cerezli: string[] = [];
    const uclar: string[] = [];
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== kendi) disari.push(r.url());
      if (new URL(r.url()).pathname.startsWith('/api/')) uclar.push(r.url());
    });
    page.on('response', async (r) => {
      if ((await r.allHeaders().catch(() => ({}) as Record<string, string>))['set-cookie'])
        cerezli.push(r.url());
    });
    expect((await page.goto(yol, { waitUntil: 'networkidle' }))?.status()).toBe(200);
    expect(await hesapSozu(page)).toEqual([]);
    expect(await page.locator('a[href^="/giris"], a[href^="/kayit"], a[href="/hesap"]').count()).toBe(0);
    await expect(
      page.getByRole('link', { name: 'Künye ve iletişim' }).filter({ visible: true }).first(),
    ).toHaveAttribute('href', '/hukuki/uyari');
    expect(await context.cookies()).toEqual([]);
    expect({ disari, cerezli, uclar }).toEqual({ disari: [], cerezli: [], uclar: [] });
  });

test('a session that was never issued changes nothing on a page', async ({ request }) => {
  for (const yol of ACIK) {
    const r = await request.get(yol, { headers: UYDURMA });
    expect(r.status(), yol).toBe(200);
    expect(r.headers()['set-cookie'], yol).toBeUndefined();
  }
});

test('the key page leads back to the desk', async ({ page }) => {
  await page.goto('/hesap/yz-anahtari');
  await expect(page.getByRole('main').getByRole('link', { name: 'Yazım masası' }).first()).toHaveAttribute(
    'href',
    '/kazu',
  );
});

for (const width of WIDTHS)
  for (const yol of ['/', '/kazu', '/hesap/yz-anahtari', '/fiyatlar', '/hukuki', '/giris'])
    test(`axe ${yol} at ${width} px`, async ({ page }, info) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(yol, { waitUntil: 'networkidle' });
      await axeGate(page, info, `${yol} ${width}`);
      if (process.env.KAZUIST_E2E_EKRAN)
        await page.screenshot({
          path: `${process.env.KAZUIST_E2E_EKRAN}/${yol.slice(1).replaceAll('/', '-') || 'ana-sayfa'}-${width}.png`,
        });
    });
