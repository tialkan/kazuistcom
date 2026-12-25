import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

/** Keyed hash used as proof in append only tables after a user is deleted (consents, audit_log). */
export function subjectHash(secret: string, id: string): string {
  return createHmac('sha256', secret).update(`subject:${id}`).digest('hex');
}

/**
 * A mailbox in the counter store, without the address itself. Letter case and a +tag make no difference: both reach
 * the same person at the large providers.
 */
export function mailboxHash(secret: string, email: string): string {
  const [, local = email, domain = ''] = /^([^+@]*)[^@]*(@.*)$/.exec(email.trim().toLowerCase()) ?? [];
  return createHmac('sha256', secret).update(`mailbox:${local}${domain}`).digest('hex').slice(0, 32);
}

/**
 * The address of a sign in attempt in the counter store. Unlike mailboxHash it folds nothing but letter case: accounts on
 * a@ and a+x@ are two accounts, and a sign in to one must not clear the wrong passwords counted for the other.
 */
export function loginHash(secret: string, email: string): string {
  return createHmac('sha256', secret).update(`login:${email.toLowerCase()}`).digest('hex').slice(0, 32);
}

export function codeHash(secret: string, scope: string, code: string): string {
  return createHmac('sha256', secret).update(`${scope}:${code}`).digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a, 'hex');
  const y = Buffer.from(b, 'hex');
  return x.length === y.length && timingSafeEqual(x, y);
}

export function sixDigitCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}
