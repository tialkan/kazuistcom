import { isIPv6 } from 'node:net';
import { logEvent } from '@kazuist/log';

/**
 * Fixed window rate limiter for identity endpoints (plan 5.6/3). Counters live in Valkey in
 * production so every web instance shares them; tests use the in-memory store.
 */
export interface RateLimitStore {
  /** Increment `key`; the window starts at the first hit and lasts `windowSec`. */
  hit(key: string, windowSec: number): Promise<{ count: number; ttlSec: number }>;
  /** Takes one attempt: 0 when it may go on, else the seconds to wait (BackoffRule). */
  backoff(key: string, rule: BackoffRule): Promise<number>;
  /** Forgets the attempts taken with `backoff`. */
  clear(key: string): Promise<void>;
}

/**
 * Growing wait instead of a lock. `free` attempts pass one after another; after that every attempt that passes starts
 * a wait of baseSec, twice as long each time, never longer than maxSec. A refused attempt changes nothing, so asking
 * again does not prolong the wait. Forgotten forgetSec after the last wait ended. The attempt is taken before the
 * password is compared: attempts sent at once pass one by one.
 */
export interface BackoffRule {
  name: string;
  free: number;
  baseSec: number;
  maxSec: number;
  forgetSec: number;
}

export interface RateRule {
  name: string;
  limit: number;
  windowSec: number;
}

export interface RateDecision {
  ok: boolean;
  retryAfterSec: number;
}

export class MemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();
  private readonly waits = new Map<string, { taken: number; until: number }>();
  constructor(private readonly now: () => number = Date.now) {}
  async hit(key: string, windowSec: number) {
    const t = this.now();
    let b = this.buckets.get(key);
    if (!b || b.resetAt <= t) {
      b = { count: 0, resetAt: t + windowSec * 1000 };
      this.buckets.set(key, b);
    }
    b.count += 1;
    return { count: b.count, ttlSec: Math.max(1, Math.ceil((b.resetAt - t) / 1000)) };
  }
  async backoff(key: string, rule: BackoffRule) {
    const t = this.now();
    const w = this.waits.get(key);
    if (w && w.until > t) return Math.ceil((w.until - t) / 1000);
    const taken = w && w.until + rule.forgetSec * 1000 > t ? w.taken + 1 : 1;
    const wait = taken < rule.free ? 0 : Math.min(rule.maxSec, rule.baseSec * 2 ** (taken - rule.free));
    this.waits.set(key, { taken, until: t + wait * 1000 });
    return 0;
  }
  async clear(key: string) {
    this.waits.delete(key);
  }
}

/** Minimal Valkey client surface (iovalkey and ioredis both provide `eval`). */
export interface ValkeyEvalClient {
  eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<unknown>;
  del(key: string): Promise<unknown>;
}

const HIT_SCRIPT = `
local c = redis.call('INCR', KEYS[1])
if c == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
local t = redis.call('TTL', KEYS[1])
return {c, t}`;

/** ARGV: free, baseMs, maxMs, forgetMs. The clock is the server's, shared by every web instance. */
const BACKOFF_SCRIPT = `
local c = redis.call('TIME')
local now = tonumber(c[1]) * 1000 + math.floor(tonumber(c[2]) / 1000)
local s = redis.call('HMGET', KEYS[1], 'n', 'u')
local n, u = tonumber(s[1] or 0), tonumber(s[2] or 0)
if u > now then return u - now end
n = n + 1
local wait = 0
if n >= tonumber(ARGV[1]) then
  wait = math.min(tonumber(ARGV[3]), tonumber(ARGV[2]) * 2 ^ math.min(n - tonumber(ARGV[1]), 40))
end
redis.call('HSET', KEYS[1], 'n', n, 'u', string.format('%.0f', now + wait))
redis.call('PEXPIRE', KEYS[1], string.format('%.0f', wait + tonumber(ARGV[4])))
return 0`;

export class ValkeyRateLimitStore implements RateLimitStore {
  constructor(
    private readonly client: ValkeyEvalClient,
    private readonly prefix = 'rl:',
  ) {}
  async hit(key: string, windowSec: number) {
    const res = (await this.client.eval(HIT_SCRIPT, 1, this.prefix + key, windowSec)) as [number, number];
    return { count: Number(res[0]), ttlSec: Math.max(1, Number(res[1])) };
  }
  async backoff(key: string, r: BackoffRule) {
    const ms = await this.client.eval(
      BACKOFF_SCRIPT,
      1,
      this.prefix + key,
      r.free,
      r.baseSec * 1000,
      r.maxSec * 1000,
      r.forgetSec * 1000,
    );
    return Math.ceil(Number(ms) / 1000);
  }
  async clear(key: string) {
    await this.client.del(this.prefix + key);
  }
}

export const rules = {
  /** Sign in, sign up, OTP and passkey ceremonies under /api/auth, per IP. */
  authIp: { name: 'auth-ip', limit: 30, windowSec: 60 },
  /** Sign ups per IP. Apart from codeIp: a sign up sends no mail, the address check after it does. */
  signUpIp: { name: 'sign-up-ip', limit: 5, windowSec: 600 },
  /** Requests that send an e-mail code, per IP. */
  codeIp: { name: 'code-ip', limit: 5, windowSec: 600 },
  /** Code mails one IP may cause in a day: a fifth of the default daily ceiling of the site (mail-budget.ts). */
  codeIpDay: { name: 'code-ip-day', limit: 20, windowSec: 86400 },
  /** Code mails from one IP to one address; below the limit of the address itself, so one IP cannot use that up. */
  codeIpRecipient: { name: 'code-ip-to', limit: 4, windowSec: 3600 },
  /** edu.tr code requests per user. */
  eduUser: { name: 'edu-user', limit: 3, windowSec: 3600 },
  /** Account endpoints per user. */
  meUser: { name: 'me-user', limit: 60, windowSec: 60 },
  /** Data export per user (expensive). */
  exportUser: { name: 'export-user', limit: 3, windowSec: 3600 },
  /** KVKK applications per user. */
  kvkkUser: { name: 'kvkk-user', limit: 5, windowSec: 86400 },
  /** KVKK applications without an account, per IP. */
  kvkkGuestIp: { name: 'kvkk-guest-ip', limit: 5, windowSec: 3600 },
  /** Guest code confirmation, per IP and per application (brute force of the 6 digits). */
  kvkkVerifyIp: { name: 'kvkk-verify-ip', limit: 20, windowSec: 3600 },
  kvkkVerifyId: { name: 'kvkk-verify-id', limit: 5, windowSec: 3600 },
  /** Takedown intake per IP. */
  takedownIp: { name: 'takedown-ip', limit: 10, windowSec: 3600 },
  /** Push target registrations (Web Push, APNs) per user. */
  pushUser: { name: 'push-user', limit: 20, windowSec: 3600 },
  /** Admin TOTP step per user. */
  stepUpUser: { name: 'step-up-user', limit: 5, windowSec: 600 },
  /** Admin API per user. */
  adminUser: { name: 'admin-user', limit: 300, windowSec: 60 },
  /** Public profession list per IP. */
  publicIp: { name: 'public-ip', limit: 120, windowSec: 60 },
} satisfies Record<string, RateRule>;

/**
 * Wrong passwords for one address, from any IP. Five in a row are free; then 5, 10, 20 seconds and so on up to five
 * minutes: at most 300 guesses a day against one account however many IPs take part, none of the common passwords
 * among them. Never a lock: the right password works as soon as a wait ends and clears it, and an e-mail code or a
 * passkey works during one. With the longest wait the counter lives one day, as the privacy notice says of all of them.
 */
export const passwordBackoff: BackoffRule = {
  name: 'password',
  free: 5,
  baseSec: 5,
  maxSec: 300,
  forgetSec: 86100,
};

export class RateLimiter {
  constructor(private readonly store: RateLimitStore) {}
  /** Counts one hit without judging it. */
  hit(name: string, windowSec: number, subject: string) {
    return this.store.hit(`${name}:${subject}`, windowSec);
  }
  /** 0 when the attempt may go on, else the seconds to wait. */
  attempt(rule: BackoffRule, subject: string): Promise<number> {
    return this.store.backoff(`${rule.name}:${subject}`, rule);
  }
  succeeded(rule: BackoffRule, subject: string): Promise<void> {
    return this.store.clear(`${rule.name}:${subject}`);
  }
  async check(rule: RateRule, subject: string): Promise<RateDecision> {
    const { count, ttlSec } = await this.store.hit(`${rule.name}:${subject}`, rule.windowSec);
    return { ok: count <= rule.limit, retryAfterSec: count <= rule.limit ? 0 : ttlSec };
  }
}

/**
 * Client IP with a fixed number of trusted proxies (plan 5.6/3, wt.71): take the entry that the
 * outermost trusted proxy appended, never the client supplied left end of X-Forwarded-For.
 */
export function clientIp(headers: Headers, trustedProxies: number): string {
  const xff = headers.get('x-forwarded-for');
  if (trustedProxies > 0 && xff) {
    const parts = xff
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const pick = parts[parts.length - trustedProxies];
    if (pick) return pick;
  }
  return headers.get('x-real-ip')?.trim() || 'unknown';
}

/** What one client is counted by: the address, or the /64 of an IPv6 address (a single line owns all of it). */
export function ipSubject(ip: string): string {
  const v6 = ip.split('%')[0] as string;
  if (!isIPv6(v6)) return ip;
  const mapped = /^::ffff:(\d+(?:\.\d+){3})$/i.exec(v6);
  if (mapped) return mapped[1] as string;
  // URL writes every form of an address the same way, with at most one "::".
  const [head = '', tail] = new URL(`http://[${v6}]`).hostname.slice(1, -1).split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const zeros = Array<string>(tail === undefined ? 0 : 8 - left.length - right.length).fill('0');
  return `${[...left, ...zeros, ...right].slice(0, 4).join(':')}::/64`;
}

/**
 * Per IP limit. When the IP cannot be read (no proxy header) every such client shares one bucket, so it
 * gets a tenth of the limit and the event is logged (D-05). `about` narrows the count, e.g. to one recipient.
 */
export async function checkClient(
  limiter: RateLimiter,
  trustedProxies: number,
  headers: Headers,
  rule: RateRule,
  about = '',
): Promise<RateDecision> {
  const ip = clientIp(headers, trustedProxies);
  if (ip !== 'unknown') return limiter.check(rule, ipSubject(ip) + about);
  logEvent('warn', 'rate-limit', { rule: rule.name, ip: 'unknown' });
  return limiter.check(
    {
      name: `${rule.name}-unknown`,
      limit: Math.max(1, Math.floor(rule.limit / 10)),
      windowSec: rule.windowSec,
    },
    'unknown' + about,
  );
}
