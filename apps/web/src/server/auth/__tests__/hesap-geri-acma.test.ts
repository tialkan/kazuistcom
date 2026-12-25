import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { schema } from '../db.ts';
import { authHandler, meDelete, meGet } from '../handlers.ts';
import { restoreHeader } from '../restore-header.ts';
import { restoreAccount } from '../restore.ts';
import { api, authReq, createHarness, freshIp, signUp, type Harness } from './harness.ts';

/** The path is a variable on purpose: a typed import pulls the worker's dependencies into the type check of the web image. */
const purgePath = new URL('../../../../../worker-node/src/account/purge.ts', import.meta.url).href;
const { purgeAccount, tombstoneEmail } = (await import(/* @vite-ignore */ purgePath)) as {
  purgeAccount: (
    deps: { db: unknown; secret: string },
    payload: { userId: string },
  ) => Promise<{ status: string; reason?: string }>;
  tombstoneEmail: (userId: string) => string;
};

/** A closed account can be opened again by the owner of its address until the purge (review of 25 December 2026, B5). */
let h: Harness;
beforeAll(async () => {
  h = await createHarness();
}, 120_000);
afterAll(async () => {
  await h.pg.close();
});
const good = 'parola-cok-gizli-1';
let n = 0;
let email = '';
let id = '';
beforeEach(async () => {
  h.clock.now = new Date();
  email = `geri-${++n}@example.invalid`;
  const { token } = await signUp(email);
  id = ((await (await meGet(api('/v1/me', token))).json()) as { id: string }).id;
  await h.db.update(schema.users).set({ emailVerified: true }).where(eq(schema.users.id, id));
  await h.db
    .insert(schema.kazuDocuments)
    .values({ userId: id, kind: 'taslak', title: 'Tez', body: { v: 1 } });
  const r = await meDelete(api('/v1/me', token, { method: 'DELETE', body: '{"requestRefund":false}' }));
  expect(r.status).toBe(202);
});

const askCode = async () => {
  const r = await authHandler(authReq('/email-otp/send-verification-otp', { email, type: 'sign-in' }));
  expect(r.status).toBe(200);
  return h.mailer.last(email)?.code as string;
};
const enter = (otp: string, restore = false) => {
  const req = authReq('/sign-in/email-otp', { email, otp }, freshIp());
  if (restore) req.headers.set(restoreHeader, '1');
  return authHandler(req);
};
const user = async () => (await h.db.select().from(schema.users).where(eq(schema.users.id, id)))[0];
const purgeJobs = () =>
  h.db
    .select()
    .from(schema.jobs)
    .where(and(eq(schema.jobs.type, 'account.purge'), eq(schema.jobs.dedupeKey, `account.purge:${id}`)));
const later = (days: number) => (h.clock.now = new Date(h.clock.now.getTime() + days * 86_400_000));
const lastDay = (from = h.clock.now) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'Europe/Istanbul' }).format(
    new Date(from.getTime() + 14 * 86_400_000),
  );

describe('a closed account', () => {
  it('is offered back to whoever proves the address, and stays closed until they say so', async () => {
    const until = lastDay();
    const otp = await askCode();
    const offer = await enter(otp);
    expect(offer.status).toBe(403);
    expect(await offer.json()).toEqual({
      code: 'hesap_geri_acilabilir',
      message: tr.hata.hesapGeriAcilabilir.replace('{tarih}', until),
    });
    expect(offer.headers.getSetCookie().join()).not.toContain('session_token');
    expect((await user())?.deletedAt).not.toBeNull();
    expect(await purgeJobs()).toHaveLength(1);

    // The same code, with the choice.
    const back = await enter(otp, true);
    expect(back.status, await back.clone().text()).toBe(200);
    const token = back.headers.get('set-auth-token');
    const me = (await (await meGet(api('/v1/me', token))).json()) as { id: string };
    expect(me.id).toBe(id);
    expect(await user()).toMatchObject({ deletedAt: null, deletionRequestRefund: true });
    expect(await purgeJobs()).toEqual([]);
    expect(await h.db.$count(schema.kazuDocuments, eq(schema.kazuDocuments.userId, id))).toBe(1);
    const audit = await h.db.select().from(schema.auditLog).where(eq(schema.auditLog.subjectId, id));
    expect(audit.map((a) => a.action)).toContain('user.deletion_cancelled');
    // Open like any account: the password works, the code is spent.
    expect((await authHandler(authReq('/sign-in/email', { email, password: good }))).status).toBe(200);
    expect((await enter(otp)).status).toBe(400);
  });

  it('is not named to somebody without the code, and a wrong one opens nothing', async () => {
    await askCode();
    const other = `geri-yok-${n}@example.invalid`;
    await authHandler(authReq('/email-otp/send-verification-otp', { email: other, type: 'sign-in' }));
    const wrong = await enter('000000', true);
    const unknown = await authHandler(authReq('/sign-in/email-otp', { email: other, otp: '000000' }));
    expect(wrong.status).toBe(unknown.status);
    expect(await wrong.json()).toEqual(await unknown.json());
    for (let i = 0; i < 6; i++) await enter('000000', true);
    // Five wrong codes spend the right one too.
    expect((await enter(h.mailer.last(email)?.code as string, true)).status).not.toBe(200);
    expect((await user())?.deletedAt).not.toBeNull();
  });

  it('answers the right password with the way back, the wrong one like any other', async () => {
    const wrong = await authHandler(authReq('/sign-in/email', { email, password: 'yanlis' }));
    expect(wrong.status).toBe(401);
    expect(await wrong.text()).not.toContain('hesap_');
    const right = await authHandler(authReq('/sign-in/email', { email, password: good }));
    expect(right.status).toBe(403);
    expect(await right.json()).toEqual({ code: 'hesap_kapali', message: tr.hata.hesapKapali });
    expect((await user())?.deletedAt).not.toBeNull();
  });

  it('is past the last day no longer offered; after the purge the address opens a new account', async () => {
    later(14.01);
    const otp = await askCode();
    for (const restore of [false, true]) {
      const r = await enter(otp, restore);
      expect(r.status).toBe(403);
      expect(await r.json()).toEqual({ code: 'hesap_siliniyor', message: tr.hata.hesapSiliniyor });
    }
    expect((await user())?.deletedAt).not.toBeNull();
    const q = { query: async (s: string, p?: unknown[]) => h.pg.query(s, p) };
    const purged = await purgeAccount({ db: q, secret: 's' }, { userId: id });
    expect(purged.status).not.toBe('skipped');
    expect((await enter(await askCode(), true)).status).toBe(200);
    const [fresh] = await h.db.select().from(schema.users).where(eq(schema.users.email, email));
    expect(fresh?.id).not.toBe(id);
    expect([undefined, tombstoneEmail(id)]).toContain((await user())?.email);
  });

  it('is not purged by a job that had already started when it came back', async () => {
    await enter(await askCode(), true);
    const q = { query: async (s: string, p?: unknown[]) => h.pg.query(s, p) };
    expect(await purgeAccount({ db: q, secret: 's' }, { userId: id })).toEqual({
      status: 'skipped',
      reason: 'not_deleted',
    });
  });

  it('does not reopen what the purge has left of an account', async () => {
    await h.db
      .update(schema.users)
      .set({ email: tombstoneEmail(id) })
      .where(eq(schema.users.id, id));
    await restoreAccount(h.db, 's', { id, email }, 14, h.clock.now);
    expect((await user())?.deletedAt).not.toBeNull();
  });

  it('can be closed again, with a new last day', async () => {
    const back = await enter(await askCode(), true);
    const token = back.headers.get('set-auth-token');
    later(3);
    expect((await meDelete(api('/v1/me', token, { method: 'DELETE' }))).status).toBe(202);
    const [job] = await purgeJobs();
    expect(job?.runAfter.getTime()).toBe(h.clock.now.getTime() + 14 * 86_400_000);
  });
});

describe('the mail after closing', () => {
  it('goes to a proven address and names the last day', () => {
    expect(h.mailer.texts.filter((t) => t.to === email)).toEqual([
      {
        to: email,
        subject: tr.eposta.hesapKapandi.konu,
        text: tr.eposta.hesapKapandi.metin.replace('{tarih}', lastDay()),
      },
    ]);
  });

  it('does not go to an unproven one, and a failing provider does not stop the deletion', async () => {
    const a = await signUp('geri-kanitsiz@example.invalid');
    expect((await meDelete(api('/v1/me', a.token, { method: 'DELETE' }))).status).toBe(202);
    expect(h.mailer.texts.some((t) => t.to === 'geri-kanitsiz@example.invalid')).toBe(false);
    const b = await signUp('geri-ariza@example.invalid');
    await h.db
      .update(schema.users)
      .set({ emailVerified: true })
      .where(eq(schema.users.email, 'geri-ariza@example.invalid'));
    h.mailer.failing = true;
    expect((await meDelete(api('/v1/me', b.token, { method: 'DELETE' }))).status).toBe(202);
    h.mailer.failing = false;
  });
});
