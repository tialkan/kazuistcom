import { expect, test } from '@playwright/test';

/**
 * www.kazuist.com goes to the bare domain in one 308 (apps/web/next.config.ts redirects). The Host header is set by hand,
 * so no DNS record is needed; against a public address the reverse proxy decides by the same header.
 */
const at = (host: string) => ({ headers: { host }, maxRedirects: 0 });

test.describe('www', () => {
  for (const path of [
    '/',
    '/kazu/yol?a=1&b=%C3%A7%20d&a=2',
    '/hukuki/gizlilik',
    '/api/health',
    '/api/v1/me?x=1',
    '/boyle-bir-sayfa-yok',
    '/fonts/yok.woff2',
  ])
    test(`${path} keeps its path and query`, async ({ request }) => {
      const res = await request.get(path, at('www.kazuist.com'));
      expect(res.status()).toBe(308);
      const to = new URL(res.headers()['location'] ?? '');
      const from = new URL(path, 'https://kazuist.com');
      expect(to.origin + to.pathname).toBe(from.origin + from.pathname);
      // Next.js groups repeated keys; every value stays, in its order within the key.
      const values = (u: URL) => [...u.searchParams].sort(([x], [y]) => x.localeCompare(y));
      expect(values(to)).toEqual(values(from));
    });

  test('a request with a body is redirected before it reaches a handler', async ({ request }) => {
    const res = await request.post('/api/v1/kvkk-requests/guest', { ...at('www.kazuist.com'), data: {} });
    expect(res.status()).toBe(308);
    expect(res.headers()['location']).toBe('https://kazuist.com/api/v1/kvkk-requests/guest');
  });

  test('nothing in the request names another site', async ({ request }) => {
    for (const path of ['/%2F%2Fexample.com', '/%5Cexample.com', '/@example.com', '/x?next=//example.com']) {
      const res = await request.get(path, at('www.kazuist.com'));
      const location = res.headers()['location'];
      if (location) expect(new URL(location, 'https://kazuist.com').origin, path).toBe('https://kazuist.com');
    }
    const res = await request.get('/', {
      headers: { host: 'www.kazuist.com', 'x-forwarded-host': 'example.com' },
      maxRedirects: 0,
    });
    expect(new URL(res.headers()['location'] ?? '').href).toBe('https://kazuist.com/');
  });

  test('only that host is redirected', async ({ request }) => {
    for (const host of ['kazuist.com', 'www.kazuist.com.example.com', 'wwwxkazuist.com', 'prova.kazuist.com'])
      expect((await request.get('/api/version', at(host))).status(), host).toBe(200);
  });
});
