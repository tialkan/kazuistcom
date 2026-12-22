import { randomUUID } from 'node:crypto';
import { eq, like } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { schema } from '../db.ts';
import { authHandler } from '../handlers.ts';
import { api, authReq, createHarness, signUp, staffUser, type Harness } from './harness.ts';

/**
 * Plan 5.6/2: the admin panel asks for a passkey and a TOTP code. Neither may be replaced from a session that shows
 * less than the staff account already has, or the two steps would be worth no more than the mailbox.
 */

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
}, 60_000);
afterAll(async () => {
  await h.pg.close();
});

const call = (path: string, token: string, body: unknown = {}) =>
  authHandler(
    api(`/auth${path}`, token, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { origin: 'http://localhost:3000' },
    }),
  );
const registerOptions = (token: string) => authHandler(api('/auth/passkey/generate-register-options', token));

/** Session of someone who only controls the mailbox. */
async function mailboxSession(email: string): Promise<string> {
  await authHandler(authReq('/email-otp/send-verification-otp', { email, type: 'sign-in' }));
  const otp = h.mailer.last(email, 'sign-in')?.code ?? '';
  const res = await authHandler(authReq('/sign-in/email-otp', { email, otp }));
  expect(res.status).toBe(200);
  return res.headers.get('set-auth-token') ?? '';
}
async function addPasskey(userId: string): Promise<string> {
  const [row] = await h.db
    .insert(schema.passkeys)
    .values({
      userId,
      name: 'Anahtar',
      publicKey: 'pk',
      credentialId: randomUUID(),
      counter: 0,
      deviceType: 'singleDevice',
      backedUp: false,
      transports: 'internal',
    })
    .returning();
  return row?.id as string;
}
/** Passwordless staff account with both factors, the case where nothing but the session protects them. */
async function staff(email: string, stepUp = true) {
  const s = await staffUser(h, email, 'yonetici', stepUp);
  await h.db.update(schema.users).set({ emailVerified: true }).where(eq(schema.users.id, s.id));
  await h.db.delete(schema.accounts).where(eq(schema.accounts.userId, s.id));
  return { ...s, passkey: await addPasskey(s.id) };
}
const factors = async (id: string) => ({
  totp: (await h.db.select().from(schema.twoFactors).where(eq(schema.twoFactors.userId, id))).length,
  passkeys: (await h.db.select().from(schema.passkeys).where(eq(schema.passkeys.userId, id))).length,
});

describe('factors of a staff account', () => {
  it('the rule holds for the session cookie of a browser as well', async () => {
    const s = await staff('cerez@example.invalid');
    await authHandler(
      authReq('/email-otp/send-verification-otp', { email: 'cerez@example.invalid', type: 'sign-in' }),
    );
    const otp = h.mailer.last('cerez@example.invalid', 'sign-in')?.code;
    const res = await authHandler(authReq('/sign-in/email-otp', { email: 'cerez@example.invalid', otp }));
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
    const req = authReq('/two-factor/disable', {});
    req.headers.set('cookie', cookie);
    expect((await authHandler(req)).status).toBe(403);
    expect((await factors(s.id)).totp).toBe(1);
  });

  it('a mailbox session can neither remove nor replace them', async () => {
    const s = await staff('posta-kutusu@example.invalid');
    const token = await mailboxSession('posta-kutusu@example.invalid');
    const refused = await call('/two-factor/disable', token);
    expect(refused.status).toBe(403);
    expect(((await refused.json()) as { message: string }).message).toMatch(/passkey ile giriş/);
    expect((await call('/two-factor/generate-backup-codes', token)).status).toBe(403);
    expect((await call('/passkey/delete-passkey', token, { id: s.passkey })).status).toBe(403);
    expect((await call('/passkey/verify-registration', token, { response: {} })).status).toBe(403);
    expect((await registerOptions(token)).status).toBe(403);
    expect(await factors(s.id)).toEqual({ totp: 1, passkeys: 1 });
  });

  it('a passkey session needs a fresh TOTP step', async () => {
    const s = await staff('tek-adim@example.invalid', false);
    expect((await call('/two-factor/disable', s.token)).status).toBe(403);
    expect((await call('/passkey/delete-passkey', s.token, { id: s.passkey })).status).toBe(403);
  });

  it('an expired TOTP step no longer counts', async () => {
    const s = await staff('eski-onay@example.invalid');
    await h.db
      .update(schema.verifications)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(like(schema.verifications.identifier, 'kz:admin-2fa:%'));
    expect((await registerOptions(s.token)).status).toBe(403);
  });

  it('with both steps they can be changed', async () => {
    const s = await staff('iki-adim@example.invalid');
    expect((await registerOptions(s.token)).status).toBe(200);
    expect((await call('/passkey/delete-passkey', s.token, { id: s.passkey })).status).toBe(200);
    expect((await call('/two-factor/disable', s.token)).status).toBe(200);
    expect(await factors(s.id)).toEqual({ totp: 0, passkeys: 0 });
  });

  it('with only a passkey enrolled, TOTP is set up from a passkey session', async () => {
    const s = await staff('totp-yok@example.invalid');
    await h.db.delete(schema.twoFactors).where(eq(schema.twoFactors.userId, s.id));
    await h.db.update(schema.users).set({ twoFactorEnabled: false }).where(eq(schema.users.id, s.id));
    expect((await call('/two-factor/enable', await mailboxSession('totp-yok@example.invalid'))).status).toBe(
      403,
    );
    expect((await call('/two-factor/enable', s.token)).status).toBe(200);
  });

  it('with only TOTP enrolled, a first passkey can be added but TOTP stays', async () => {
    const s = await staff('passkey-yok@example.invalid');
    await h.db.delete(schema.passkeys).where(eq(schema.passkeys.userId, s.id));
    const token = await mailboxSession('passkey-yok@example.invalid');
    expect((await registerOptions(token)).status).toBe(200);
    expect((await call('/two-factor/disable', token)).status).toBe(403);
  });
});

it('accounts without a staff role change their factors as before', async () => {
  const email = 'olagan@example.invalid';
  const { token } = await signUp(email);
  const [u] = await h.db.select().from(schema.users).where(eq(schema.users.email, email));
  const id = await addPasskey(u?.id as string);
  expect((await registerOptions(token)).status).toBe(200);
  expect((await call('/passkey/delete-passkey', token, { id })).status).toBe(200);
  expect((await call('/two-factor/enable', token, { password: 'parola-cok-gizli-1' })).status).toBe(200);
});
