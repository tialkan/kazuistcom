import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { sendMail } = vi.hoisted(() => ({ sendMail: vi.fn() }));
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail }) } }));
import { getAuthContext, setAuthContext } from '../context.ts';

/** The sign in codes leave from the address configured for the provider, as in worker-node (MAIL_FROM). */
beforeEach(() => {
  sendMail.mockReset();
  setAuthContext(undefined);
  // The pool connects on first query only; no query is made here.
  vi.stubEnv('DATABASE_URL', 'postgres://test.invalid/test');
  vi.stubEnv('VALKEY_URL', '');
  vi.stubEnv('BETTER_AUTH_SECRET', 'test-secret-only-for-pglite-0123456789');
  vi.stubEnv('BETTER_AUTH_URL', 'http://localhost:3000');
  vi.stubEnv('MAIL_SMTP_URL', 'smtp://test.invalid');
});
afterAll(() => {
  setAuthContext(undefined);
  vi.unstubAllEnvs();
});

describe('sender of the code mails', () => {
  it.each([
    ['"Test" <kod@example.invalid>', '"Test" <kod@example.invalid>'],
    ['', '"Kazuist" <bildirim@kazuist.com>'],
  ])('MAIL_FROM %j sends from %j', async (value, from) => {
    vi.stubEnv('MAIL_FROM', value);
    const ctx = await getAuthContext();
    await ctx.mailer.sendCode('a@example.invalid', 'sign-in', '123456');
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ from }));
  });
});
