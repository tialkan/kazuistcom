import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { hukukiMetin } from '@/app/(kabuk)/_hukuki/yukle';
import { schema } from '../db.ts';
import { authHandler } from '../handlers.ts';
import { accountTextsSince, signUpOpen } from '../sign-up-gate.ts';
import { authReq, createHarness, freshIp, signUp, type Harness } from './harness.ts';

/** No new account in production while the terms or the privacy notice are hidden drafts (ADR-0033, condition 2). */
vi.mock('@/app/(kabuk)/_hukuki/yukle', async (original) => {
  const real = await original<typeof import('@/app/(kabuk)/_hukuki/yukle')>();
  return { ...real, hukukiMetin: vi.fn(real.hukukiMetin) };
});
const text = (status: 'taslak' | 'yayinda') => (_lang: unknown, slug: string) =>
  ({ fm: { status, slug, date: '2027-03-01' }, ham: 'Metin.' }) as never;

let h: Harness;
beforeAll(async () => {
  h = await createHarness({
    config: {
      google: {
        clientId: 'x',
        clientSecret: 'y',
        verifyIdToken: async () => true,
        getUserInfo: async (token: { idToken?: string }) => ({
          user: { id: `g-${token.idToken}`, email: token.idToken ?? '', name: 'Deneme', emailVerified: true },
          data: { sub: `g-${token.idToken}`, email: token.idToken ?? '', email_verified: true },
        }),
      } as never,
    },
  });
}, 120_000);
afterAll(async () => {
  await h.pg.close();
});
/** As if an account version of both texts were dated 1 March 2027. */
const accountTexts = (since: string | null = '2027-03-01') =>
  Object.assign(accountTextsSince, { kosullar: since, aydinlatma: since });
const real = { ...accountTextsSince };
afterEach(() => {
  vi.unstubAllEnvs();
  Object.assign(accountTextsSince, real);
});

const production = (status: 'taslak' | 'yayinda' = 'taslak') => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('KAZUIST_ENV', 'production');
  vi.stubEnv('KAZUIST_HESAP', '1');
  vi.mocked(hukukiMetin).mockImplementation(text(status));
};
const password = 'parola-cok-gizli-1';
const byPassword = (email: string) =>
  authHandler(authReq('/sign-up/email', { email, password, name: 'A' }, freshIp()));
const byCode = async (email: string) => {
  expect(
    (await authHandler(authReq('/email-otp/send-verification-otp', { email, type: 'sign-in' }))).status,
  ).toBe(200);
  const otp = h.mailer.last(email)?.code;
  return authHandler(authReq('/sign-in/email-otp', { email, otp }, freshIp()));
};
const byGoogle = (email: string) =>
  authHandler(authReq('/sign-in/social', { provider: 'google', idToken: { token: email } }, freshIp()));
const ways = [
  ['password', byPassword],
  ['code', byCode],
  ['google', byGoogle],
] as const;
const exists = async (email: string) =>
  (await h.db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email)))
    .length > 0;

describe('sign up while the texts are drafts', () => {
  it.each(ways)('opens no account by %s and says why', async (way, open) => {
    production();
    const email = `yeni-${way}@kisi.example`;
    const res = await open(email);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ code: 'kayit_kapali', message: tr.hata.kayitKapali });
    expect(await exists(email)).toBe(false);
  });

  it('makes no exception for a rehearsal address', async () => {
    production();
    expect((await byPassword('prova-1@kisi.example')).status).toBe(403);
  });

  it('lets an existing account sign in by password and by code', async () => {
    await signUp('eski@kisi.example', password);
    production();
    const r = await authHandler(
      authReq('/sign-in/email', { email: 'eski@kisi.example', password }, freshIp()),
    );
    expect(r.status).toBe(200);
    expect((await byCode('eski@kisi.example')).status).toBe(200);
  });

  it('opens with the published account texts', async () => {
    production('yayinda');
    accountTexts();
    expect((await byPassword('yayin@kisi.example')).status).toBe(200);
  });

  it('stays closed over published texts that say there is no account (ADR-0049)', async () => {
    production('yayinda');
    expect(accountTextsSince).toEqual({ kosullar: null, aydinlatma: null });
    expect((await byPassword('yanlis-metin@kisi.example')).status).toBe(403);
    accountTexts('2027-03-02');
    expect(signUpOpen()).toBe(false);
    accountTexts();
    expect(signUpOpen()).toBe(true);
    accountTextsSince.aydinlatma = null;
    expect(signUpOpen()).toBe(false);
  });

  it('is closed by one hidden or missing text, and only in production', () => {
    production('yayinda');
    accountTexts();
    expect(signUpOpen()).toBe(true);
    for (const missing of ['kosullar', 'aydinlatma']) {
      vi.mocked(hukukiMetin).mockImplementation((l, slug) =>
        text(slug === missing ? 'taslak' : 'yayinda')(l, slug),
      );
      expect(signUpOpen(), missing).toBe(false);
      expect(signUpOpen('staging')).toBe(true);
      expect(signUpOpen('development')).toBe(true);
      vi.mocked(hukukiMetin).mockImplementation((l, slug) =>
        slug === missing ? null : text('yayinda')(l, slug),
      );
      expect(signUpOpen(), missing).toBe(false);
    }
  });
});
