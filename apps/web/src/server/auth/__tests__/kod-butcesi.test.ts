import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { schema } from '../db.ts';
import { authHandler, eduStart, kvkkGuestPost } from '../handlers.ts';
import { MailBudget, mailLimitsFromEnv } from '../mail-budget.ts';
import { MemoryRateLimitStore, RateLimiter } from '../rate-limit.ts';
import { api, authReq, createHarness, freshIp, signUp, BASE, type Harness } from './harness.ts';

/** Limits on code mails per recipient, per IP and for the whole site (review of 25 December 2026, B4). */
let h: Harness;
beforeAll(async () => {
  h = await createHarness({ config: { staffNoticeEmail: 'kurum@example.invalid' } });
}, 120_000);
afterAll(async () => {
  await h.pg.close();
});
let n = 0;
beforeEach(() => {
  // A new day: every counter starts again.
  h.clock.now = new Date(h.clock.now.getTime() + 25 * 3_600_000);
  h.mailer.sent.length = 0;
  h.mailer.texts.length = 0;
  h.ctx.mailBudget.limits = { siteDaily: 100, recipientHourly: 5, recipientDaily: 10 };
});
const fresh = () => `butce-${++n}@example.invalid`;
const hours = (x: number) => (h.clock.now = new Date(h.clock.now.getTime() + x * 3_600_000));

const code = (email: string, ip = freshIp(), type = 'sign-in') =>
  authHandler(authReq('/email-otp/send-verification-otp', { email, type }, ip));
const reset = (email: string, ip = freshIp()) =>
  authHandler(authReq('/email-otp/request-password-reset', { email }, ip));
const answer = async (r: Response) => ({
  status: r.status,
  retry: r.headers.get('retry-after'),
  body: { ...((await r.json()) as Record<string, unknown>), requestId: undefined },
});

describe('one recipient', () => {
  it('gets five codes an hour whatever the number of IPs, then 429 with our own text', async () => {
    const to = fresh();
    const r = [];
    for (let i = 0; i < 8; i++) r.push(await code(to));
    expect(r.map((x) => x.status)).toEqual([200, 200, 200, 200, 200, 429, 429, 429]);
    expect(h.mailer.sent.filter((m) => m.to === to)).toHaveLength(5);
    const last = await answer(r[5] as Response);
    expect(last.body).toEqual({ code: 'rate_limited', message: tr.hata.kodCokFazla });
    expect(Number(last.retry)).toBeGreaterThan(3500);
    // Everybody else goes on, and so does this address after the hour.
    expect((await code(fresh())).status).toBe(200);
    hours(1.01);
    expect((await code(to)).status).toBe(200);
  });

  it('counts sign in, address check and reset codes, letter case and +tags together', async () => {
    const to = `kutu-${++n}@example.invalid`;
    await signUp(to);
    const tagged = to.replace('@', '+etiket@');
    const r = [
      await code(to),
      await code(to.toUpperCase(), freshIp(), 'email-verification'),
      await reset(to),
      await code(tagged),
      await code(to, freshIp(), 'forget-password'),
      await reset(to),
    ];
    expect(r.map((x) => x.status)).toEqual([200, 200, 200, 200, 200, 429]);
  });

  it('gets ten codes a day', async () => {
    const to = fresh();
    let ok = 0;
    for (let hour = 0; hour < 6; hour++) {
      for (let i = 0; i < 5; i++) if ((await code(to)).status === 200) ok++;
      hours(1.01);
    }
    expect(ok).toBe(10);
    hours(24);
    expect((await code(to)).status).toBe(200);
  });

  it('cannot be locked out of its codes from a single IP', async () => {
    const to = fresh();
    const ip = freshIp();
    const r = [];
    for (let i = 0; i < 5; i++) r.push((await code(to, ip)).status);
    expect(r).toEqual([200, 200, 200, 200, 429]);
    expect((await code(to)).status).toBe(200);
    // Nor over the day, hour after hour.
    let ok = 4;
    for (let hour = 0; hour < 6; hour++) {
      hours(1.01);
      for (let i = 0; i < 4; i++) if ((await code(to, ip)).status === 200) ok++;
    }
    expect(ok).toBe(6);
    expect((await code(to)).status).toBe(200);
  });

  it('keeps that when the limits are set lower', async () => {
    h.ctx.mailBudget.limits = { siteDaily: 100, recipientHourly: 3, recipientDaily: 3 };
    const to = fresh();
    const ip = freshIp();
    const r = [];
    for (let i = 0; i < 3; i++) r.push((await code(to, ip)).status);
    expect(r).toEqual([200, 200, 429]);
    expect((await code(to)).status).toBe(200);
  });

  it('gets no code on a path the budget does not know', async () => {
    const to = fresh();
    await signUp(to);
    for (let i = 0; i < 3; i++)
      await authHandler(authReq('/send-verification-email', { email: to, callbackURL: '/' }));
    expect(h.mailer.sent.filter((m) => m.to === to)).toEqual([]);
  });

  it('says the same for an address with an account and one without, below and above the limit', async () => {
    const known = fresh();
    const unknown = fresh();
    await signUp(known);
    for (const ask of [reset, code])
      for (let i = 0; i < 4; i++)
        expect(await answer(await ask(known))).toEqual(await answer(await ask(unknown)));
    expect(await answer(await reset(known))).toMatchObject({ status: 429 });
    expect(await answer(await reset(known))).toEqual(await answer(await reset(unknown)));
  });
});

describe('the whole site', () => {
  it('stops at the daily ceiling with the "no mail" answer and warns before it', async () => {
    h.ctx.mailBudget.limits = { ...h.ctx.mailBudget.limits, siteDaily: 10 };
    const lines: string[] = [];
    const log = vi.spyOn(console, 'warn').mockImplementation((l: string) => void lines.push(String(l)));
    const out = vi.spyOn(console, 'log').mockImplementation((l: string) => void lines.push(String(l)));
    const err = vi.spyOn(console, 'error').mockImplementation((l: string) => void lines.push(String(l)));
    const known = fresh();
    await signUp(known);
    const r = [];
    for (let i = 0; i < 12; i++) r.push((await code(fresh())).status);
    expect(r).toEqual([...Array<number>(10).fill(200), 503, 503]);
    expect(h.mailer.sent).toHaveLength(10);
    const a = await answer(await reset(known));
    expect(a).toMatchObject({ status: 503, body: { code: 'unavailable', message: tr.hata.epostaYok } });
    expect(await answer(await reset(fresh()))).toEqual(a);
    log.mockRestore();
    out.mockRestore();
    err.mockRestore();
    // Once at 80 percent and once when full: to the staff address and to the log, without any recipient.
    expect(h.mailer.texts.map((t) => t.to)).toEqual(['kurum@example.invalid', 'kurum@example.invalid']);
    expect(h.mailer.texts[0]?.text).toContain('8');
    expect(JSON.stringify(h.mailer.texts)).not.toContain('butce-');
    expect(lines.filter((l) => l.includes('mail-budget'))).toHaveLength(2);
    expect(lines.join()).not.toContain('butce-');
    hours(24.1);
    expect((await code(fresh())).status).toBe(200);
  });

  it('gives one IP at most twenty of them', async () => {
    const ip = freshIp();
    let ok = 0;
    for (let t = 0; t < 10; t++) {
      for (let i = 0; i < 5; i++) if ((await code(fresh(), ip)).status === 200) ok++;
      hours(0.2);
    }
    expect(ok).toBe(20);
  });

  it('counts edu.tr and KVKK application codes too', async () => {
    const { token } = await signUp(fresh());
    h.ctx.mailBudget.limits = { ...h.ctx.mailBudget.limits, siteDaily: 1 };
    const edu = () =>
      eduStart(
        api('/v1/me/edu-verification', token, {
          method: 'POST',
          body: JSON.stringify({ email: `ogr${n}@ogr.ornek.edu.tr` }),
        }),
      );
    expect((await edu()).status).toBe(204);
    expect((await edu()).status).toBe(503);
    const before = await h.db.$count(schema.kvkkRequests);
    const guest = await kvkkGuestPost(
      api('/v1/kvkk-requests/guest', null, {
        method: 'POST',
        body: JSON.stringify({
          requesterName: 'Deneme Kisi',
          nationality: 'TR',
          identityNumber: '10000000146',
          address: 'Deneme Mahallesi 1, Ankara',
          contactEmail: fresh(),
          relation: 'karar_metninde_adi_gecen',
          declaration: true,
          kind: 'bilgi',
          detail: 'Deneme talebi',
          replyChannel: 'eposta',
        }),
      }),
    );
    expect(guest.status).toBe(503);
    expect(await h.db.$count(schema.kvkkRequests)).toBe(before);
  });
});

describe('MailBudget', () => {
  it('keeps no address in the counter keys and reads one IPv6 /64 as one client', async () => {
    const keys: string[] = [];
    const store = new MemoryRateLimitStore();
    const hit = store.hit.bind(store);
    store.hit = (k, w) => {
      keys.push(k);
      return hit(k, w);
    };
    const b = new MailBudget({
      limiter: new RateLimiter(store),
      secret: 's',
      limits: { siteDaily: 100, recipientHourly: 5, recipientDaily: 10 },
      trustedProxies: 1,
    });
    const from = (ip: string) => new Headers({ 'x-forwarded-for': ip });
    expect(await b.take(from('2001:db8:1:2::1'), 'kisi@example.invalid')).toBe('ok');
    expect(await b.take(from('2001:0db8:0001:0002:ffff::9'), 'kisi@example.invalid')).toBe('ok');
    expect(keys.join()).not.toContain('kisi');
    expect(new Set(keys).size).toBe(6);
    await b.take(from('2001:db8:1:3::1'), 'kisi@example.invalid');
    // Another /64: its own counters per IP, the same ones for the recipient and the site.
    expect(new Set(keys).size).toBe(9);
  });

  it('reads the limits from the environment; a malformed value falls back to the default', () => {
    expect(mailLimitsFromEnv({})).toEqual({ siteDaily: 100, recipientHourly: 5, recipientDaily: 10 });
    expect(
      mailLimitsFromEnv({
        MAIL_CODE_DAILY_LIMIT: '400',
        MAIL_CODE_RECIPIENT_HOURLY: '0',
        MAIL_CODE_RECIPIENT_DAILY: 'yirmi',
      }),
    ).toEqual({ siteDaily: 400, recipientHourly: 5, recipientDaily: 10 });
  });
});

it('answers a form encoded request by the same counters', async () => {
  const to = fresh();
  const r = [];
  for (let i = 0; i < 6; i++)
    r.push(
      (
        await authHandler(
          new Request(`${BASE}/api/auth/email-otp/send-verification-otp`, {
            method: 'POST',
            headers: {
              'content-type': 'application/x-www-form-urlencoded',
              origin: BASE,
              'x-forwarded-for': freshIp(),
            },
            body: new URLSearchParams({ email: to, type: 'sign-in' }),
          }),
        )
      ).status,
    );
  expect(r.filter((s) => s === 200).length).toBeLessThanOrEqual(5);
  expect(h.mailer.sent.length).toBeLessThanOrEqual(5);
});
