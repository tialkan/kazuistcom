/** node --test, after the Playwright install of tests/e2e: the audit can fail. A site that does everything wrong fails every row, and silence is never a pass. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { audit } from './yayin-denetimi.mjs';

const HTTP = ['surum', 'saglik', 'baslik', 'kapali', 'hukuki', 'dizin', 'cerez'];
const results = async (address, opts, names = HTTP) =>
  Object.fromEntries((await audit(address, opts, names)).map((r) => [r.name, r.sonuc]));
const all = (names, sonuc) => Object.fromEntries(names.map((n) => [n, sonuc]));

async function site(handler, f) {
  const s = createServer(handler);
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  try {
    return await f(`http://127.0.0.1:${s.address().port}`);
  } finally {
    s.close();
  }
}

test('a site that does everything wrong fails every row', () =>
  site(
    (req, res) => {
      res.setHeader('set-cookie', 'iz=1');
      res.setHeader('x-powered-by', 'x');
      if (req.url === '/api/version') return res.end('{"commit":"eski"}');
      if (req.url === '/robots.txt') return res.end('User-Agent: *\nDisallow: /\n');
      if (req.url === '/sitemap.xml') return res.end('<loc>https://kazuist.com/</loc>');
      return res.end('<html>TASLAK</html>');
    },
    async (address) =>
      assert.deepEqual(await results(address, { surum: 'yeni', yayin: true }), all(HTTP, 'geçmedi')),
  ));

test('the browser rows fail on a cookie, a request to another site and a desk that does not open', () =>
  site(
    (_req, res) => {
      res.setHeader('set-cookie', 'iz=1; Path=/');
      res.setHeader('content-type', 'text/html');
      res.end('<img src="http://dis.invalid/x.png">');
    },
    async (address) => {
      const rows = await audit(address, {}, ['gezinti', 'taslak']);
      assert.deepEqual(
        rows.map((r) => [r.sonuc, r.note]),
        [
          ['geçmedi', ['dış istek: http://dis.invalid', 'çerez: iz']],
          ['geçmedi', ['/kazu açılmadı']],
        ],
      );
    },
  ));

test('a site that never answers is not measured', async () => {
  const names = [...HTTP, 'tls'];
  assert.deepEqual(await results('http://127.0.0.1:9', { surum: 'x' }, names), all(names, 'ölçülemedi'));
});

test('a missing expected version is not measured, and an open index is judged by the option', () =>
  site(
    (req, res) => {
      if (req.url === '/api/version') return res.end('{"commit":"a"}');
      if (req.url === '/sitemap.xml') return res.end('<urlset/>');
      res.setHeader('x-robots-tag', 'noindex');
      return res.end('<meta name="robots" content="noindex, nofollow"/>');
    },
    async (address) => {
      assert.deepEqual(await results(address, {}, ['surum', 'dizin']), {
        surum: 'ölçülemedi',
        dizin: 'geçti',
      });
      assert.deepEqual(await results(address, { dizinAcik: true }, ['dizin']), { dizin: 'geçmedi' });
    },
  ));

test('with the comments closed the key page must be gone, and the other pages are still judged', () =>
  site(
    (req, res) => {
      if (/^\/(hesap|giris|kayit|parola-sifirla|odeme|api)/.test(req.url)) res.statusCode = 404;
      return res.end('ok');
    },
    async (address) => {
      const names = ['kapali', 'cerez'];
      assert.deepEqual(await results(address, { yorumKapali: true }, names), all(names, 'geçti'));
      assert.deepEqual(await results(address, {}, names), { kapali: 'geçti', cerez: 'ölçülemedi' });
    },
  ));

test('the command exits with 1 unless everything asked for passed, and 2 on a wrong argument', async () => {
  const run = (...a) =>
    new Promise((ok) =>
      execFile(process.execPath, [fileURLToPath(new URL('yayin-denetimi.mjs', import.meta.url)), ...a], (e) =>
        ok(e?.code ?? 0),
      ),
    );
  assert.equal(await run('http://127.0.0.1:9', '--yalniz', 'saglik'), 1);
  assert.equal(await run('http://127.0.0.1:9', '--yalniz', 'yok'), 2);
  assert.equal(await run('ftp://x'), 2);
  await site(
    (_req, res) => res.end('{"status":"ok"}'),
    async (address) => assert.equal(await run(address, '--yalniz', 'saglik'), 0),
  );
});
