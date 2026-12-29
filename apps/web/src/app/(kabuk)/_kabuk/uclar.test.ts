import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ertelenenModuller, kapatilabilirModuller } from './yayin.ts';

afterEach(() => vi.unstubAllEnvs());

/**
 * Every /v1 handler is on one of the two lists, so a new endpoint cannot be forgotten (ADR-0047): it closes with its
 * module, or it is open in every setting.
 */
const KAPANIR = [
  'GET search',
  'POST answers',
  'POST answers/prepare',
  'POST answers/verify',
  'GET records/[id]',
  'GET records/[id]/network',
  'GET norms/resolve',
  'GET citation-network',
  'GET decks',
  'GET decks/[id]/cards',
  'POST library',
  'POST templates/check',
  'POST templates/rules',
  'GET journals',
  'GET journals/[id]/rules',
  'POST abbreviations',
  'GET jobs/[id]',
  'POST writing-projects',
  'PATCH writing-projects/[id]',
  'POST writing-projects/[id]/docx-count',
  'POST writing-projects/[id]/progress',
  'PUT writing-projects/ayarlar',
];
/** Reading, downloading and deleting what an account already holds in a closed module. */
const KENDI_VERISI = [
  'GET library',
  'GET library/export',
  'DELETE library/[id]',
  'GET templates/rules/[id]',
  'DELETE templates/rules/[id]',
  'GET writing-projects',
  'GET writing-projects/[id]',
  'DELETE writing-projects/[id]',
  'GET writing-projects/ayarlar',
];
/** Account, payment, rights and staff endpoints, which belong to no module. `kazu-documents` has its own switch. */
const MODULSUZ =
  /^\w+ (admin|checkout|coupons|invoices|kazu-documents|kvkk-requests|me|notifications|prices|professions|push|refund-requests|subscriptions|takedown-requests|wallet|webhooks)(\/|$)/;

const kok = fileURLToPath(new URL('../../api/v1/', import.meta.url));
type Uc = (r: Request, c: { params: Promise<Record<string, string>> }) => Promise<Response>;
const dosyalar = readdirSync(kok, { recursive: true, encoding: 'utf8' }).filter((d) =>
  d.endsWith('route.ts'),
);
const YONTEM = /^(GET|POST|PUT|PATCH|DELETE)$/;
const uclar = async () => {
  const hepsi = new Map<string, Uc>();
  for (const d of dosyalar) {
    const m = (await import(/* @vite-ignore */ `${kok}${d}`)) as Record<string, Uc>;
    for (const [ad, uc] of Object.entries(m))
      if (YONTEM.test(ad)) hepsi.set(`${ad} ${d.replace(/\/route\.ts$/, '')}`, uc);
  }
  return hepsi;
};
const cagir = (ad: string, uc: Uc) => {
  const [method = 'GET', yol = ''] = ad.split(' ');
  const id = '00000000-0000-4000-8000-000000000000';
  return uc(
    new Request(`http://localhost/api/v1/${yol.replace('[id]', id)}?q=kira`, {
      method,
      ...(method === 'GET' ? {} : { body: '{}' }),
    }),
    { params: Promise.resolve({ id }) },
  );
};

describe('endpoints and the module flag', () => {
  it('knows every handler', async () => {
    const adlar = [...(await uclar()).keys()];
    expect(adlar.filter((a) => !MODULSUZ.test(a)).sort()).toEqual([...KAPANIR, ...KENDI_VERISI].sort());
  }, 60_000);

  it('answers 404 for a closed module before the session, the body and the database', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KAZUIST_ENV', 'production');
    vi.stubEnv('KAZUIST_HESAP', '1');
    vi.stubEnv('DATABASE_URL', '');
    vi.stubEnv('KAZUIST_MODULLER', kapatilabilirModuller.map((m) => `-${m}`).join(','));
    const hepsi = await uclar();
    for (const ad of KAPANIR) {
      const uc = hepsi.get(ad);
      if (!uc) throw new Error(ad);
      const r = await cagir(ad, uc);
      expect(r.status, ad).toBe(404);
      expect(((await r.json()) as { code: string }).code, ad).toBe('not_found');
    }
  }, 60_000);

  it('opens with the module: the same handlers answer something else', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KAZUIST_ENV', 'production');
    vi.stubEnv('KAZUIST_HESAP', '1');
    vi.stubEnv('KAZUIST_MODULLER', ertelenenModuller.join(','));
    const kapi = await import('./modul-ucu.ts');
    const uc = kapi.modulUcu(['yazma', 'kalemcik'], () => new Response(null, { status: 204 }));
    expect((await uc()).status).toBe(204);
    vi.stubEnv('KAZUIST_MODULLER', '-yazma');
    expect((await uc()).status).toBe(404);
    // One open module is enough for an endpoint that two of them use.
    vi.stubEnv('KAZUIST_MODULLER', '-yazma,kalemcik');
    expect((await uc()).status).toBe(204);
  });
});
