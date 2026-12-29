import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hesapAcik, kazuHesabiAcik } from '../../app/(kabuk)/_kabuk/yayin.ts';
import { checkHealth } from '../health.ts';
import { ACIK_UCLAR, kapaliHedef, KAPALI_SAYFA, KAPALI_UC } from '../hesap-kapisi.ts';

const app = fileURLToPath(new URL('../../app/', import.meta.url));
const dosyalar = readdirSync(app, { recursive: true, encoding: 'utf8' });
/** The address a file serves: route groups go, a dynamic segment gets a value. */
const adres = (d: string) =>
  '/' +
  d
    .split('/')
    .slice(0, -1)
    .filter((b) => !/^\(.*\)$/.test(b))
    .map((b) => (b.startsWith('[') ? 'x' : b))
    .join('/');
const uclar = dosyalar.filter((d) => /(^|\/)route\.tsx?$/.test(d));
const sayfalar = dosyalar.filter((d) => /(^|\/)page\.tsx?$/.test(d));

/** Endpoints outside /api: a text file of a module with its own switch, and the 404 the gate leads to. */
const API_DISI = ['/tespit/yazim-kurallari.md', KAPALI_UC];
/**
 * First segment of every page that stays without accounts: none of them reads a session or a database. A new page
 * belongs here, or under one of the closed roots of hesap-kapisi.ts.
 */
const ACIK_KOKLER = new Set(
  (
    'ara atif-agi bakim eski fiyatlar hukuki kalemcik kaydettiklerim kazu lansman pratik rehberler tespit tr yazma' +
    ' '
  ).split(' '),
);

afterEach(() => vi.unstubAllEnvs());

describe('hesapAcik', () => {
  const uretim = { NODE_ENV: 'production', KAZUIST_ENV: 'production' };
  it('is closed in production unless the value is 1', () => {
    expect(hesapAcik(uretim)).toBe(false);
    for (const v of ['', '0', 'true', 'evet', ' 1', '01'])
      expect(hesapAcik({ ...uretim, KAZUIST_HESAP: v }), v).toBe(false);
    expect(hesapAcik({ ...uretim, KAZUIST_HESAP: '1' })).toBe(true);
    // A deployment that forgot KAZUIST_ENV, and the closed rehearsal, behave like production.
    expect(hesapAcik({ NODE_ENV: 'production' })).toBe(false);
    expect(hesapAcik({ NODE_ENV: 'production', KAZUIST_ENV: 'staging' })).toBe(false);
  });
  it('is open in development and test unless a value closes it', () => {
    expect(hesapAcik({ NODE_ENV: 'development' })).toBe(true);
    expect(hesapAcik({ NODE_ENV: 'production', KAZUIST_ENV: 'development' })).toBe(true);
    expect(hesapAcik({ NODE_ENV: 'development', KAZUIST_HESAP: '0' })).toBe(false);
  });
  it('takes the account copy of /kazu with it', () => {
    expect(kazuHesabiAcik({ ...uretim, KAZUIST_KAZU_HESAP: '1' })).toBe(false);
    expect(kazuHesabiAcik({ ...uretim, KAZUIST_HESAP: '1', KAZUIST_KAZU_HESAP: '1' })).toBe(true);
    expect(kazuHesabiAcik({ NODE_ENV: 'development', KAZUIST_HESAP: '0' })).toBe(false);
  });
});

describe('the address gate', () => {
  it('closes every endpoint on disk but health and version', () => {
    expect(uclar.length).toBeGreaterThan(70);
    const acik = uclar.map(adres).filter((a) => kapaliHedef(a) === null);
    expect(acik.sort()).toEqual([...ACIK_UCLAR, ...API_DISI].sort());
    expect(kapaliHedef('/api/v1/yarin-eklenen-uc')).toBe(KAPALI_UC);
  });

  it('closes every page of the account and payment groups; every other page is on the open list', () => {
    const grup = (d: string) => /^\((hesap|odeme)\)\//.test(d);
    expect(sayfalar.filter(grup).length).toBeGreaterThan(10);
    for (const d of sayfalar.filter(grup)) expect(kapaliHedef(adres(d)), d).toBe(KAPALI_SAYFA);
    const kalan = sayfalar.filter((d) => !grup(d)).map(adres);
    for (const a of kalan) expect(kapaliHedef(a), a).toBeNull();
    expect(
      kalan.filter((a) => a !== '/hesap/yz-anahtari' && !ACIK_KOKLER.has(a.split('/')[1] ?? '')),
    ).toEqual([]);
    // The target of a closed page is not a page.
    expect(sayfalar.map(adres)).not.toContain(KAPALI_SAYFA);
  });

  it.each([
    '/giris?_rsc=1a2b3',
    '/giris/',
    '//giris',
    '/GIRIS',
    '/%67iris',
    '/%2567iris',
    '/%2Fgiris',
    '\\giris',
    '/./giris',
    '/kazu/../giris',
    '/kazu/%2e%2e/giris',
    '/giris/x%E0',
    '/hesap',
    '/hesap/',
    '/hesap/yz-anahtari/../verilerim',
    '/hesap/yz-anahtari/x',
    '/hesap/verilerim?x=/hesap/yz-anahtari',
    'http://kazuist.com/giris',
    '/odeme/donus#x',
  ])('closes the page %s', (u) => expect(kapaliHedef(u)).toBe(KAPALI_SAYFA));

  it.each([
    '/api',
    '/api/auth/get-session',
    '/API/auth/get-session',
    '/%61pi/v1/me',
    '//api//v1/me/',
    '/api/health/',
    '/api/health/../v1/me',
    '/api/Health',
    '/api/v1/me?x=/api/health',
    'https://kazuist.com/api/v1/me',
  ])('closes the endpoint %s', (u) => expect(kapaliHedef(u)).toBe(KAPALI_UC));

  it.each([
    '/',
    '/kazu',
    '/kazu/yol?_rsc=1',
    '/hesap/yz-anahtari',
    '/hesap/yz-anahtari/',
    '/hesap/yz-anahtari?_rsc=x',
    '/api/health',
    '/api/version?a=1',
    '/girisim',
    '/_next/static/chunks/api/hesap.js',
    '/%E0%A4%A',
    '*',
    '',
  ])('leaves %s alone', (u) => expect(kapaliHedef(u)).toBeNull());
});

/** Behind the gate the handlers refuse by themselves: called directly, without the address in play. */
describe('the second layer', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KAZUIST_ENV', 'production');
    vi.stubEnv('KAZUIST_HESAP', '');
    // One of these used at all would throw and be logged.
    for (const k of ['DATABASE_URL', 'VALKEY_URL', 'BETTER_AUTH_SECRET', 'MAIL_SMTP_URL']) vi.stubEnv(k, '');
  });

  it('every handler on disk answers 404, sets no cookie and logs nothing', async () => {
    const yazilan = [
      ...(['log', 'info', 'warn', 'error'] as const).map((k) => vi.spyOn(console, k)),
      vi.spyOn(process.stdout, 'write'),
    ];
    let sayi = 0;
    const acikKalan: string[] = [];
    for (const d of uclar) {
      const a = adres(d);
      if (ACIK_UCLAR.includes(a) || API_DISI.includes(a)) continue;
      const m = (await import(/* @vite-ignore */ `${app}${d}`)) as Record<string, unknown>;
      for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
        const uc = m[method] as ((r: Request, c: unknown) => Promise<Response>) | undefined;
        if (!uc) continue;
        const govdeli = !['GET', 'HEAD', 'OPTIONS'].includes(method);
        const r = await uc(
          new Request(`http://localhost${a}`, {
            method,
            headers: { cookie: 'better-auth.session_token=uydurma', authorization: 'Bearer uydurma' },
            ...(govdeli ? { body: '{}' } : {}),
          }),
          { params: Promise.resolve({ id: 'x' }) },
        );
        if (r.status !== 404) acikKalan.push(`${method} ${a} ${r.status}`);
        expect(r.headers.getSetCookie(), `${method} ${a}`).toEqual([]);
        sayi++;
      }
    }
    expect(acikKalan).toEqual([]);
    expect(sayi).toBeGreaterThan(90);
    for (const s of yazilan) expect(s).not.toHaveBeenCalled();
  }, 120_000);

  it('the layouts of the account and payment pages answer 404, and only without accounts', async () => {
    for (const grup of ['(hesap)', '(odeme)']) {
      const { default: Yerlesim } = (await import(/* @vite-ignore */ `${app}${grup}/layout.tsx`)) as {
        default: (p: { children: string }) => unknown;
      };
      vi.stubEnv('KAZUIST_HESAP', '');
      expect(() => Yerlesim({ children: 'x' }), grup).toThrow(/404/);
      vi.stubEnv('KAZUIST_HESAP', '1');
      expect(Yerlesim({ children: 'x' })).toBe('x');
    }
  });

  it('health is ok without a probe', async () => {
    const olmaz = () => Promise.reject(new Error('probed'));
    const deps = { database: vi.fn(olmaz), valkey: vi.fn(olmaz), mail: vi.fn(olmaz) };
    expect(await checkHealth(process.env, deps)).toEqual({ status: 200, body: { status: 'ok' } });
    for (const f of Object.values(deps)) expect(f).not.toHaveBeenCalled();
  });
});
