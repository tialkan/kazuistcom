import { passkey } from '@better-auth/passkey';
import { authMethods, type AuthMethod } from '@kazuist/contracts';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { logError } from '@kazuist/log';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { bearer } from 'better-auth/plugins/bearer';
import { emailOTP } from 'better-auth/plugins/email-otp';
import { twoFactor } from 'better-auth/plugins/two-factor';
import { eq } from 'drizzle-orm';
import { writeAudit } from './audit.ts';
import { isCommonPassword } from './common-passwords.ts';
import type { Db } from './db.ts';
import { schema } from './db.ts';
import { loginHash } from './hash.ts';
import { betterAuthLog } from './log.ts';
import { mailTaken, noteMail, type Mailer } from './mailer.ts';
import type { MailBudget, MailLimits } from './mail-budget.ts';
import { passwordBackoff, type RateLimiter } from './rate-limit.ts';
import { restoreHeader } from './restore-header.ts';
import { closedAccount, dayTr, restoreAccount } from './restore.ts';
import { rememberMe, sessionExpiry } from './remember-me.ts';
import { mayOpenAccount } from './sign-up-gate.ts';
import { isFactorPath, mayChangeFactors } from './step-up.ts';
import { stripUnprovenAccess } from './unproven.ts';

export interface AuthConfig {
  secret: string;
  baseUrl: string;
  /** Extra origins allowed to call the auth handler (web origins only). */
  trustedOrigins: string[];
  production: boolean;
  /** Number of reverse proxies in front of the app (Coolify Traefik = 1). */
  trustedProxies: number;
  google?: { clientId: string; clientSecret: string };
  /** clientId is the Services ID; clientSecret the signed JWT; appBundleIdentifier for iOS id tokens. */
  apple?: { clientId: string; clientSecret: string; appBundleIdentifier?: string };
  /** 32 byte key (base64) for personal fields such as the identity number of a KVKK application. */
  piiKey?: string;
  /** Days between DELETE /v1/me and account.purge (ADR-0023: at most 30; Tarik decides, default 14). */
  purgeGraceDays: number;
  /** Ceilings on code mails (mail-budget.ts). */
  mailLimits: MailLimits;
  /** Staff address for warnings (STAFF_NOTICE_EMAIL). */
  staffNoticeEmail?: string;
}

/** The limits run in the hooks: they need the body as Better Auth reads it, JSON or form encoded. */
export interface AuthDeps {
  limiter: RateLimiter;
  mailBudget: MailBudget;
  now: () => Date;
}

interface HookCtx {
  path?: string;
  params?: Record<string, string>;
  body?: unknown;
}

/** sessions.auth_method from the Better Auth endpoint that opened the session. */
export function authMethodFor(ctx: HookCtx | null | undefined): AuthMethod | null {
  const path = ctx?.path ?? '';
  if (path === '/passkey/verify-authentication') return 'passkey';
  if (path === '/sign-in/email-otp' || path === '/email-otp/verify-email') return 'email_otp';
  if (path === '/sign-in/email' || path === '/sign-up/email' || path === '/two-factor/verify-totp')
    return 'password';
  const provider =
    path.startsWith('/callback/') || path.startsWith('/oauth2/callback/')
      ? ctx?.params?.id
      : path === '/sign-in/social'
        ? (ctx?.body as { provider?: string } | undefined)?.provider
        : undefined;
  if (provider && (authMethods as readonly string[]).includes(provider)) return provider as AuthMethod;
  return null;
}

/** Better Auth endpoints that set a password, and the body field that carries the new one. */
export const newPasswordFields: Readonly<Record<string, 'password' | 'newPassword'>> = {
  '/sign-up/email': 'password',
  '/email-otp/reset-password': 'password',
  '/change-password': 'newPassword',
  '/reset-password': 'newPassword',
};

const addressCorrectionPaths = ['/email-otp/request-email-change', '/email-otp/change-email'];

/** Better Auth endpoints that mail a code, and the body field with the recipient. */
export const codeMailFields: Readonly<Record<string, 'email' | 'newEmail'>> = {
  '/email-otp/send-verification-otp': 'email',
  '/email-otp/request-password-reset': 'email',
  '/forget-password/email-otp': 'email',
  '/email-otp/request-email-change': 'newEmail',
};

const tooMany = (message: string, retryAfterSec: number) =>
  new APIError(
    'TOO_MANY_REQUESTS',
    { code: 'rate_limited', message },
    { 'Retry-After': String(retryAfterSec) },
  );

/** Cross module account events (odeme: promo credits on sign up, cancellation and refunds on deletion). */
export interface AccountHooks {
  onSignup(userId: string): Promise<void>;
  onDeletion(userId: string, options?: { requestRefund: boolean }): Promise<void>;
}

export const noAccountHooks: AccountHooks = { onSignup: async () => {}, onDeletion: async () => {} };

/** Runs a hook without letting it fail the account flow; logs only the sanitized error (@kazuist/log). */
export async function runHook(name: string, fn: () => Promise<void>): Promise<boolean> {
  try {
    await fn();
    return true;
  } catch (err) {
    logError('account-hook', err, { hook: name });
    return false;
  }
}

/**
 * Sign up promo credits only for a verified, not deleted account, read from the database rather than from the
 * hook argument. Idempotent in odeme (key kayit:<userId>), so a repeated user update grants nothing twice.
 */
export async function grantPromoIfVerified(db: Db, hooks: AccountHooks, userId: string): Promise<boolean> {
  const [u] = await db
    .select({ emailVerified: schema.users.emailVerified, deletedAt: schema.users.deletedAt })
    .from(schema.users)
    .where(eq(schema.users.id, userId));
  if (!u || !u.emailVerified || u.deletedAt) return false;
  return runHook('signup', () => hooks.onSignup(userId));
}

export function createAuth(
  db: Db,
  config: AuthConfig,
  mailer: Mailer,
  hooks: AccountHooks,
  { limiter, mailBudget, now }: AuthDeps,
) {
  const rpID = new URL(config.baseUrl).hostname;
  const socialProviders: Record<string, unknown> = {};
  if (config.google) socialProviders.google = { ...config.google, prompt: 'select_account' };
  if (config.apple) socialProviders.apple = { ...config.apple };

  // Hooks get the request as it came in, before the bearer plugin turns a token into the session cookie, so
  // getSessionFromCtx finds no session for bearer clients there. api.getSession reads both.
  const currentSession = async (
    headers: Headers,
  ): Promise<{ session: { id: string }; user: { id: string; emailVerified: boolean } } | null> =>
    auth.api.getSession({ headers });

  /**
   * A code for a closed account. The code is checked like the endpoint itself does, so without the right one the answer
   * is that of any address; checkVerificationOTP keeps a right one valid for the choice and the sign in that follows.
   */
  const openClosedAccount = async (headers: Headers, email?: string, otp?: string) => {
    const closed = email && otp ? await closedAccount(db, email, config.purgeGraceDays) : null;
    if (!closed || !email || !otp) return;
    await auth.api.checkVerificationOTP({ body: { email, type: 'sign-in', otp } });
    if (closed.purgeAt <= now())
      throw new APIError('FORBIDDEN', { code: 'hesap_siliniyor', message: tr.hata.hesapSiliniyor });
    if (headers.get(restoreHeader) !== '1')
      throw new APIError('FORBIDDEN', {
        code: 'hesap_geri_acilabilir',
        message: tr.hata.hesapGeriAcilabilir.replace('{tarih}', dayTr(closed.purgeAt)),
      });
    await restoreAccount(db, config.secret, { id: closed.id, email }, config.purgeGraceDays, now());
  };

  const auth = betterAuth({
    appName: 'Kazuist',
    baseURL: config.baseUrl,
    basePath: '/api/auth',
    secret: config.secret,
    // Better Auth logs raw errors (Drizzle messages carry query parameters such as e-mail addresses); every line
    // goes through the sanitizer instead (log.ts, @kazuist/log).
    logger: { log: betterAuthLog },
    trustedOrigins: [
      config.baseUrl,
      ...config.trustedOrigins,
      ...(config.apple ? ['https://appleid.apple.com'] : []),
    ],
    database: drizzleAdapter(db, {
      provider: 'pg',
      usePlural: true,
      schema: {
        users: schema.users,
        sessions: schema.sessions,
        accounts: schema.accounts,
        verifications: schema.verifications,
        passkeys: schema.passkeys,
        twoFactors: schema.twoFactors,
      },
    }),
    advanced: {
      // The library default; written out because Better Auth turns the check off by itself under NODE_ENV=test.
      disableOriginCheck: false,
      database: { generateId: 'uuid' },
      cookiePrefix: 'kazuist',
      useSecureCookies: config.production,
      defaultCookieAttributes: { httpOnly: true, secure: config.production, sameSite: 'lax', path: '/' },
      ipAddress: { ipAddressHeaders: ['x-real-ip'] },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      additionalFields: { authMethod: { type: 'string', required: false, input: false } },
    },
    // Returns the stored TOTP secret; an account without a password is asked for nothing, so any of its sessions
    // could read it. The secret is shown once, in the answer of /two-factor/enable. The core verification mail is a
    // second way to the code mail that the pages do not use; it knows no limit of ours.
    disabledPaths: ['/two-factor/get-totp-uri', '/send-verification-email'],
    /** Rate limiting is done in front of the handler with the shared Valkey limiter (rate-limit.ts). */
    rateLimit: { enabled: false },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      // A reset by e-mail code ends every other session (stolen session after a password leak).
      revokeSessionsOnPasswordReset: true,
    },
    socialProviders,
    account: {
      // Google and Apple never attach to an account whose e-mail is unproven (pre-hijacking, unproven.ts); pinned
      // here so a library default change cannot reopen it.
      accountLinking: {
        enabled: true,
        trustedProviders: ['google', 'apple'],
        requireLocalEmailVerified: true,
      },
      // Provider tokens are only used during sign in; they are kept encrypted at rest (hukuk-uyum madde 4).
      encryptOAuthTokens: true,
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 5,
        storeOTP: 'hashed',
        overrideDefaultEmailVerification: true,
        // Corrects a mistyped sign up address; the code goes to the new one. Only before the first proof (hooks.before).
        changeEmail: { enabled: true },
        // Better Auth swallows a failed send and answers 200; noteMail lets authHandler answer 503.
        async sendVerificationOTP({ email, otp, type }) {
          noteMail('tried');
          try {
            // A path that took nothing from the budget (codeMailFields misses it) mails nothing.
            if (!mailTaken()) throw new Error('code mail outside the budget');
            await mailer.sendCode(email, type, otp);
          } catch (err) {
            noteMail('failed');
            throw err;
          }
        },
      }),
      passkey({
        rpID,
        rpName: 'Kazuist',
        origin: new URL(config.baseUrl).origin,
        // Our schema property is credentialId (column credential_id); Better Auth calls it credentialID.
        schema: { passkey: { fields: { credentialID: 'credentialId' } } },
      }),
      // TOTP second step for the admin panel (plan 5.6/2). Passwordless so passkey only admins can enrol.
      twoFactor({ issuer: 'Kazuist', allowPasswordless: true }),
      bearer(),
      // No cookie outlives the browser unless the reader ticked the box (ADR-0044, remember-me.ts); after bearer().
      rememberMe(),
      nextCookies(),
    ],
    hooks: {
      /**
       * Common passwords are refused before the address is looked up or a reset code is spent, so the answer says
       * nothing about the account and the same code works with a better password. The address changes only while it is
       * unproven: changing a proven one needs re-authentication, which does not exist yet. Staff factors change only
       * from a session that shows the enrolled ones (step-up.ts). Code mails and wrong passwords are counted per
       * address before the account is looked up (mail-budget.ts, passwordBackoff).
       */
      before: createAuthMiddleware(async (ctx) => {
        const headers = ctx.request?.headers ?? new Headers(ctx.headers);
        const bodyText = (name: string) => {
          const v = (ctx.body as Record<string, unknown> | undefined)?.[name];
          return typeof v === 'string' ? v : undefined;
        };
        if (ctx.path === '/sign-in/email') {
          const email = bodyText('email');
          const wait = email ? await limiter.attempt(passwordBackoff, loginHash(config.secret, email)) : 0;
          if (wait) throw tooMany(tr.hata.parolaBekleme, wait);
          return;
        }
        if (ctx.path === '/sign-in/email-otp')
          return openClosedAccount(headers, bodyText('email'), bodyText('otp'));
        const field = newPasswordFields[ctx.path];
        if (field) {
          const password = bodyText(field);
          if (password && isCommonPassword(password))
            throw new APIError('BAD_REQUEST', { code: 'yaygin_parola', message: tr.hata.yayginParola });
          return;
        }
        const to = codeMailFields[ctx.path] && bodyText(codeMailFields[ctx.path] as string);
        const takeMail = async () => {
          const r = to ? await mailBudget.take(headers, to) : 'ok';
          if (r === 'site_full')
            throw new APIError('SERVICE_UNAVAILABLE', { code: 'unavailable', message: tr.hata.epostaYok });
          if (r !== 'ok') throw tooMany(tr.hata.kodCokFazla, r.retryAfterSec);
          if (to) noteMail('taken');
        };
        const correction = addressCorrectionPaths.includes(ctx.path);
        if (!correction && !isFactorPath(ctx.path)) return takeMail();
        const s = await currentSession(headers);
        // Without a session the endpoint itself answers 401.
        if (correction) {
          if (s?.user.emailVerified)
            throw new APIError('FORBIDDEN', { code: 'adres_dogrulanmis', message: tr.hata.adresDogrulanmis });
          if (s) await takeMail();
          return;
        }
        if (!s || (await mayChangeFactors(db, ctx.path, s.session.id, s.user.id, new Date()))) return;
        throw new APIError('FORBIDDEN', { code: 'personel_onayi', message: tr.hata.personelOnayi });
      }),
      /** The right password (a second step may still follow) ends the wait of the address. */
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== '/sign-in/email' || ctx.context.returned instanceof APIError) return;
        const email = (ctx.body as { email?: unknown } | undefined)?.email;
        if (typeof email === 'string')
          await limiter.succeeded(passwordBackoff, loginHash(config.secret, email));
      }),
    },
    databaseHooks: {
      user: {
        create: {
          /**
           * Every way to a new account ends here: password, e-mail code, Google, Apple (sign-up-gate.ts). An existing
           * account never does, so signing in stays open.
           */
          before: async (user) => {
            if (!mayOpenAccount(user.email))
              throw new APIError('FORBIDDEN', { code: 'kayit_kapali', message: tr.hata.kayitKapali });
          },
          after: async (user) => {
            await db.insert(schema.profiles).values({ userId: user.id }).onConflictDoNothing();
            await db
              .insert(schema.userRoles)
              .values({ userId: user.id, roleId: 'kullanici' })
              .onConflictDoNothing();
            await db.insert(schema.notificationPrefs).values({ userId: user.id }).onConflictDoNothing();
            await writeAudit(db, config.secret, {
              actorId: user.id,
              action: 'user.created',
              subjectType: 'user',
              subjectId: user.id,
            });
            // 50 promo credits, once per user (key kayit:<userId>, idempotent in odeme), only for a verified
            // e-mail: Google and Apple accounts arrive verified, e-mail and password accounts get them below.
            await grantPromoIfVerified(db, hooks, user.id);
          },
        },
        update: {
          /** First proof of the address: nothing set up before it stays usable (unproven.ts). */
          before: async (data, ctx) => {
            const next = await stripUnprovenAccess(
              db,
              config.secret,
              data as Record<string, unknown>,
              ctx as { path?: string; body?: unknown } | null,
            );
            return next ? { data: next } : undefined;
          },
          /** E-mail code verification (or a verified sign in code) is the moment an account earns the promo. */
          after: async (user) => {
            if (user?.emailVerified) await grantPromoIfVerified(db, hooks, user.id);
          },
        },
      },
      session: {
        create: {
          /**
           * A deleted account cannot open sessions; every session records how it was opened. Whoever gets here holds the
           * password or a passkey of the account, so the answer may say that it is closed and how to open it again; the
           * way back from Google and Apple is a redirect, which only knows false.
           */
          before: async (session, ctx) => {
            const [u] = await db
              .select({ deletedAt: schema.users.deletedAt })
              .from(schema.users)
              .where(eq(schema.users.id, session.userId));
            const path = (ctx as HookCtx | null)?.path ?? '';
            if (u?.deletedAt && !/^\/(callback|oauth2|sign-in\/social)/.test(path))
              throw new APIError('FORBIDDEN', { code: 'hesap_kapali', message: tr.hata.hesapKapali });
            if (!u || u.deletedAt) return false;
            const prior = (session as { authMethod?: string | null }).authMethod ?? null;
            return {
              data: {
                ...session,
                authMethod: prior ?? authMethodFor(ctx as HookCtx | null),
                expiresAt: sessionExpiry(session.expiresAt, ctx, new Date()),
              },
            };
          },
        },
      },
    },
  });
  return auth;
}

export type KazuistAuth = ReturnType<typeof createAuth>;
