import { subscribe } from 'node:diagnostics_channel';
import type { IncomingMessage } from 'node:http';
import { kazuYorumuAcik } from '../app/(kabuk)/_kabuk/yayin.ts';

/**
 * The gate of the release without accounts (ADR-0049). While accounts are closed (`hesapAcik`, yayin.ts) every endpoint
 * except the two below, and every account and payment page except the key page, does not exist: any method and any header
 * answers 404. A spelling that is not read here the way the router reads it is left to the router, which has no page for
 * it, and to the second layer.
 *
 * It acts on the request as it arrives, before Next.js routes it, and is installed only while accounts are closed
 * (src/instrumentation.ts); a request that beats it at start-up meets the second layer. It cannot live in src/proxy.ts: its matcher is fixed at build time, and an endpoint behind
 * the proxy loses the part of its body over `proxyClientMaxBodySize` (next.config.ts) when accounts are open.
 * What is open is listed, not what is closed, so a new endpoint is born closed; hesap-kapisi.test.ts reads the route
 * files and asks for a decision on a new page. Second layer: the layouts of (hesap) and (odeme), and withAuth,
 * withPublic and authHandler (auth/).
 */
export const ACIK_UCLAR: readonly string[] = ['/api/health', '/api/version'];
/** Its key stays in the browser and it reads no session. Closed with Kazu's comments, which are all it is for here. */
export const ACIK_HESAP_SAYFASI = '/hesap/yz-anahtari';
const KAPALI_KOKLER: ReadonlySet<string> = new Set(['giris', 'kayit', 'parola-sifirla', 'hesap', 'odeme']);

/**
 * Where a closed address is sent: a route that answers 404 as the API does (outside /api, whose routes are the contract),
 * and an address without a page.
 */
export const KAPALI_UC = '/kapali/uc';
export const KAPALI_SAYFA = '/kapali';

/** One spelling for all: decoded until nothing changes, `\` as `/`, no empty or dot segments, lower case. */
function bolumler(yol: string): string[] {
  let y = yol;
  for (let i = 0; i < 5; i++) {
    let c: string;
    try {
      c = decodeURIComponent(y);
    } catch {
      break;
    }
    if (c === y) break;
    y = c;
  }
  const sonuc: string[] = [];
  for (const b of y.replaceAll('\\', '/').split('/')) {
    if (b === '..') sonuc.pop();
    else if (b !== '' && b !== '.') sonuc.push(b.toLowerCase());
  }
  return sonuc;
}

/** The path as it came in, without the site of an absolute target and without the query. */
export const hamYol = (url: string) =>
  url.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, '').replace(/[?#].*$/s, '');

/** The address to serve instead, or null when this one is open. `url` is the request target as it came in. */
export function kapaliHedef(url: string): string | null {
  const ham = hamYol(url);
  // Only the plain spelling is open; Next.js takes a trailing slash off the page itself.
  if (ACIK_UCLAR.includes(ham)) return null;
  if (ham.replace(/\/$/, '') === ACIK_HESAP_SAYFASI && kazuYorumuAcik()) return null;
  const [kok = ''] = bolumler(ham);
  if (kok === 'api') return KAPALI_UC;
  return KAPALI_KOKLER.has(kok) ? KAPALI_SAYFA : null;
}

/** All that is left of a request to a closed address: no session, no router or prefetch header. */
const KALAN_BASLIKLAR = ['host', 'x-forwarded-proto', 'accept-encoding', 'user-agent'];

const KURULU = Symbol.for('kazuist.server.hesapKapisi');

/** Installs the gate once per process. Node.js publishes this event before the server sees the request. */
export function hesapKapisiniKur(): void {
  const g = globalThis as typeof globalThis & { [KURULU]?: true };
  if (g[KURULU]) return;
  g[KURULU] = true;
  subscribe('http.server.request.start', (olay) => {
    const { request } = olay as { request: IncomingMessage };
    const hedef = kapaliHedef(request.url ?? '/');
    if (hedef === null) return;
    // Answered as a plain GET, so that neither the method nor a header can change the answer.
    const basliklar = request.headers;
    request.url = hedef;
    if (request.method !== 'HEAD') request.method = 'GET';
    request.headers = Object.fromEntries(
      KALAN_BASLIKLAR.filter((k) => basliklar[k] !== undefined).map((k) => [k, basliklar[k]]),
    );
    // The permanent redirect of www (next.config.ts) would send the visitor to the target above, and browsers keep it.
    if (basliklar.host) request.headers.host = basliklar.host.replace(/^www\./i, '');
  });
}
