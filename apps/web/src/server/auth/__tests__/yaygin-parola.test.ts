import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { newPasswordFields } from '../auth.ts';
import { foldPassword, isCommonPassword, teamList, turkishList, worldList } from '../common-passwords.ts';
import { schema } from '../db.ts';
import { authHandler } from '../handlers.ts';
import { authReq, BASE, createHarness, freshIp, signUp, type Harness } from './harness.ts';

/** ASVS v5.0.0-6.2.4 on sign up, reset and change. */
let h: Harness;
beforeAll(async () => {
  h = await createHarness();
}, 60_000);
afterAll(async () => {
  await h.pg.close();
});

/** First 20 lines of Pwdb_top-100000.txt whatever their length (same source as worldList). */
const top20Any = [
  '123456',
  '123456789',
  'password',
  'qwerty',
  '12345678',
  '12345',
  '123123',
  '111111',
  '1234',
  '1234567890',
  '1234567',
  'abc123',
  '1q2w3e4r5t',
  'q1w2e3r4t5y6',
  'iloveyou',
  '123',
  '000000',
  '123321',
  '1q2w3e4r',
  'qwertyuiop',
];
/** The 20 most common that our 10 character rule lets through, in Turkish and with other letter case. */
const top20Long = [...worldList.slice(0, 20), ...turkishList];
const disguised = ['QWERTYUIOP', 'Password123', 'Şifre12345', 'ŞİFRE12345', 'GalataSaray', 'qwertyuıopğü'];

describe('the list', () => {
  it('has at least 3000 entries that match our own length rule, in folded form', () => {
    expect(new Set(worldList).size).toBeGreaterThanOrEqual(3000);
    for (const p of [...worldList, ...turkishList, ...teamList]) {
      expect(p.length).toBeGreaterThanOrEqual(10);
      expect(foldPassword(p)).toBe(p);
    }
  });

  it('leaves an uncommon password alone', () => {
    expect(isCommonPassword(`${['kestane', 'vapur', 'limon'].join(' ')}`)).toBe(false);
  });
});

async function expectRefused(res: Response, password: string) {
  expect(res.status, password).toBe(400);
  const b = (await res.json()) as { code: string; message: string };
  if (password.length < 10) expect(b.code, password).toBe('PASSWORD_TOO_SHORT');
  else expect(b, password).toMatchObject({ code: 'yaygin_parola', message: tr.hata.yayginParola });
}

const all = [...new Set([...top20Any, ...top20Long, ...disguised])];

describe('refused in every flow that sets a password', () => {
  it('sign up: no account is created', async () => {
    const before = (await h.db.select().from(schema.users)).length;
    for (const password of all)
      await expectRefused(
        await authHandler(
          authReq('/sign-up/email', { email: 'yaygin@example.invalid', password, name: 'A' }),
        ),
        password,
      );
    expect(await h.db.select().from(schema.users)).toHaveLength(before);
  });

  it('reset: the code is not spent and then works with a better password', async () => {
    const email = 'sifirla-yaygin@example.invalid';
    await signUp(email);
    await authHandler(authReq('/email-otp/request-password-reset', { email }));
    const otp = h.mailer.last(email, 'forget-password')?.code;
    for (const password of all)
      await expectRefused(
        await authHandler(authReq('/email-otp/reset-password', { email, otp, password })),
        password,
      );
    const fresh = ['kestane', 'vapur', String(Date.now())].join(' ');
    const ok = await authHandler(authReq('/email-otp/reset-password', { email, otp, password: fresh }));
    expect(ok.status).toBe(200);
  });

  it('reset: the answer is the same for an address without an account', async () => {
    const body = { email: 'yok@example.invalid', otp: '000000', password: 'qwertyuiop' };
    await expectRefused(await authHandler(authReq('/email-otp/reset-password', body)), body.password);
  });

  it('change: the old password stays', async () => {
    const email = 'degistir-yaygin@example.invalid';
    const currentPassword = 'parola-cok-gizli-1';
    const { token } = await signUp(email);
    for (const newPassword of all) {
      const res = await authHandler(
        new Request(`${BASE}/api/auth/change-password`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: BASE,
            'x-forwarded-for': freshIp(),
            authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        }),
      );
      await expectRefused(res, newPassword);
    }
    const again = await authHandler(authReq('/sign-in/email', { email, password: currentPassword }));
    expect(again.status).toBe(200);
  });

  it('covers every Better Auth endpoint whose body carries a new password', () => {
    // These read an existing password; a new endpoint that sets one must be added to newPasswordFields.
    const reads = [
      '/sign-in/email',
      '/verify-password',
      '/delete-user',
      '/two-factor/enable',
      '/two-factor/disable',
    ];
    const found: string[] = [];
    for (const e of Object.values(h.ctx.auth.api) as unknown as {
      path?: string;
      options?: { body?: { shape?: Record<string, unknown> } };
    }[]) {
      const shape = e.options?.body?.shape;
      if (e.path && shape && ('password' in shape || 'newPassword' in shape)) found.push(e.path);
    }
    expect(found).toContain('/change-password');
    const covered = [...Object.keys(newPasswordFields), ...reads];
    expect(found.filter((p) => !covered.includes(p))).toEqual([
      // Same reading use as /two-factor/enable.
      '/two-factor/get-totp-uri',
      '/two-factor/generate-backup-codes',
    ]);
  });
});
