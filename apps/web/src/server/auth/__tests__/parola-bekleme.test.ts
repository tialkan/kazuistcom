import { afterAll, beforeAll, describe, expect, it, onTestFinished as after } from 'vitest';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { authHandler } from '../handlers.ts';
import { MemoryRateLimitStore, ValkeyRateLimitStore, type RateLimitStore } from '../rate-limit.ts';
import { authReq, createHarness, freshIp, signUp, type Harness } from './harness.ts';

/** Growing wait per account after wrong passwords, from any IP (review of 25 December 2026, B11). */
let h: Harness;
beforeAll(async () => {
  h = await createHarness();
}, 120_000);
afterAll(async () => {
  await h.pg.close();
});
const good = 'parola-cok-gizli-1';
const later = (sec: number) => (h.clock.now = new Date(h.clock.now.getTime() + sec * 1000));
const login = (email: string, password: string) =>
  authHandler(authReq('/sign-in/email', { email, password }, freshIp()));

describe('password sign in', () => {
  it('waits longer after every wrong password, up to five minutes, and never says who has an account', async () => {
    const known = 'bekleme-a@example.invalid';
    await signUp(known);
    const waits: Record<string, string[]> = {};
    for (const email of [known, 'bekleme-yok@example.invalid']) {
      waits[email] = [];
      for (let i = 0; i < 14; i++) {
        const r = await login(email, `yanlis-${i}`);
        if (r.status === 401) waits[email].push('401');
        else {
          expect(r.status).toBe(429);
          const wait = Number(r.headers.get('retry-after'));
          expect(await r.json()).toEqual({ code: 'rate_limited', message: tr.hata.parolaBekleme });
          waits[email].push(String(wait));
          later(wait);
        }
      }
    }
    expect(waits[known]).toEqual([
      ...Array<string>(5).fill('401'),
      ...['5', '401', '10', '401', '20', '401', '40', '401', '80'],
    ]);
    expect(waits['bekleme-yok@example.invalid']).toEqual(waits[known]);
  });

  it('the right password works between waits and clears them; a code works during one', async () => {
    const email = 'bekleme-b@example.invalid';
    await signUp(email);
    for (let i = 0; i < 5; i++) await login(email, `yanlis-${i}`);
    expect((await login(email, good)).status).toBe(429);
    await authHandler(authReq('/email-otp/send-verification-otp', { email, type: 'sign-in' }));
    const otp = h.mailer.last(email)?.code;
    later(5);
    expect((await login(email.toUpperCase(), good)).status).toBe(200);
    for (let i = 0; i < 5; i++) expect((await login(email, `yanlis-${i}`)).status).toBe(401);
    expect((await login(email, good)).status).toBe(429);
    expect((await authHandler(authReq('/sign-in/email-otp', { email, otp }))).status).toBe(200);
  });

  it('is not cleared by a sign in to another account whose address only differs by a +tag', async () => {
    const email = 'bekleme-d@example.invalid';
    await signUp(email);
    await signUp('bekleme-d+x@example.invalid');
    const tries: number[] = [];
    for (let i = 0; i < 6; i++) {
      tries.push((await login(email, `yanlis-${i}`)).status);
      expect((await login('bekleme-d+x@example.invalid', good)).status).toBe(200);
    }
    expect(tries).toEqual([401, 401, 401, 401, 401, 429]);
  });

  it('attempts sent at once take the slots one by one', async () => {
    const email = 'bekleme-c@example.invalid';
    await signUp(email);
    const r = await Promise.all(Array.from({ length: 20 }, (_, i) => login(email, `yanlis-${i}`)));
    expect(r.filter((x) => x.status === 401)).toHaveLength(5);
    expect(r.filter((x) => x.status === 429)).toHaveLength(15);
  });
});

const rule = { name: 't', free: 2, baseSec: 5, maxSec: 12, forgetSec: 60 };
const stores: [string, () => Promise<{ store: RateLimitStore; sleep(sec: number): Promise<void> }>][] = [
  [
    'memory',
    async () => {
      let t = 0;
      return { store: new MemoryRateLimitStore(() => t), sleep: async (s) => void (t += s * 1000) };
    },
  ],
];
// KAZUIST_IT_VALKEY_URL: a disposable Valkey or Redis server; the times are then real, so the rule is shorter.
const valkey = process.env.KAZUIST_IT_VALKEY_URL;
if (valkey)
  stores.push([
    'valkey',
    async () => {
      const { Valkey } = await import('iovalkey');
      const c = new Valkey(valkey);
      await c.del('rl:k');
      after(() => c.disconnect());
      return {
        store: new ValkeyRateLimitStore(c),
        sleep: (s) => new Promise((r) => setTimeout(r, s * 1000 + 30)),
      };
    },
  ]);

describe.each(stores)('backoff in %s', (name, open) => {
  it('gives free attempts, doubles the wait to the maximum, forgets and clears', async () => {
    const { store, sleep } = await open();
    const u = name === 'valkey' ? { ...rule, baseSec: 1, maxSec: 3, forgetSec: 2 } : rule;
    const take = () => store.backoff('k', u);
    expect([await take(), await take()]).toEqual([0, 0]);
    expect(await take()).toBe(u.baseSec);
    expect(await take()).toBe(u.baseSec);
    await sleep(u.baseSec);
    expect(await take()).toBe(0);
    expect(await take()).toBe(u.baseSec * 2);
    await sleep(u.baseSec * 2);
    expect(await take()).toBe(0);
    expect(await take()).toBe(u.maxSec);
    await store.clear('k');
    expect(await take()).toBe(0);
    expect(await take()).toBe(0);
    expect(await take()).toBe(u.baseSec);
    await sleep(u.baseSec + u.forgetSec);
    expect([await take(), await take()]).toEqual([0, 0]);
  }, 30_000);
});
