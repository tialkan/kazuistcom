#!/usr/bin/env node
/**
 * The measurable rows of the release checklist (docs/runbook/ilk-kurulum.md, section 7) against one address of the release
 * without accounts, in one command. It reads the site as a visitor does: no account, no secret, nothing left behind; the
 * draft it writes lives and dies in its own browser. The scheduled trial (.github/workflows/canli-deneme.yml) runs a part.
 *
 *   node infra/scripts/yayin-denetimi.mjs https://<adres> --surum <sha> [--yayin] [--dizin-acik]
 *                                         [--yorum-kapali] [--yalniz a,b] [--atla a,b]
 *
 *   --surum       commit the address must serve
 *   --yayin       launch day: a legal text that is still a draft is a failure
 *   --dizin-acik  the site is meant to be open to search engines (KAZUIST_DIZIN=1); without it, closed
 *   --yorum-kapali  Kazu's comments are meant to be closed (KAZUIST_KAZU_YORUM=0): the key page must answer 404
 *
 * Exit code 0 only when every check that was asked for passed: what could not be measured has not passed, and neither has
 * a run that measured nothing.
 */
/* global AbortSignal, fetch */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect } from 'node:tls';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const COMPOSE = join(ROOT, 'infra/docker-compose.hesapsiz.yml');

const LEGAL = [
  'uyari',
  'aydinlatma',
  'gizlilik',
  'cerezler',
  'kosullar',
  'yapay-zeka',
  'basvuru',
  'kaldirma',
  'erisilebilirlik',
];
const LEGAL_CLOSED = ['acik-riza', 'iade-ve-kredi', 'on-bilgilendirme', 'mesafeli-satis', 'abonelik'];
/** Works for the visitor but says nothing to a searcher: never in an index. */
const KEY_PAGE = '/hesap/yz-anahtari';
const DESK = ['/kazu', '/kazu/yol', '/kazu/konu'];
const OPEN_PAGES = ['/', ...DESK, '/rehberler', '/fiyatlar', '/hukuki'];
const pages = (opts) => (opts.yorumKapali ? OPEN_PAGES : [...OPEN_PAGES, KEY_PAGE]);
const CLOSED = [
  ...['/giris', '/kayit', '/parola-sifirla', '/hesap', '/hesap/kvkk', '/odeme'].map((p) => ['GET', p]),
  ...['/api/v1/me', '/api/auth/get-session', '/api/v1/prices'].map((p) => ['GET', p]),
  ...['/api/auth/sign-up/email', '/api/v1/kvkk-requests/guest', '/api/v1/takedown-requests'].map((p) => [
    'POST',
    p,
  ]),
  // Modules that stay out of this release (ADR-0047, ADR-0038).
  ...['/ara', '/yazma', '/tespit', '/kaydettiklerim', '/pratik', '/kalemcik', '/atif-agi'].map((p) => [
    'GET',
    p,
  ]),
];
const DRAFT = /TASLAK|(?:metin|metni) hazırlanıyor/;
const HEADERS = {
  'content-security-policy': /script-src 'self' 'nonce-/,
  'strict-transport-security': /max-age=\d{7,}/,
  'x-content-type-options': /^nosniff$/,
  'x-frame-options': /^DENY$/,
  'referrer-policy': /./,
  'permissions-policy': /./,
};

/** Thrown when there is no answer to judge. */
class NotMeasured extends Error {}

/** Every response passes through here, so the cookie check sees them all. */
function client(base) {
  const seen = new Map();
  const cookies = [];
  return {
    cookies,
    async get(path, method = 'GET') {
      const key = `${method} ${path}`;
      const known = seen.get(key);
      if (known) return known;
      let r;
      try {
        const res = await fetch(new URL(path, base), {
          method,
          redirect: 'manual',
          signal: AbortSignal.timeout(20_000),
          ...(method === 'POST' ? { body: '{}', headers: { 'content-type': 'application/json' } } : {}),
        });
        r = { status: res.status, headers: res.headers, text: await res.text() };
      } catch (e) {
        throw new NotMeasured(`${key} alınamadı (${e.cause?.code ?? e.name})`);
      }
      if (r.headers.getSetCookie().length) cookies.push(key);
      seen.set(key, r);
      return r;
    },
    async ok(path) {
      const r = await this.get(path);
      if (r.status !== 200) throw new NotMeasured(`${path} ${r.status} döndü`);
      return r;
    },
  };
}

const metaRobots = (html) => /<meta name="robots" content="([^"]*)"/.exec(html)?.[1] ?? '';

/** Each check returns the problems it found; an empty list has passed. `note` collects what is worth reading anyway. */
const CHECKS = {
  compose: {
    ad: 'Compose dosyası: web ve bakım, gizli değer yok',
    run({ opts }) {
      const source = opts.compose ?? COMPOSE;
      const dir = mkdtempSync(join(tmpdir(), 'yayin-denetimi-'));
      try {
        let file = source;
        try {
          const env = { ...process.env, KAZUIST_ENV: 'production', APP_URL: 'https://kazuist.com' };
          const args = ['compose', '-f', source, 'config', '--format', 'json'];
          const json = execFileSync('docker', args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
          file = join(dir, 'compose.json');
          writeFileSync(file, json);
        } catch (e) {
          if (e.code !== 'ENOENT') return [`docker compose dosyayı okumadı: ${String(e.stderr).trim()}`];
          // Without Docker the file is read as YAML.
          try {
            execFileSync('python3', ['-c', 'import yaml'], { stdio: 'ignore' });
          } catch {
            throw new NotMeasured('Docker ya da PyYAML gerekir');
          }
        }
        // A check that crashed or never started exits like one that found something; only its last line tells them apart.
        const check = [join(ROOT, 'infra/scripts/compose-env-check.py'), '--hesapsiz', file];
        const { stdout } = spawnSync('python3', check, { encoding: 'utf8' });
        const lines = (stdout ?? '').trim().split('\n');
        if (lines.pop() !== `hesapsiz: ${lines.length} problems`)
          throw new NotMeasured('compose-env-check.py sonuç vermedi (python3 kurulu mu?)');
        return lines;
      } finally {
        rmSync(dir, { recursive: true });
      }
    },
  },
  metin: {
    ad: 'Dokuz hukuki metinde açık yer tutucu yok (beklenen commit)',
    run: ({ opts }) =>
      LEGAL.flatMap((slug) => {
        // The commit that is served, not the files here: a correction that was not deployed is not on the site.
        const file = `${opts.surum}:content/hukuki/tr/${slug}.md`;
        const { status, stdout } = spawnSync('git', ['-C', ROOT, 'show', file], { encoding: 'utf8' });
        if (status !== 0)
          throw new NotMeasured('--surum ile verilen commit bu depoda okunamadı (git fetch origin)');
        const open = new Set(stdout.match(/\{\{[^}]*\}\}|\[DOĞRULANACAK/g));
        return open.size ? [`${slug}: ${[...open].join(', ')}`] : [];
      }),
  },
  surum: {
    ad: 'Sürüm beklenen commit',
    async run({ http, opts }) {
      const { commit } = JSON.parse((await http.ok('/api/version')).text);
      if (!opts.surum) throw new NotMeasured(`--surum verilmedi; adres ${commit} sunuyor`);
      return commit === opts.surum ? [] : [`adres ${commit} sunuyor`];
    },
  },
  saglik: {
    ad: 'Sağlık ucu',
    async run({ http }) {
      const r = await http.get('/api/health');
      return r.status === 200 && r.text === '{"status":"ok"}' ? [] : [`${r.status} ${r.text.slice(0, 80)}`];
    },
  },
  tls: {
    ad: 'TLS sertifikası geçerli, en az 14 gün',
    async run({ base }) {
      if (base.protocol !== 'https:') throw new NotMeasured('adres https değil');
      const until = await new Promise((ok, fail) => {
        const s = connect(
          { host: base.hostname, port: Number(base.port || 443), servername: base.hostname, timeout: 20_000 },
          () => {
            ok(new Date(s.getPeerCertificate().valid_to));
            s.end();
          },
        );
        s.on('timeout', () => s.destroy(new Error('timeout')));
        s.on('error', fail);
      }).catch((e) => e);
      if (until instanceof Error) {
        if (/^(CERT|ERR_TLS|DEPTH|SELF|UNABLE)/.test(until.code ?? '')) return [until.code];
        throw new NotMeasured(until.code ?? until.message);
      }
      const days = Math.floor((until.getTime() - Date.now()) / 86_400_000);
      return days >= 14 ? [] : [`${days} gün kaldı`];
    },
  },
  baslik: {
    ad: 'Güvenlik başlıkları; Cloudflare vekili ve sunucu adı yok',
    async run({ http }) {
      const { headers } = await http.ok('/kazu');
      const out = Object.entries(HEADERS)
        .filter(([k, v]) => !v.test(headers.get(k) ?? ''))
        .map(([k]) => `${k} eksik ya da hatalı`);
      if (headers.has('x-powered-by')) out.push('x-powered-by var');
      if (headers.has('cf-ray') || /cloudflare/i.test(headers.get('server') ?? ''))
        out.push('yanıt Cloudflare vekilinden geliyor');
      return out;
    },
  },
  kapali: {
    ad: 'Hesap, ödeme, form uçları ve kapalı modüller 404',
    async run({ http, opts }) {
      const out = [];
      for (const [method, path] of opts.yorumKapali ? [...CLOSED, ['GET', KEY_PAGE]] : CLOSED) {
        const r = await http.get(path, method);
        if (r.status !== 404) out.push(`${method} ${path} ${r.status}`);
      }
      return out;
    },
  },
  hukuki: {
    ad: 'Dokuz hukuki metin açık, beşi 404',
    async run({ http, opts, note }) {
      const out = [];
      const drafts = [];
      for (const slug of LEGAL) {
        const r = await http.get(`/hukuki/${slug}`);
        if (r.status !== 200) out.push(`${slug} ${r.status}`);
        else if (DRAFT.test(r.text)) drafts.push(slug);
      }
      for (const slug of LEGAL_CLOSED) {
        const r = await http.get(`/hukuki/${slug}`);
        if (r.status !== 404) out.push(`${slug} ${r.status}`);
      }
      if (drafts.length) (opts.yayin ? out : note).push(`taslak: ${drafts.join(', ')}`);
      return out;
    },
  },
  dizin: {
    ad: 'Arama motorları',
    async run({ http, opts, note }) {
      const out = [];
      const sitemap = [...(await http.ok('/sitemap.xml')).text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        (m) => new URL(m[1]).pathname,
      );
      const robots = (await http.ok('/robots.txt')).text;
      // A page whose crawling is forbidden cannot show its noindex.
      if (/^Disallow: \/$/m.test(robots)) out.push('robots.txt bütün siteyi kapatıyor');
      for (const path of pages(opts)) {
        const r = await http.ok(path);
        const closed = { başlık: r.headers.get('x-robots-tag') ?? '', etiket: metaRobots(r.text) };
        for (const [where, v] of Object.entries(closed)) {
          const wanted = opts.dizinAcik ? path === KEY_PAGE && where === 'etiket' : true;
          if (/noindex/.test(v) !== wanted) out.push(`${path}: ${where} ${wanted ? 'noindex değil' : v}`);
        }
      }
      if (opts.dizinAcik) {
        for (const p of ['/', ...DESK, ...LEGAL.map((s) => `/hukuki/${s}`)])
          if (!sitemap.includes(p)) out.push(`${p} site haritasında yok`);
        if (sitemap.includes(KEY_PAGE)) out.push(`${KEY_PAGE} site haritasında`);
      } else if (sitemap.length) out.push(`site haritasında ${sitemap.length} adres var`);
      note.push(opts.dizinAcik ? 'açık olması beklendi' : 'kapalı olması beklendi');
      return out;
    },
  },
  cerez: {
    ad: 'Hiçbir yanıt çerez yazmıyor',
    async run({ http, opts }) {
      for (const path of [...pages(opts), ...LEGAL.map((s) => `/hukuki/${s}`)]) await http.ok(path);
      return http.cookies.map((k) => `${k} çerez yazıyor`);
    },
  },
  gezinti: {
    ad: 'Tarayıcıda gezinti: dış istek 0, çerez 0',
    browser: true,
    async run({ page, base, opts, paths = [...pages(opts), ...LEGAL.map((s) => `/hukuki/${s}`)] }) {
      const outside = new Set();
      page.on('request', (r) => {
        const u = new URL(r.url());
        if (/^(https?|wss?):$/.test(u.protocol) && u.origin !== base.origin) outside.add(u.origin);
      });
      const out = [];
      for (const path of paths) {
        const r = await page.goto(new URL(path, base).href, { waitUntil: 'networkidle' });
        if (r?.status() !== 200) out.push(`${path} ${r?.status()}`);
      }
      const cookies = await page.context().cookies();
      return [
        ...out,
        ...[...outside].map((o) => `dış istek: ${o}`),
        ...cookies.map((c) => `çerez: ${c.name}`),
      ];
    },
  },
  taslak: {
    ad: 'Yazılan taslak yenileyince geri geliyor, yol haritası açılıyor',
    browser: true,
    async run({ page, base }) {
      const words = 'Deneme cumlesi geri gelmeli.';
      const step = async (what, f) => {
        try {
          await f();
        } catch {
          throw new Error(what);
        }
      };
      try {
        await step('/kazu açılmadı', async () => {
          await page.goto(new URL('/kazu', base).href);
          await page.getByRole('button', { name: 'Yazmaya başla' }).click();
        });
        await step('masaya yazılamadı', async () => {
          await page.getByRole('textbox', { name: 'Metin', exact: true }).locator('p').first().click();
          await page.keyboard.type(words);
        });
        await step('kaydedildiği söylenmedi', () =>
          page.locator('.kazu-durum', { hasText: 'Bu cihazda kaydedildi' }).waitFor(),
        );
        await page.reload();
        await step('taslak geri gelmedi', async () => {
          await page.getByRole('button', { name: /Kaldığınız yerden devam edin/ }).click();
          await page.getByRole('textbox', { name: 'Metin', exact: true }).getByText(words).waitFor();
        });
        await step('/kazu/yol açılmadı', async () => {
          await page.goto(new URL('/kazu/yol', base).href);
          await page.getByRole('button', { name: 'Evet, konum belli' }).click();
        });
        await step('yol haritası çıkmadı', async () => {
          // One question per screen; "Şimdi geç" skips the optional ones, however many there are.
          await page.getByRole('button', { name: /^Tezli yüksek lisans/ }).click();
          await page.getByRole('button', { name: '1. yarıyıl', exact: true }).click();
          const none = page.getByRole('checkbox', { name: 'Hiçbiri' });
          const skip = page.getByRole('button', { name: 'Şimdi geç' });
          const last = page.getByRole('button', { name: 'Yol haritamı çıkar' });
          for (let i = 0; i < 10; i++) {
            await none.or(skip).or(last).first().waitFor();
            if (await last.isVisible()) break;
            if (await none.isVisible()) {
              await none.check();
              await page.getByRole('button', { name: 'Devam et' }).click();
            } else await skip.click();
          }
          await last.click();
          await last.waitFor({ state: 'hidden' });
        });
        return [];
      } catch (e) {
        return [e.message];
      }
    },
  },
};
export const NAMES = Object.keys(CHECKS);

/** Rows of the checklist that no visitor can see. */
const BY_HAND = [
  '1: günlüklerde yönetici IP\'si, web durdurulmuşken de; "Erişim günlüğü" komutu',
  '3: anahtar denenince isteğin yalnız openrouter.ai adresine gitmesi',
  '5: sunucudaki kaplar ve birimler',
  '6: sunucunun konumu',
  '8: konu bulma yedeği',
  '10 ve 11: Kazu kararı ve posta kutusu',
];

async function openBrowser() {
  try {
    const { chromium } = createRequire(join(ROOT, 'tests/e2e/package.json'))('@playwright/test');
    return await chromium.launch();
  } catch {
    throw new NotMeasured(
      'tarayıcı yok: pnpm --dir tests/e2e install --ignore-workspace && pnpm --dir tests/e2e exec playwright install chromium',
    );
  }
}

/** Runs the named checks; `sonuc` is "geçti", "geçmedi" or "ölçülemedi". */
export async function audit(address, opts = {}, names = NAMES) {
  const base = new URL(address);
  const http = client(base);
  let browser;
  const rows = [];
  try {
    for (const name of names) {
      const { ad, browser: needsBrowser, run } = CHECKS[name];
      const note = [];
      let sonuc;
      let context;
      try {
        if (needsBrowser) {
          browser ??= await openBrowser();
          context = await browser.newContext({ locale: 'tr-TR' });
          context.setDefaultTimeout(20_000);
        }
        const problems = await run({ base, http, opts, note, page: await context?.newPage() });
        note.unshift(...problems);
        sonuc = problems.length ? 'geçmedi' : 'geçti';
      } catch (e) {
        // A check that breaks has measured nothing.
        note.unshift(e instanceof NotMeasured ? e.message : String(e.message).split('\n')[0]);
        sonuc = 'ölçülemedi';
      }
      await context?.close();
      rows.push({ name, ad, sonuc, note });
    }
  } finally {
    await browser?.close();
  }
  return rows;
}

function options(argv) {
  const opts = { names: NAMES };
  const list = (v) => {
    const l = (v ?? '').split(',').filter(Boolean);
    const unknown = l.filter((n) => !NAMES.includes(n));
    if (!l.length || unknown.length)
      throw new Error(`bilinmeyen denetim: ${unknown} (olanlar: ${NAMES.join(', ')})`);
    return l;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--surum') opts.surum = argv[++i];
    else if (a === '--yayin') opts.yayin = true;
    else if (a === '--dizin-acik') opts.dizinAcik = true;
    else if (a === '--yorum-kapali') opts.yorumKapali = true;
    else if (a === '--yalniz') opts.names = list(argv[++i]);
    else if (a === '--atla') {
      const skip = list(argv[++i]);
      opts.names = opts.names.filter((n) => !skip.includes(n));
    } else if (!opts.address && /^https?:\/\/[^/?#@]+\/?$/.test(a)) opts.address = a;
    else throw new Error(`anlaşılmadı: ${a}`);
  }
  if (!opts.address) throw new Error('adres gerekli, örnek: https://prova.kazuist.com');
  return opts;
}

async function main() {
  let opts;
  try {
    opts = options(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    return 2;
  }
  console.log(`${opts.address}, ${new Date().toISOString()}\n`);
  const rows = await audit(opts.address, opts, opts.names);
  for (const { name, ad, sonuc, note } of rows)
    console.log(
      `${sonuc.padEnd(10)}  ${name.padEnd(8)}  ${ad}${note.map((n) => `\n${' '.repeat(22)}${n}`).join('')}`,
    );
  const skipped = NAMES.filter((n) => !opts.names.includes(n));
  if (skipped.length) console.log(`\nBakılmadı: ${skipped.join(', ')}`);
  console.log(`\nElle bakılacak satırlar (bölüm 7):\n${BY_HAND.map((r) => `  ${r}`).join('\n')}`);
  const count = (s) => rows.filter((r) => r.sonuc === s).length;
  console.log(`\n${count('geçti')} geçti, ${count('geçmedi')} geçmedi, ${count('ölçülemedi')} ölçülemedi`);
  return rows.length && count('geçti') === rows.length ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = await main();
