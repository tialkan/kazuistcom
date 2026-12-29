import { format } from 'node:util';
import {
  KAZU_BODY_MAX_BYTES,
  KAZU_MAX_DRAFTS,
  KazuDocument,
  KazuDocumentMeta,
  KazuVersionConflict,
} from '@kazuist/contracts';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as itemRoute from '@/app/api/v1/kazu-documents/[id]/route.ts';
import * as listRoute from '@/app/api/v1/kazu-documents/route.ts';
import { schema } from '@/server/auth/db.ts';
import { meExport } from '@/server/auth/handlers.ts';
import { BASE, api, createHarness, params, signUp, type Harness } from '@/server/auth/__tests__/harness.ts';
import { KAZU_ACCOUNT_MAX_BYTES, storableJson } from '../documents.ts';
import { kazuRates } from '../handlers.ts';

/** /api/v1/kazu-documents (contract v1.7, ADR-0042) through the route files, on PGlite with every migration. */
let h: Harness;
let a: string;
let b: string;
let seq = 0;

beforeAll(async () => {
  h = await createHarness();
}, 60_000);
afterAll(async () => {
  await h.pg.close();
});
/** Fresh accounts per case: the draft limit and the rate limits are per user. */
beforeEach(async () => {
  a = await verified(`kazu-a-${++seq}@example.invalid`);
  b = await verified(`kazu-b-${seq}@example.invalid`);
});
afterEach(() => vi.unstubAllEnvs());

/** A new document needs a proven address (ADR-0042, review of 25 December 2026). */
const prove = (email: string) =>
  h.db.update(schema.users).set({ emailVerified: true }).where(eq(schema.users.email, email));
async function verified(email: string): Promise<string> {
  const { token } = await signUp(email);
  await prove(email);
  return token;
}

const URL_ = '/v1/kazu-documents';
const send = (method: string, json?: unknown): RequestInit => ({
  method,
  ...(json === undefined ? {} : { body: JSON.stringify(json) }),
});
const list = (token: string | null) => listRoute.GET(api(URL_, token));
const post = (token: string | null, json: unknown) => listRoute.POST(api(URL_, token, send('POST', json)));
const get = (token: string | null, id: string) => itemRoute.GET(api(`${URL_}/${id}`, token), params({ id }));
const put = (token: string | null, id: string, json: unknown) =>
  itemRoute.PUT(api(`${URL_}/${id}`, token, send('PUT', json)), params({ id }));
const del = (token: string | null, id: string) =>
  itemRoute.DELETE(api(`${URL_}/${id}`, token, send('DELETE')), params({ id }));

const doc = (text = 'Giriş metni') => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
});
const draft = (title = 'Tez taslağı', text?: string) => ({
  kind: 'taslak',
  title,
  body: { tur: 'tez', govde: doc(text), calisma: { iddia: { sorun: 's' }, tur: 1 } },
});
const roadMap = {
  kind: 'yolculuk',
  title: '',
  body: { asama: 'konu', kararlar: [{ soru: 'alan', cevap: 'ceza' }] },
};

async function created(token: string, input: unknown): Promise<KazuDocumentMeta> {
  const r = await post(token, input);
  expect(r.status, await r.clone().text()).toBe(201);
  return KazuDocumentMeta.parse(await r.json());
}
const read = async (token: string, id: string) => {
  const r = await get(token, id);
  expect(r.status).toBe(200);
  return KazuDocument.parse(await r.json());
};
const code = async (r: Response) => ({ status: r.status, code: ((await r.json()) as { code: string }).code });

describe('create, list, read, update, delete', () => {
  it('needs a session', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    for (const r of [
      await list(null),
      await post(null, draft()),
      await get(null, id),
      await put(null, id, { ...draft(), baseVersion: 1 }),
      await del(null, id),
    ])
      expect(await code(r)).toEqual({ status: 401, code: 'unauthorized' });
  });

  it('takes a cookie write only from our own origin', async () => {
    const { res } = await signUp(`kazu-cerez-${seq}@example.invalid`);
    await prove(`kazu-cerez-${seq}@example.invalid`);
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
    const from = (origin: string) =>
      listRoute.POST(
        new Request(`${BASE}/api${URL_}`, {
          method: 'POST',
          headers: { cookie, origin },
          body: JSON.stringify(draft()),
        }),
      );
    expect(await code(await from('https://baska.example.invalid'))).toEqual({
      status: 403,
      code: 'forbidden',
    });
    expect((await from(BASE)).status).toBe(201);
  });

  it('runs the whole life of a document', async () => {
    const t = await created(a, draft());
    expect(t).toMatchObject({ kind: 'taslak', title: 'Tez taslağı', version: 1 });
    const y = await created(a, roadMap);
    expect(await read(a, t.id)).toEqual({ ...t, body: draft().body });
    expect(await read(a, y.id)).toEqual({ ...y, body: roadMap.body });

    h.clock.now = new Date(h.clock.now.getTime() + 60_000);
    const r = await put(a, t.id, { ...draft('Yeni başlık', 'Yeni metin'), baseVersion: 1 });
    expect(r.status).toBe(200);
    const saved = KazuDocumentMeta.parse(await r.json());
    expect(saved).toEqual({
      ...t,
      title: 'Yeni başlık',
      version: 2,
      updatedAt: h.clock.now.toISOString(),
    });
    expect((await read(a, t.id)).body).toEqual(draft('', 'Yeni metin').body);

    // Last changed first, no body in the list.
    expect(await (await list(a)).json()).toEqual([saved, y]);

    const d = await del(a, t.id);
    expect(d.status).toBe(204);
    expect(d.headers.get('cache-control')).toBe('no-store');
    expect(await code(await get(a, t.id))).toEqual({ status: 404, code: 'not_found' });
    expect(await code(await del(a, t.id))).toEqual({ status: 404, code: 'not_found' });
    expect(await code(await put(a, t.id, { ...draft(), baseVersion: 2 }))).toEqual({
      status: 404,
      code: 'not_found',
    });
  });

  it("answers 404 for another user's document and leaves it as it was", async () => {
    const t = await created(a, draft());
    for (const r of [
      await get(b, t.id),
      await put(b, t.id, { ...draft('Ele geçirildi'), baseVersion: 1 }),
      // A wrong version or kind must not tell that the document exists either.
      await put(b, t.id, { ...draft(), baseVersion: 9 }),
      await put(b, t.id, { ...roadMap, baseVersion: 1 }),
      await del(b, t.id),
    ])
      expect(await code(r)).toEqual({ status: 404, code: 'not_found' });
    expect(await (await list(b)).json()).toEqual([]);
    expect(await read(a, t.id)).toMatchObject({ title: 'Tez taslağı', version: 1 });
    expect((await get(a, 'degil')).status).toBe(404);
    expect((await put(a, 'degil', { ...draft(), baseVersion: 1 })).status).toBe(404);
  });
});

describe('two tabs or devices', () => {
  it('a stale baseVersion gets 409 with the current version and overwrites nothing', async () => {
    const t = await created(a, draft());
    expect((await put(a, t.id, { ...draft('Birinci sekme', 'birinci'), baseVersion: 1 })).status).toBe(200);
    const r = await put(a, t.id, { ...draft('İkinci sekme', 'ikinci'), baseVersion: 1 });
    expect(r.status).toBe(409);
    const c = KazuVersionConflict.parse(await r.json());
    expect(c.currentVersion).toBe(2);
    expect(c.message).toMatch(/başka bir sekmede/);
    expect(await read(a, t.id)).toMatchObject({
      title: 'Birinci sekme',
      version: 2,
      body: draft('', 'birinci').body,
    });
    // Based on the version it was told about, the second tab can save.
    const again = await put(a, t.id, { ...draft('İkinci sekme'), baseVersion: c.currentVersion });
    expect(KazuDocumentMeta.parse(await again.json()).version).toBe(3);
    // A version the server never had is stale too.
    expect((await put(a, t.id, { ...draft(), baseVersion: 40 })).status).toBe(409);
  });

  it('of updates sent at the same moment exactly one is written', async () => {
    const t = await created(a, draft());
    const names = ['bir', 'iki', 'üç', 'dört'];
    const answers = await Promise.all(names.map((n) => put(a, t.id, { ...draft(n, n), baseVersion: 1 })));
    expect(answers.map((r) => r.status).sort()).toEqual([200, 409, 409, 409]);
    const winner = names[answers.findIndex((r) => r.status === 200)] as string;
    expect(await read(a, t.id)).toMatchObject({ title: winner, version: 2, body: draft('', winner).body });
  });

  it('refuses the body of the other kind', async () => {
    const t = await created(a, draft());
    expect(await code(await put(a, t.id, { ...roadMap, baseVersion: 1 }))).toEqual({
      status: 400,
      code: 'bad_request',
    });
    expect((await read(a, t.id)).version).toBe(1);
  });
});

describe('closed in production until KAZUIST_KAZU_HESAP=1', () => {
  const every = async (token: string | null, id: string) => [
    await list(token),
    await post(token, draft()),
    await get(token, id),
    await put(token, id, { ...draft(), baseVersion: 1 }),
    await del(token, id),
  ];

  it('answers 404 on all five, with and without a session, and stores nothing', async () => {
    const t = await created(a, draft());
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('KAZUIST_ENV', 'production');
    vi.stubEnv('KAZUIST_HESAP', '1');
    vi.stubEnv('KAZUIST_KAZU_HESAP', '');
    for (const token of [a, null])
      for (const r of await every(token, t.id))
        expect(await code(r)).toEqual({ status: 404, code: 'not_found' });
    vi.stubEnv('KAZUIST_KAZU_HESAP', '1');
    expect((await read(a, t.id)).version).toBe(1);
    expect((await (await list(a)).json()) as unknown[]).toHaveLength(1);
  });
});

/** Text PostgreSQL cannot compress much. */
function noise(length: number): string {
  let s = '';
  while (s.length < length) s += Math.random().toString(36).slice(2);
  return s.slice(0, length);
}

describe('limits', () => {
  it('needs a proven address for a new document; an existing one can still be read, saved and deleted', async () => {
    const email = `kazu-adres-${seq}@example.invalid`;
    const { token } = await signUp(email);
    const r = await post(token, draft());
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({ code: 'conflict', message: expect.stringMatching(/doğrula/) });
    expect(await (await list(token)).json()).toEqual([]);
    await prove(email);
    const t = await created(token, draft());
    await h.db.update(schema.users).set({ emailVerified: false }).where(eq(schema.users.email, email));
    expect((await put(token, t.id, { ...draft('b'), baseVersion: 1 })).status).toBe(200);
    expect((await read(token, t.id)).title).toBe('b');
    expect((await del(token, t.id)).status).toBe(204);
  });

  it('holds a total size per account; a full account can read, shrink and delete, and starts again after it', async () => {
    const big = noise(KAZU_BODY_MAX_BYTES - 1000);
    const ids: string[] = [];
    let refused: Response | undefined;
    for (let i = 0; i < KAZU_MAX_DRAFTS && !refused; i++) {
      const r = await post(a, draft(`t${i}`, big));
      if (r.status === 201) ids.push(((await r.json()) as KazuDocumentMeta).id);
      else refused = r;
    }
    expect(refused?.status).toBe(409);
    expect(await refused?.json()).toMatchObject({
      code: 'conflict',
      message: expect.stringMatching(/10 MB/),
    });
    expect(ids.length * KAZU_BODY_MAX_BYTES).toBeLessThanOrEqual(
      KAZU_ACCOUNT_MAX_BYTES + KAZU_BODY_MAX_BYTES,
    );
    // Small documents that grow later meet the same limit.
    const small = await created(a, draft('küçük'));
    const grown = await put(a, small.id, { ...draft('büyük', big), baseVersion: 1 });
    expect(await code(grown)).toEqual({ status: 413, code: 'payload_too_large' });
    expect(await read(a, small.id)).toMatchObject({ title: 'küçük', version: 1 });
    // A stale version is still a conflict, never a size answer.
    expect((await put(a, small.id, { ...draft('x', big), baseVersion: 9 })).status).toBe(409);
    const [first, second] = ids as [string, string];
    expect((await read(a, first)).title).toBe('t0');
    expect((await put(a, first, { ...draft('kısaldı'), baseVersion: 1 })).status).toBe(200);
    expect((await del(a, second)).status).toBe(204);
    expect((await put(a, small.id, { ...draft('büyük', big), baseVersion: 1 })).status).toBe(200);
    // Nobody else is affected.
    await created(b, draft('', big));
  });

  it('holds one road map per user', async () => {
    const [x, y] = await Promise.all([post(a, roadMap), post(a, roadMap)]);
    expect([x.status, y.status].sort()).toEqual([201, 409]);
    expect(await code(await post(a, roadMap))).toEqual({ status: 409, code: 'conflict' });
    await created(b, roadMap);
    // Deleting it makes room for a new one.
    const [only] = (await (await list(a)).json()) as KazuDocumentMeta[];
    expect((await del(a, only?.id as string)).status).toBe(204);
    await created(a, roadMap);
  });

  it('holds a limited number of drafts; the road map does not count', async () => {
    await created(a, roadMap);
    for (let i = 1; i < KAZU_MAX_DRAFTS; i++) await created(a, draft(`Taslak ${i}`));
    const last = await Promise.all([post(a, draft()), post(a, draft())]);
    expect(last.map((r) => r.status).sort()).toEqual([201, 409]);
    const r = await post(a, draft());
    expect(r.status).toBe(409);
    expect(((await r.json()) as { message: string }).message).toContain(`${KAZU_MAX_DRAFTS} taslak`);
    expect((await (await list(a)).json()) as unknown[]).toHaveLength(KAZU_MAX_DRAFTS + 1);
    await created(b, draft());
  });

  it('takes a body of 2 MB and refuses a larger one with 413', async () => {
    const empty = storableJson(draft('', '').body).length;
    // Two bytes a letter: the limit is bytes, not characters.
    const full = 'ş'.repeat(Math.floor((KAZU_BODY_MAX_BYTES - empty) / 2));
    const t = await created(a, draft('x'.repeat(200), full));
    expect((await read(a, t.id)).body).toEqual(draft('', full).body);
    for (const r of [
      await post(a, draft('', `${full}şş`)),
      await put(a, t.id, { ...draft('', `${full}şş`), baseVersion: 1 }),
      // Far over the limit: stopped while reading, before it is parsed.
      await post(a, draft('', full + full)),
    ])
      expect(await code(r)).toEqual({ status: 413, code: 'payload_too_large' });
    expect((await read(a, t.id)).version).toBe(1);
  });

  it('stops reading a streamed request at the limit, without a Content-Length', async () => {
    let pulled = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled += 1;
        c.enqueue(new Uint8Array(64 * 1024).fill(32));
      },
    });
    const req = new Request(`${BASE}/api${URL_}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${a}`, 'x-forwarded-for': '10.9.9.9' },
      body,
      duplex: 'half',
    } as RequestInit);
    expect((await listRoute.POST(req)).status).toBe(413);
    expect(pulled).toBeLessThan(40);
  });

  it('refuses a malformed request with 400', async () => {
    const t = await created(a, draft());
    const text = (body: string) => listRoute.POST(api(URL_, a, { method: 'POST', body }));
    for (const r of [
      await text('{'),
      await text(''),
      await post(a, null),
      await post(a, { ...draft(), ekstra: 1 }),
      await post(a, { ...draft(), title: 'x'.repeat(201) }),
      await post(a, { ...draft(), body: { tur: 'tez', govde: { type: 'paragraph' } } }),
      await post(a, { ...roadMap, body: [] }),
      await text(`{"kind":"yolculuk","title":"","body":{"x":${'['.repeat(50_000)}${']'.repeat(50_000)}}}`),
      await put(a, t.id, draft()),
      await put(a, t.id, { ...draft(), baseVersion: 2 ** 31 }),
    ])
      expect(await code(r)).toEqual({ status: 400, code: 'bad_request' });
  });

  it('limits writes per user', async () => {
    const id = '00000000-0000-4000-8000-000000000000';
    for (let i = 0; i < kazuRates.write.limit; i++) expect((await del(a, id)).status).toBe(404);
    const r = await del(a, id);
    expect(r.status).toBe(429);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
    expect((await list(a)).status).toBe(200);
  });
});

describe('nothing the user wrote is lost', () => {
  it('keeps fields this version does not know, at every level', async () => {
    const body = {
      tur: 'yeni-tur',
      iddia: { sorun: 'eski taslak alanı' },
      govde: {
        type: 'doc',
        attrs: { dil: 'tr' },
        content: [
          { type: 'dipnot', attrs: { id: 'p1', no: 1.5 }, veri: [null, true, { x: '' }], content: [] },
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'a', marks: [{ type: 'yeni', attrs: { r: 1 } }] }],
          },
        ],
      },
      calisma: { kaynaklar: [], ileride: { ic: { daha: 1 } } },
    };
    const t = await created(a, { kind: 'taslak', title: '', body });
    expect((await read(a, t.id)).body).toEqual(body);
    const next = { ...body, enYeni: 1 };
    expect((await put(a, t.id, { kind: 'taslak', title: '', body: next, baseVersion: 1 })).status).toBe(200);
    expect((await read(a, t.id)).body).toEqual(next);
  });

  it('saves text with characters PostgreSQL cannot hold: U+0000 goes, a lone surrogate becomes U+FFFD', async () => {
    const t = await created(a, draft('Baş\0lık \ud83d', 'a\0b \ud83d c \udc00 d 😀 \\u0000 \\\0 "ğ"'));
    expect(t.title).toBe('Başlık \ufffd');
    expect((await read(a, t.id)).body).toEqual(draft('', 'ab \ufffd c \ufffd d 😀 \\u0000 \\ "ğ"').body);
  });
});

describe('KVKK m.11 export', () => {
  it('holds the documents of the caller with their text, in JSON and CSV, and of nobody else', async () => {
    const t = await created(a, draft('Dışa aktarılan', 'Yayımlanmamış tez metni'));
    h.clock.now = new Date(h.clock.now.getTime() + 60_000);
    const y = await created(a, roadMap);
    await created(b, draft('Başkasının tezi', 'başkasının metni'));
    const res = await meExport(api('/v1/me/export?format=json', a));
    expect(res.headers.get('content-type')).toBe('application/json');
    expect(res.headers.get('content-disposition')).toMatch(/kazuist-verilerim-.*\.json/);
    const text = await res.text();
    const data = JSON.parse(text) as { user: { email: string }; kazuDocuments: unknown[] };
    expect(data.user.email).toMatch(/^kazu-a-/);
    expect(data.kazuDocuments.map((d) => KazuDocument.parse(d))).toEqual([
      { ...y, body: roadMap.body },
      { ...t, body: draft('', 'Yayımlanmamış tez metni').body },
    ]);
    const csv = await (await meExport(api('/v1/me/export?format=csv', a))).text();
    expect(csv).toContain('"kazuDocuments","1","title","Dışa aktarılan"');
    expect(csv).toContain('Yayımlanmamış tez metni');
    expect(csv.endsWith('\r\n')).toBe(true);
    expect(text + csv).not.toMatch(/başkasının/i);
  });

  it('is valid without any document', async () => {
    const r = await meExport(api('/v1/me/export', a));
    expect(await r.json()).toMatchObject({ kazuDocuments: [] });
  });
});

describe('logs and errors', () => {
  it('carry neither title nor text when the database refuses a write', async () => {
    const t = await created(a, draft());
    await h.pg.exec(`
      create function test_refuse_kazu() returns trigger language plpgsql as $$
      begin raise exception 'refused % %', new.title, new.body; end $$;
      create trigger test_refuse_kazu before insert or update on kazu_documents
        for each row execute function test_refuse_kazu();
    `);
    const out: string[] = [];
    for (const m of ['log', 'info', 'warn', 'error', 'debug'] as const)
      vi.spyOn(console, m).mockImplementation((...args: unknown[]) => void out.push(format(...args)));
    try {
      const secret = draft('GizliBaşlık', 'GizliMetin');
      // The raw error does carry both; that is why it must not be logged as it is.
      const raw = await h.db
        .update(schema.kazuDocuments)
        .set({ title: 'GizliBaşlık', body: secret.body })
        .where(eq(schema.kazuDocuments.id, t.id))
        .catch((e: unknown) => format(e));
      expect(raw).toMatch(/GizliBaşlık[^]*GizliMetin/);
      let answers = '';
      for (const r of [await post(a, secret), await put(a, t.id, { ...secret, baseVersion: 1 })]) {
        expect(r.status).toBe(500);
        answers += await r.text();
      }
      const lines = out.map((l) => JSON.parse(l) as { at: string; code: string });
      expect(lines.map((l) => [l.at, l.code])).toEqual([
        ['api', 'P0001'],
        ['api', 'P0001'],
      ]);
      expect(out.join('\n') + answers).not.toMatch(/Gizli|refused/);
    } finally {
      vi.restoreAllMocks();
      await h.pg.exec('drop trigger test_refuse_kazu on kazu_documents; drop function test_refuse_kazu()');
    }
  });
});
