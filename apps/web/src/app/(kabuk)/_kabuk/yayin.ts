import { hukukiBelgeler, moduller } from './rotalar.ts';

/**
 * LAUNCH MODULE SET: the one place that decides which modules production shows.
 *
 * The first launch shows /kazu, /kazu/yol and Rehberler (ADR-0047, which narrows the core of ADR-0038 further: Ara,
 * Yazma, /tespit and Kaydettiklerim are closed by the value in infra/docker-compose.launch.yml).
 * A module without approved content is not shown in production. Deferred today:
 *   - pratik:   no card has the editor approvals yet (content/desteler, plan 10.6); production serves 0 cards.
 *   - kalemcik: the writing coach has no approved message set and is not part of the core.
 *   - atif-agi: the citation network has no production data yet (only the sample network).
 *
 * In production a deferred module leaves the tab bar, the footer, the home page and the sitemap, and every
 * route under it answers 404 (its layout calls notFound()). The rule fails closed: any production build
 * (NODE_ENV=production) counts as production unless KAZUIST_ENV says development or test, so a deployment that
 * forgot KAZUIST_ENV still hides the modules. `next dev`, the unit tests, and a local production build started
 * with KAZUIST_ENV=development show every module, so the modules keep being built and tested. The two values mean
 * something on this machine alone: with an APP_URL that is not a loopback address they are ignored.
 *
 * To open a deferred module in production once its content is approved, set KAZUIST_MODULLER to a comma
 * separated list of the keys below (e.g. `KAZUIST_MODULLER=pratik,atif-agi`), or `hepsi` for all of them,
 * and add its line to apps/web/public/llms.txt (it lists only what every setting shows). A permanent opening belongs here: remove the key from
 * `ertelenenModuller`. Read at request time (the root layout renders per request), so no rebuild is needed.
 */
export const ertelenenModuller = ['pratik', 'kalemcik', 'atif-agi'] as const;
export type ErtelenenModul = (typeof ertelenenModuller)[number];

/**
 * Modules shown by default that a launch may leave out, one by one: the same variable with a leading minus, e.g.
 * `KAZUIST_MODULLER=-ara,-tespit`. Without the variable all four are shown. The first launch closes all four
 * (ADR-0047); that value is written in infra/docker-compose.launch.yml, not here. A hidden one behaves like a deferred
 * module: its pages and endpoints answer 404 (modul-ucu.ts) and nothing in the site links to it
 * (tests/e2e/specs/dar-yayin.spec.ts). What an account already holds can still be read, downloaded and deleted.
 */
export const kapatilabilirModuller = ['ara', 'yazma', 'tespit', 'kaydettiklerim'] as const;
export type Modul = ErtelenenModul | (typeof kapatilabilirModuller)[number];

type Env = Record<string, string | undefined>;

/** No APP_URL, or a loopback one: nobody else can open the site. A server has a real one (`:?` in the compose files). */
const yerelAdres = (url?: string) =>
  !url || (URL.canParse(url) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(url).hostname));

/**
 * True for a production build unless KAZUIST_ENV explicitly names development or test on a local address. Deliberately
 * stricter than the SEO rule (which opens only on a confirmed production): here the safe side is hiding.
 */
export const uretimMi = (env: Env = process.env) =>
  env.NODE_ENV === 'production' &&
  !(['development', 'test'].includes(env.KAZUIST_ENV ?? '') && yerelAdres(env.APP_URL));

/** The entries of KAZUIST_MODULLER. */
const modulListesi = (env: Env): readonly string[] =>
  (env.KAZUIST_MODULLER ?? '')
    .split(',')
    // Keys are ASCII and compared as written; no case mapping (a Turkish lower case would turn I into ı).
    .map((s) => s.trim())
    .filter(Boolean);

/** Modules hidden in this environment. Empty outside production; unknown keys are ignored. */
export function gizliModuller(env: Env = process.env): ReadonlySet<Modul> {
  if (!uretimMi(env)) return new Set();
  const liste = modulListesi(env);
  return new Set<Modul>([
    ...ertelenenModuller.filter((m) => !liste.includes('hepsi') && !liste.includes(m)),
    ...kapatilabilirModuller.filter((m) => liste.includes(`-${m}`)),
  ]);
}

/** True when the module is shown in this environment. */
export const modulGorunur = (modul: Modul, env: Env = process.env) => !gizliModuller(env).has(modul);

/**
 * Accounts (ADR-0049). Only KAZUIST_HESAP=1 opens them in production; empty counts as open in development and test alone,
 * and any other value closes them everywhere. While closed the server has no database, Valkey or mail: account and
 * payment pages and every endpoint but health and version answer 404 (server/hesap-kapisi.ts), no page reads a session,
 * and nothing in the site offers to sign in.
 */
export const hesapAcik = (env: Env = process.env) =>
  env.KAZUIST_HESAP === '1' || (!env.KAZUIST_HESAP && !uretimMi(env));

/**
 * Legal texts about what only an account can do: consents, orders, refunds. Without accounts they are not listed, linked
 * or served (docs/istekler/hukuk-uyum-hesapsiz-kip.md, item 1).
 */
const hesapBelgeleri: ReadonlySet<string> = new Set([
  'acik-riza',
  'iade-ve-kredi',
  'on-bilgilendirme',
  'mesafeli-satis',
  'abonelik',
]);
export const belgeGizli = (slug: string, env: Env = process.env) =>
  !hesapAcik(env) && hesapBelgeleri.has(slug);
export const gorunenBelgeler = (env: Env = process.env) => hukukiBelgeler.filter((b) => !belgeGizli(b, env));

/**
 * Storing /kazu documents in the account (ADR-0042 item 9) stays hidden in production until the privacy notice, the
 * processing inventory and the PostgreSQL log setting are done; then set KAZUIST_KAZU_HESAP=1. Needs accounts.
 */
export const kazuHesabiAcik = (env: Env = process.env) =>
  hesapAcik(env) && (!uretimMi(env) || env.KAZUIST_KAZU_HESAP === '1');

/**
 * Kazu's comments, the only thing a language model writes in /kazu (ADR-0049, item 8 and its note). Open as a labelled
 * trial; KAZUIST_KAZU_YORUM=0 closes them the same day, without a rebuild: no comment is asked for or shown and what is
 * left is the fixed list of questions. Any other value but 1 closes them too, so a mistyped one errs on the closed side.
 */
export const kazuYorumuAcik = (env: Env = process.env) =>
  !env.KAZUIST_KAZU_YORUM || env.KAZUIST_KAZU_YORUM === '1';

/**
 * The key page (/hesap/yz-anahtari) goes with the comments, the only use of a key without accounts. With accounts it stays:
 * the summary of /ara runs on the same key, and the account and payment pages link to it.
 */
export const anahtarSayfasiAcik = (env: Env = process.env) => kazuYorumuAcik(env) || hesapAcik(env);

/** URL root of each deferred module. */
export const ertelenenKokler: Record<ErtelenenModul, string> = {
  pratik: '/pratik',
  kalemcik: '/kalemcik',
  'atif-agi': '/atif-agi',
};
const kokler: Record<Modul, string> = {
  ...ertelenenKokler,
  ara: '/ara',
  yazma: '/yazma',
  tespit: '/tespit',
  kaydettiklerim: '/kaydettiklerim',
};

/** True when `yol` is a page of a module hidden in this environment (the root or anything below it). */
export function yolGizli(yol: string, env: Env = process.env): boolean {
  for (const m of gizliModuller(env)) {
    const kok = kokler[m];
    if (yol === kok || yol.startsWith(`${kok}/`)) return true;
  }
  return false;
}

/** Module tabs shown in this environment, in the order of rotalar.ts. Server side only (reads the env). */
export const gorunenModuller = (env: Env = process.env) => moduller.filter((m) => !yolGizli(m.href, env));
