import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { and, eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { schema } from '../db.ts';
import { authHandler, meGet } from '../handlers.ts';
import { rules } from '../rate-limit.ts';
import { stripPlan } from '../unproven.ts';
import { api, authReq, BASE, createHarness, freshIp, signUp, type Harness } from './harness.ts';

/** Address check after sign up (review A2): a mistyped address is corrected before it costs the account. */
let h: Harness;
const password = ['kestane', 'vapur', String(Date.now())].join('-');

beforeAll(async () => {
  h = await createHarness();
}, 60_000);
afterAll(async () => {
  await h.pg.close();
});
afterEach(() => {
  h.mailer.configured = true;
  h.mailer.failing = false;
});

const as = (token: string, path: string, body: unknown, headers: Record<string, string> = {}) =>
  authHandler(
    new Request(`${BASE}/api/auth${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: BASE,
        'x-forwarded-for': freshIp(),
        authorization: `Bearer ${token}`,
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  );
const ask = (token: string, newEmail: string) => as(token, '/email-otp/request-email-change', { newEmail });
const confirm = (token: string, newEmail: string, otp: string) =>
  as(token, '/email-otp/change-email', { newEmail, otp });
const userOf = async (email: string) =>
  (await h.db.select().from(schema.users).where(eq(schema.users.email, email)))[0];
const signIn = (email: string) => authHandler(authReq('/sign-in/email', { email, password }));

describe('mistyped address', () => {
  it('sign up, correction, code: the account moves to the right address and keeps its password', async () => {
    const wrong = 'ayse@gmial.example.invalid';
    const right = 'ayse@gmail.example.invalid';
    const { token } = await signUp(wrong, password);
    const other = (await signIn(wrong)).headers.get('set-auth-token') ?? '';
    const id = (await userOf(wrong))?.id ?? '';

    expect((await ask(token, right)).status).toBe(200);
    // Nothing changes before the code: neither a wrong code nor the request alone moves the account.
    expect((await confirm(token, right, '000000')).status).toBe(400);
    expect(await userOf(wrong)).toMatchObject({ id, emailVerified: false });
    const otp = h.mailer.last(right, 'change-email')?.code ?? '';
    expect(h.mailer.last(wrong, 'change-email')).toBeUndefined();
    expect((await confirm(token, right, otp)).status).toBe(200);

    expect(await userOf(right)).toMatchObject({ id, emailVerified: true });
    expect(await userOf(wrong)).toBeUndefined();
    expect((await meGet(api('/v1/me', token))).status).toBe(200);
    // Like an address check from the own session (#121): sessions from before the proof end, the password stays.
    expect((await meGet(api('/v1/me', other))).status).toBe(401);
    expect((await signIn(right)).status).toBe(200);
    expect((await signIn(wrong)).status).toBe(401);
    expect(h.hookCalls).toContain(`signup:${id}`);
    const audit = await h.db
      .select()
      .from(schema.auditLog)
      .where(
        and(eq(schema.auditLog.subjectId, id), eq(schema.auditLog.action, 'user.unproven_access_revoked')),
      );
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit)).not.toContain('example.invalid');

    // The point of it all: the reader can reset the password at the right address.
    await authHandler(authReq('/email-otp/request-password-reset', { email: right }));
    expect(h.mailer.last(right, 'forget-password')).toBeDefined();
  });

  it('a second correction works when the first one was wrong too', async () => {
    const { token } = await signUp('bir@yanlis.example.invalid', password);
    await ask(token, 'iki@yanlis.example.invalid');
    await ask(token, 'uc@dogru.example.invalid');
    const otp = h.mailer.last('uc@dogru.example.invalid', 'change-email')?.code ?? '';
    // The code belongs to one address.
    expect((await confirm(token, 'iki@yanlis.example.invalid', otp)).status).toBe(400);
    expect((await confirm(token, 'uc@dogru.example.invalid', otp)).status).toBe(200);
  });

  it('strips like a check from the own session', () => {
    expect(stripPlan('/email-otp/change-email', true)).toEqual(stripPlan('/email-otp/verify-email', true));
    expect(stripPlan('/email-otp/change-email', false)).toMatchObject({ password: true, sessions: 'all' });
  });
});

describe('who may correct an address', () => {
  it('a taken address: same answer, no mail, no change', async () => {
    const taken = 'baskasi@example.invalid';
    await signUp(taken, password);
    const { token } = await signUp('soran@example.invalid', password);
    const free = await ask(token, 'bos-adres@example.invalid');
    const res = await ask(token, taken);
    expect(res.status).toBe(free.status);
    expect(await res.text()).toBe(await free.text());
    expect(h.mailer.last(taken, 'change-email')).toBeUndefined();
    expect((await confirm(token, taken, '123456')).status).toBe(400);
    expect(await userOf('soran@example.invalid')).toBeDefined();
  });

  it('a code requested by one account is useless to another (IDOR)', async () => {
    const a = await signUp('idor-a@example.invalid', password);
    const b = await signUp('idor-b@example.invalid', password);
    const target = 'idor-hedef@example.invalid';
    await ask(a.token, target);
    const otp = h.mailer.last(target, 'change-email')?.code ?? '';
    expect((await confirm(b.token, target, otp)).status).toBe(400);
    expect(await userOf('idor-b@example.invalid')).toMatchObject({ emailVerified: false });
  });

  it('a proven address stays, even with a code requested before the proof', async () => {
    const email = 'kanitli@example.invalid';
    const next = 'kanitli-yeni@example.invalid';
    const { token } = await signUp(email, password);
    await ask(token, next);
    const old = h.mailer.last(next, 'change-email')?.code ?? '';
    await authHandler(authReq('/email-otp/send-verification-otp', { email, type: 'email-verification' }));
    const otp = h.mailer.last(email, 'email-verification')?.code;
    expect((await as(token, '/email-otp/verify-email', { email, otp })).status).toBe(200);
    for (const res of [await ask(token, next), await confirm(token, next, old)]) {
      expect(res.status).toBe(403);
      expect(await res.json()).toMatchObject({
        code: 'adres_dogrulanmis',
        message: tr.hata.adresDogrulanmis,
      });
    }
    expect(await userOf(email)).toBeDefined();
  });

  it('needs a session, and a cookie session needs our own origin', async () => {
    const body = { newEmail: 'x@example.invalid' };
    expect((await authHandler(authReq('/email-otp/request-email-change', body))).status).toBe(401);
    expect((await authHandler(authReq('/email-otp/change-email', { ...body, otp: '123456' }))).status).toBe(
      401,
    );
    const { res } = await signUp('koken@example.invalid', password);
    const cookie = (res.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
    const from = (origin: string, path: string) =>
      authHandler(
        new Request(`${BASE}/api/auth${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', origin, cookie, 'x-forwarded-for': freshIp() },
          body: JSON.stringify({ ...body, otp: '123456' }),
        }),
      );
    for (const path of ['/email-otp/request-email-change', '/email-otp/change-email'])
      expect((await from('https://evil.example', path)).status).toBe(403);
    expect((await from(BASE, '/email-otp/request-email-change')).status).toBe(200);
  });

  it('Better Auth e-mail change without a code stays closed', async () => {
    const { token } = await signUp('kapali@example.invalid', password);
    const res = await as(token, '/change-email', { newEmail: 'kapali-yeni@example.invalid' });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(await userOf('kapali@example.invalid')).toBeDefined();
  });
});

describe('mail limits and outages', () => {
  it('a correction answers 503 without a provider and when the provider fails, also for a taken address', async () => {
    const { token } = await signUp('kesinti@example.invalid', password);
    for (const broken of ['configured', 'failing'] as const) {
      h.mailer.configured = broken !== 'configured';
      h.mailer.failing = broken === 'failing';
      for (const to of ['kesinti-yeni@example.invalid', 'koken@example.invalid']) {
        const res = await ask(token, to);
        expect(res.status).toBe(503);
        expect(await res.json()).toMatchObject({ message: tr.hata.epostaYok });
      }
    }
  });

  it('an outage does not reveal which address has an account on the reset form', async () => {
    await signUp('kesinti-var@example.invalid', password);
    h.mailer.failing = true;
    for (const email of ['kesinti-var@example.invalid', 'kesinti-yok@example.invalid'])
      expect((await authHandler(authReq('/email-otp/request-password-reset', { email }))).status).toBe(503);
  });

  it('corrections count towards the code limit per IP; a sign up has its own', async () => {
    const ip = '203.0.113.40';
    const first = await authHandler(
      authReq('/sign-up/email', { email: 'sinir@example.invalid', password, name: 'A' }, ip),
    );
    const token = first.headers.get('set-auth-token') ?? '';
    const statuses: number[] = [];
    for (let i = 0; i <= rules.codeIp.limit; i++)
      statuses.push(
        (
          await as(
            token,
            '/email-otp/request-email-change',
            { newEmail: `s${i}@example.invalid` },
            {
              'x-forwarded-for': ip,
            },
          )
        ).status,
      );
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    for (let i = 1; i < rules.signUpIp.limit; i++) await h.ctx.limiter.check(rules.signUpIp, ip);
    const last = await authHandler(
      authReq('/sign-up/email', { email: 'sinir-son@example.invalid', password, name: 'A' }, ip),
    );
    expect(last.status).toBe(429);
  });
});
