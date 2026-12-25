import { createHmac } from 'node:crypto';
import type { BetterAuthPlugin } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { expireCookie, parseCookies, setRequestCookie } from 'better-auth/cookies';
import { rememberHeader } from './remember-header.ts';

/**
 * "Beni hatırla" on every sign in path (ADR-0044). A login cookie may outlive the browser only when the reader asked
 * for it, so every path opens a browser session unless the request says otherwise.
 *
 * Better Auth 1.7.31 takes the choice only on /sign-in/email and /sign-up/email, and keeps the reader signed in when
 * it is missing. Its other paths (e-mail code, passkey, Google, Apple) ask the signed `dont_remember` cookie of the
 * request instead: with it setSessionCookie writes no Max-Age, repeats the cookie and getSession never extends the
 * session. So the choice is put into the request headers the endpoint reads, before it runs. The original request,
 * and with it the origin check, is left alone. This leans on the cookie's name and signature format: beni-hatirla.test.ts
 * drives every path through the real handler and fails when an upgrade changes either.
 */

/** Paths where Better Auth has its own body field. A missing field means "do not remember" here. */
const bodyPaths: readonly string[] = ['/sign-in/email', '/sign-up/email'];

/**
 * Endpoints that open a session for a caller who has none. The others that write a session cookie (second step,
 * password change, TOTP enrolment, address correction) continue a session or a sign in and follow its cookie.
 */
export function opensSession(path: string | undefined): boolean {
  if (!path) return false;
  return (
    path === '/sign-up/email' ||
    path === '/passkey/verify-authentication' ||
    path.startsWith('/sign-in/') ||
    path.startsWith('/callback/')
  );
}

interface ChoiceCtx {
  path?: string;
  body?: unknown;
  headers?: Headers | HeadersInit;
}

/** Google and Apple come back with a redirect that carries no choice, so they always open a browser session. */
export function askedToBeRemembered(ctx: ChoiceCtx): boolean {
  if (ctx.path && bodyPaths.includes(ctx.path))
    return (ctx.body as { rememberMe?: unknown } | undefined)?.rememberMe === true;
  return new Headers(ctx.headers).get(rememberHeader) === '1';
}

/** Value of a signed cookie in the format of better-call (value, dot, standard base64 HMAC-SHA256). */
const signed = (value: string, secret: string) =>
  `${value}.${createHmac('sha256', secret).update(value).digest('base64')}`;

function withoutCookie(headers: Headers, name: string): void {
  const kept = (headers.get('cookie') ?? '')
    .split(';')
    .map((c) => c.trim())
    .filter((c) => c && c.slice(0, c.indexOf('=')) !== name);
  // The hook runner only sets the headers it gets back, so an empty value is what removes the old one.
  if (headers.has('cookie')) headers.set('cookie', kept.join('; '));
}

/** A session that is not remembered ends in the database after a day, as Better Auth does with a password. */
const SHORT_SESSION_MS = 24 * 60 * 60 * 1000;

interface SessionHookCtx {
  headers?: Headers | HeadersInit;
  context?: { secret?: string; authCookies?: { dontRememberToken: { name: string } } };
}

/** expiresAt of a new sessions row: the same `dont_remember` cookie decides the row and the session cookie. */
export function sessionExpiry(expiresAt: Date, ctx: SessionHookCtx | null | undefined, now: Date): Date {
  const name = ctx?.context?.authCookies?.dontRememberToken.name;
  const secret = ctx?.context?.secret;
  if (!name || !secret) return expiresAt;
  const value = parseCookies(new Headers(ctx.headers).get('cookie') ?? '').get(name);
  if (value !== signed('true', secret)) return expiresAt;
  return new Date(Math.min(expiresAt.getTime(), now.getTime() + SHORT_SESSION_MS));
}

/** Must stand after bearer(), which rebuilds the cookie header of requests that carry a token. */
export function rememberMe() {
  return {
    id: 'kazuist-remember-me',
    hooks: {
      before: [
        {
          matcher: (ctx) => opensSession(ctx.path),
          handler: createAuthMiddleware(async (ctx) => {
            const cookie = ctx.context.authCookies.dontRememberToken;
            const remember = askedToBeRemembered(ctx);
            const headers = new Headers(ctx.headers);
            const had = parseCookies(headers.get('cookie') ?? '').has(cookie.name);
            withoutCookie(headers, cookie.name);
            if (!remember) setRequestCookie(headers, cookie.name, signed('true', ctx.context.secret));
            // A choice left over from an earlier visit must not end the session the reader asks to keep.
            else if (had) expireCookie(ctx, cookie);
            const body = bodyPaths.includes(ctx.path)
              ? { body: { ...(ctx.body as Record<string, unknown>), rememberMe: remember } }
              : {};
            return { context: { headers, ...body } };
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}
