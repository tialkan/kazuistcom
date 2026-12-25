import { createHash, generateKeyPairSync, randomBytes, randomUUID, sign } from 'node:crypto';
import { createOTP } from '@better-auth/utils/otp';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { AuthConfig } from '../auth.ts';
import { schema } from '../db.ts';
import { authHandler } from '../handlers.ts';
import { rememberHeader } from '../remember-header.ts';
import { opensSession } from '../remember-me.ts';
import { BASE, createHarness, createServerHarness, freshIp } from './harness.ts';

/**
 * "Beni hatırla" on every sign in path (ADR-0044): without the box no login cookie carries Max-Age or Expires, the
 * session is not made permanent by later requests, and its row ends after a day. Every case goes through the real
 * handler with a cookie jar, on PGlite and, with KAZUIST_IT_DATABASE_URL set, on that PostgreSQL server.
 *
 * remember-me.ts leans on Better Auth internals (the `dont_remember` cookie, its signature, and which endpoints open a
 * session); these tests are what fails when an upgrade changes them.
 */

const DAY = 24 * 60 * 60 * 1000;
const password = ['parola', 'cok', 'gizli', String(Date.now())].join('-');

/** Google and Apple with a local profile: the id token is the address. */
const local = {
  clientId: 'test-client',
  clientSecret: 'test-secret',
  verifyIdToken: async () => true,
  getUserInfo: async (t: { idToken?: string }) => ({
    user: { id: `x-${t.idToken}`, email: t.idToken ?? '', name: 'Deneme', emailVerified: true },
    data: { sub: `x-${t.idToken}`, email: t.idToken ?? '', email_verified: true },
  }),
};
const providers = { google: local, apple: local } as unknown as Partial<AuthConfig>;

interface SetCookie {
  name: string;
  value: string;
  /** Attribute names in lower case. */
  attrs: Map<string, string>;
}

function setCookies(res: Response): SetCookie[] {
  return res.headers.getSetCookie().map((line) => {
    const [pair = '', ...rest] = line.split(';').map((p) => p.trim());
    const at = pair.indexOf('=');
    return {
      name: pair.slice(0, at),
      value: pair.slice(at + 1),
      attrs: new Map(rest.map((a) => [a.split('=')[0]?.toLowerCase() ?? '', a.split('=')[1] ?? ''])),
    };
  });
}

/** A browser profile: keeps cookies between requests and drops the ones that are expired. */
class Browser {
  jar = new Map<string, string>();
  last: SetCookie[] = [];
  private readonly ip = freshIp();

  async send(path: string, init: { body?: unknown; headers?: Record<string, string> } = {}) {
    const headers = new Headers({ origin: BASE, 'x-forwarded-for': this.ip, ...init.headers });
    if (this.jar.size) headers.set('cookie', [...this.jar].map(([k, v]) => `${k}=${v}`).join('; '));
    if (init.body !== undefined) headers.set('content-type', 'application/json');
    const res = await authHandler(
      new Request(`${BASE}/api/auth${path}`, {
        method: init.body === undefined ? 'GET' : 'POST',
        headers,
        ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      }),
    );
    this.last = setCookies(res);
    for (const c of this.last)
      if (c.attrs.get('max-age') === '0') this.jar.delete(c.name);
      else this.jar.set(c.name, c.value);
    return res;
  }
  /** Live login cookies of the last response, by the end of their name (production adds a prefix). */
  live(suffix: string): SetCookie[] {
    return this.last.filter((c) => c.name.endsWith(suffix) && c.attrs.get('max-age') !== '0');
  }
  token(): string {
    const v = [...this.jar].find(([k]) => k.endsWith('session_token'))?.[1] ?? '';
    return decodeURIComponent(v).split('.')[0] ?? '';
  }
}

/** Signs an assertion for `challenge` with a software key; the row in passkeys carries its public half. */
function softPasskey() {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = publicKey.export({ format: 'jwk' });
  // COSE_Key: {1: 2, 3: -7, -1: 1, -2: x, -3: y}
  const cose = Buffer.concat([
    Buffer.from([0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21, 0x58, 0x20]),
    Buffer.from(jwk.x ?? '', 'base64url'),
    Buffer.from([0x22, 0x58, 0x20]),
    Buffer.from(jwk.y ?? '', 'base64url'),
  ]);
  const id = randomBytes(16).toString('base64url');
  const sha = (b: Buffer | string) => createHash('sha256').update(b).digest();
  return {
    row: { publicKey: cose.toString('base64'), credentialId: id },
    answer(challenge: string) {
      const client = Buffer.from(JSON.stringify({ type: 'webauthn.get', challenge, origin: BASE }));
      // Flags: user present and verified; counter 1.
      const authenticator = Buffer.concat([sha('localhost'), Buffer.from([0x05, 0, 0, 0, 1])]);
      const signature = sign('sha256', Buffer.concat([authenticator, sha(client)]), privateKey);
      return {
        id,
        rawId: id,
        type: 'public-key',
        response: {
          authenticatorData: authenticator.toString('base64url'),
          clientDataJSON: client.toString('base64url'),
          signature: signature.toString('base64url'),
        },
      };
    },
  };
}

const backends: {
  name: string;
  open: typeof createHarness | (() => ReturnType<typeof createServerHarness>);
}[] = [{ name: 'pglite', open: () => createHarness({ config: providers }) }];
const serverUrl = process.env.KAZUIST_IT_DATABASE_URL;
if (serverUrl)
  backends.push({ name: 'postgres', open: () => createServerHarness(serverUrl, { config: providers }) });

describe.each(backends)('remember me on $name', (backend) => {
  let h: Awaited<ReturnType<typeof createServerHarness>>;
  beforeAll(async () => {
    h = await backend.open();
  }, 120_000);
  afterAll(async () => {
    await h.pg.close();
  });
  afterEach(() => vi.unstubAllGlobals());

  const address = () => `hatirla-${randomUUID()}@example.invalid`;
  const row = async (b: Browser) =>
    (await h.db.select().from(schema.sessions).where(eq(schema.sessions.token, b.token())))[0];

  async function account(): Promise<{ email: string; userId: string; b: Browser }> {
    const email = address();
    const b = new Browser();
    const res = await b.send('/sign-up/email', {
      body: { email, password, name: 'Deneme', rememberMe: false },
    });
    expect(res.status).toBe(200);
    const s = await row(b);
    if (!s) throw new Error('no session');
    return { email, userId: s.userId, b };
  }

  async function code(email: string, b: Browser): Promise<string> {
    expect(
      (await b.send('/email-otp/send-verification-otp', { body: { email, type: 'sign-in' } })).status,
    ).toBe(200);
    return h.mailer.last(email, 'sign-in')?.code ?? '';
  }

  async function withTotp() {
    const a = await account();
    const en = await a.b.send('/two-factor/enable', { body: { password } });
    const uri = new URL(((await en.json()) as { totpURI: string }).totpURI);
    const secret = Buffer.from(base32(uri.searchParams.get('secret') ?? '')).toString('utf8');
    const first = await a.b.send('/two-factor/verify-totp', {
      body: { code: await createOTP(secret).totp() },
    });
    expect(first.status).toBe(200);
    return { ...a, secret };
  }

  /** Sign in paths; `remember` is what the form sends on that path, undefined when a client sends nothing. */
  type Path = (b: Browser, remember: boolean | undefined) => Promise<Response>;
  const header = (remember: boolean | undefined): Record<string, string> =>
    remember === undefined ? {} : { [rememberHeader]: remember ? '1' : '0' };
  const bodyField = (remember: boolean | undefined) =>
    remember === undefined ? {} : { rememberMe: remember };

  const paths: Record<string, Path> = {
    'sign up': (b, r) =>
      b.send('/sign-up/email', { body: { email: address(), password, name: 'Deneme', ...bodyField(r) } }),
    password: async (b, r) => {
      const { email } = await account();
      return b.send('/sign-in/email', { body: { email, password, ...bodyField(r) } });
    },
    'password and second step': async (b, r) => {
      const { email, secret } = await withTotp();
      const first = await b.send('/sign-in/email', { body: { email, password, ...bodyField(r) } });
      expect(await first.json()).toMatchObject({ twoFactorRedirect: true });
      expect(b.live('session_token')).toEqual([]);
      return b.send('/two-factor/verify-totp', { body: { code: await createOTP(secret).totp() } });
    },
    'e-mail code': async (b, r) => {
      const { email } = await account();
      return b.send('/sign-in/email-otp', { body: { email, otp: await code(email, b) }, headers: header(r) });
    },
    'e-mail code, new account': async (b, r) => {
      const email = address();
      return b.send('/sign-in/email-otp', { body: { email, otp: await code(email, b) }, headers: header(r) });
    },
    passkey: async (b, r) => {
      const { userId } = await account();
      const key = softPasskey();
      await h.db.insert(schema.passkeys).values({ userId, name: 'Deneme', ...key.row });
      const options = await b.send('/passkey/generate-authenticate-options');
      const { challenge } = (await options.json()) as { challenge: string };
      return b.send('/passkey/verify-authentication', {
        body: { response: key.answer(challenge) },
        headers: header(r),
      });
    },
    'Google id token': (b, r) =>
      b.send('/sign-in/social', {
        body: { provider: 'google', idToken: { token: address() } },
        headers: header(r),
      }),
    'Apple id token': (b, r) =>
      b.send('/sign-in/social', {
        body: { provider: 'apple', idToken: { token: address() } },
        headers: header(r),
      }),
  };

  /** Google redirect flow; only the token endpoint of Google is replaced. */
  async function googleRedirect(b: Browser, remember: boolean | undefined): Promise<Response> {
    const start = await b.send('/sign-in/social', {
      body: { provider: 'google', callbackURL: '/hesap' },
      headers: header(remember),
    });
    const { url } = (await start.json()) as { url: string };
    const state = new URL(url).searchParams.get('state') ?? '';
    vi.stubGlobal('fetch', async (input: string | URL | Request) => {
      expect(String(input instanceof Request ? input.url : input)).toBe(
        'https://oauth2.googleapis.com/token',
      );
      return Response.json({ access_token: 'x', id_token: address(), token_type: 'Bearer' });
    });
    return b.send(`/callback/google?code=x&state=${encodeURIComponent(state)}`);
  }

  async function expectBrowserSession(b: Browser) {
    const session = b.live('session_token');
    expect(session).toHaveLength(1);
    const choice = b.live('dont_remember');
    expect(choice).toHaveLength(1);
    for (const c of [...session, ...choice]) {
      expect([...c.attrs.keys()]).not.toContain('max-age');
      expect([...c.attrs.keys()]).not.toContain('expires');
      expect([...c.attrs.keys()]).toEqual(expect.arrayContaining(['httponly', 'samesite']));
    }
    const before = await row(b);
    const left = (before?.expiresAt.getTime() ?? 0) - Date.now();
    expect(left).toBeGreaterThan(DAY - 60_000);
    expect(left).toBeLessThanOrEqual(DAY);
    // A later request neither writes a lasting cookie nor extends the row.
    const again = await b.send('/get-session');
    expect(await again.json()).not.toBeNull();
    for (const c of b.last) expect(c.attrs.has('max-age') || c.attrs.has('expires')).toBe(false);
    expect((await row(b))?.expiresAt).toEqual(before?.expiresAt);
  }

  async function expectRemembered(b: Browser) {
    const session = b.live('session_token');
    expect(session).toHaveLength(1);
    expect(session[0]?.attrs.get('max-age')).toBe(String(30 * 24 * 60 * 60));
    expect(b.live('dont_remember')).toEqual([]);
    expect([...b.jar.keys()].filter((k) => k.endsWith('dont_remember'))).toEqual([]);
    expect((await row(b))?.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * DAY);
  }

  describe.each(Object.keys(paths))('%s', (name) => {
    const path = paths[name] as Path;

    it.each([
      ['box empty', false],
      ['nothing sent', undefined],
    ])('%s: ends with the browser and after a day', async (_label, choice) => {
      const b = new Browser();
      expect((await path(b, choice)).status).toBe(200);
      await expectBrowserSession(b);
    });

    it('box ticked: 30 days, also over a choice left from an earlier visit', async () => {
      const b = new Browser();
      expect((await path(b, true)).status).toBe(200);
      await expectRemembered(b);

      const old = await account();
      const again = new Browser();
      for (const [k, v] of old.b.jar) if (k.endsWith('dont_remember')) again.jar.set(k, v);
      expect(again.jar.size).toBe(1);
      expect((await path(again, true)).status).toBe(200);
      await expectRemembered(again);
    });
  });

  it.each([false, undefined, true])(
    'Google redirect (choice %s) always ends with the browser',
    async (choice) => {
      const b = new Browser();
      const res = await googleRedirect(b, choice);
      expect(res.status).toBe(302);
      expect(res.headers.get('location')).toBe('/hesap');
      await expectBrowserSession(b);
    },
  );

  it('a forged choice cookie changes nothing', async () => {
    const { email } = await account();
    const b = new Browser();
    b.jar.set('kazuist.dont_remember', 'false.AAAA');
    await b.send('/sign-in/email-otp', { body: { email, otp: await code(email, b) } });
    await expectBrowserSession(b);
  });

  it('a request that also carries a token is not made permanent', async () => {
    const { email, b: other } = await account();
    const b = new Browser();
    const otp = await code(email, b);
    await b.send('/sign-in/email-otp', {
      body: { email, otp },
      headers: { authorization: `Bearer ${other.token()}` },
    });
    await expectBrowserSession(b);
  });

  /** A client without cookies and Origin (a native app): the choice cookie is ours, the origin check must not see it. */
  const bare = (path: string, body?: unknown, token?: string) =>
    authHandler(
      new Request(`${BASE}/api/auth${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          'x-forwarded-for': freshIp(),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );

  it('clients without cookies and Origin can still sign in on every path', async () => {
    const { email } = await account();
    const otp = await code(email, new Browser());
    for (const [path, body] of [
      ['/sign-up/email', { email: address(), password, name: 'Deneme' }],
      ['/sign-in/email', { email, password }],
      ['/sign-in/social', { provider: 'google', idToken: { token: address() } }],
      ['/sign-in/email-otp', { email, otp }],
    ] as const)
      expect([path, (await bare(path, body)).status]).toEqual([path, 200]);
  });

  it('a token client has no choice cookie: its first session read extends the row to 30 days', async () => {
    const { email } = await account();
    const res = await bare('/sign-in/email', { email, password });
    const token = res.headers.get('set-auth-token') ?? '';
    const session = async () =>
      (
        await h.db
          .select()
          .from(schema.sessions)
          .where(eq(schema.sessions.token, decodeURIComponent(token).split('.')[0] ?? ''))
      )[0];
    expect((await session())?.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + DAY);
    expect(await (await bare('/get-session', undefined, token)).json()).not.toBeNull();
    expect((await session())?.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * DAY);
  });

  it('TOTP enrolment, which replaces the session, keeps the choice', async () => {
    await expectBrowserSession((await withTotp()).b);
  });

  it('the address check after sign up leaves the session as it is', async () => {
    const { email, b } = await account();
    const before = await row(b);
    await b.send('/email-otp/send-verification-otp', { body: { email, type: 'email-verification' } });
    const otp = h.mailer.last(email, 'email-verification')?.code;
    expect((await b.send('/email-otp/verify-email', { body: { email, otp } })).status).toBe(200);
    expect(b.live('session_token').filter((c) => c.attrs.has('max-age') || c.attrs.has('expires'))).toEqual(
      [],
    );
    expect([...b.jar.keys()].sort()).toEqual(['kazuist.dont_remember', 'kazuist.session_token']);
    await b.send('/get-session');
    expect(b.last.filter((c) => c.attrs.has('max-age') || c.attrs.has('expires'))).toEqual([]);
    expect((await row(b))?.expiresAt).toEqual(before?.expiresAt);
  });

  it('sign out clears both cookies', async () => {
    const { b } = await account();
    expect([...b.jar.keys()].sort()).toEqual(['kazuist.dont_remember', 'kazuist.session_token']);
    expect((await b.send('/sign-out', { body: {} })).status).toBe(200);
    expect([...b.jar.keys()]).toEqual([]);
  });

  it('a password change keeps the choice of the session', async () => {
    const { b } = await account();
    const next = `${password}-yeni`;
    const res = await b.send('/change-password', {
      body: { currentPassword: password, newPassword: next, revokeOtherSessions: true },
    });
    expect(res.status).toBe(200);
    await expectBrowserSession(b);
  });
});

function base32(s: string): number[] {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of s.replace(/=+$/, '').toUpperCase())
    bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  return Array.from({ length: Math.floor(bits.length / 8) }, (_, i) =>
    parseInt(bits.slice(i * 8, i * 8 + 8), 2),
  );
}

describe('with the production cookie settings', () => {
  it('the __Secure- cookies follow the same rule', async () => {
    const h = await createHarness({ config: { production: true } });
    const email = `hatirla-${randomUUID()}@example.invalid`;
    const b = new Browser();
    await b.send('/email-otp/send-verification-otp', { body: { email, type: 'sign-in' } });
    const otp = h.mailer.last(email, 'sign-in')?.code;
    expect((await b.send('/sign-in/email-otp', { body: { email, otp } })).status).toBe(200);
    expect(b.last.map((c) => c.name).sort()).toEqual([
      '__Secure-kazuist.dont_remember',
      '__Secure-kazuist.session_token',
    ]);
    for (const c of b.last) {
      expect(c.attrs.has('max-age') || c.attrs.has('expires')).toBe(false);
      expect(c.attrs.has('secure')).toBe(true);
    }
    await h.pg.close();
  }, 60_000);
});

describe('endpoints of the installed Better Auth', () => {
  it('has no endpoint that was not looked at for the choice', async () => {
    const h = await createHarness({ config: providers });
    const all = [
      ...new Set(Object.values(h.ctx.auth.api).map((e) => (e as { path?: string }).path ?? '(no path)')),
    ].sort();
    await h.pg.close();
    expect(all.filter(opensSession)).toEqual([
      '/callback/:id',
      '/passkey/verify-authentication',
      '/sign-in/email',
      '/sign-in/email-otp',
      '/sign-in/social',
      '/sign-up/email',
    ]);
    // A path added by an upgrade or a plugin lands here: decide in remember-me.ts whether it opens a session.
    expect(all.filter((p) => !opensSession(p))).toMatchInlineSnapshot(`
      [
        "(no path)",
        "/account-info",
        "/change-email",
        "/change-password",
        "/delete-user",
        "/delete-user/callback",
        "/email-otp/change-email",
        "/email-otp/check-verification-otp",
        "/email-otp/request-email-change",
        "/email-otp/request-password-reset",
        "/email-otp/reset-password",
        "/email-otp/send-verification-otp",
        "/email-otp/verify-email",
        "/error",
        "/forget-password/email-otp",
        "/get-access-token",
        "/get-session",
        "/link-social",
        "/list-accounts",
        "/list-sessions",
        "/ok",
        "/passkey/delete-passkey",
        "/passkey/generate-authenticate-options",
        "/passkey/generate-register-options",
        "/passkey/list-user-passkeys",
        "/passkey/update-passkey",
        "/passkey/verify-registration",
        "/refresh-token",
        "/request-password-reset",
        "/reset-password",
        "/reset-password/:token",
        "/revoke-other-sessions",
        "/revoke-session",
        "/revoke-sessions",
        "/send-verification-email",
        "/sign-out",
        "/two-factor/disable",
        "/two-factor/enable",
        "/two-factor/generate-backup-codes",
        "/two-factor/get-totp-uri",
        "/two-factor/send-otp",
        "/two-factor/verify-backup-code",
        "/two-factor/verify-otp",
        "/two-factor/verify-totp",
        "/unlink-account",
        "/update-session",
        "/update-user",
        "/verify-email",
        "/verify-password",
      ]
    `);
  }, 60_000);
});
