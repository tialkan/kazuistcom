import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { logEvent } from '@kazuist/log';
import { mailboxHash } from './hash.ts';
import { checkClient, rules, type RateLimiter } from './rate-limit.ts';

/**
 * Ceiling on the mails that carry a code (sign in, address check, reset, address correction, edu.tr, KVKK application
 * without an account). Two harms are bounded: filling somebody's mailbox, and using up the quota and the sending
 * reputation at the provider.
 *
 * Requests are counted, not deliveries, and before the address is looked up: an address with an account and one
 * without get the same answers.
 *
 * The other side of a limit per recipient is that somebody can use it up for another person. The balance: one IP alone
 * cannot (codeIpRecipient is lower than the limit of the address), the main window is an hour, and a password, a
 * passkey and every open session keep working. The daily limit stays because without it the same person would get 120
 * mails a day.
 */
export interface MailLimits {
  /** All code mails of the site in 24 hours. */
  siteDaily: number;
  /** To one mailbox in an hour and in 24 hours. */
  recipientHourly: number;
  recipientDaily: number;
}

/**
 * A new account needs one or two codes, so 100 a day carry about 50 new accounts, and a day of abuse costs 100 mails
 * of the monthly quota (docs/runbook/ilk-kurulum.md). Five in an hour: a code that is late is asked for two or three
 * times. MAIL_CODE_DAILY_LIMIT is raised for a launch day, without a new build.
 */
export const defaultMailLimits: MailLimits = { siteDaily: 100, recipientHourly: 5, recipientDaily: 10 };

const names = {
  siteDaily: 'MAIL_CODE_DAILY_LIMIT',
  recipientHourly: 'MAIL_CODE_RECIPIENT_HOURLY',
  recipientDaily: 'MAIL_CODE_RECIPIENT_DAILY',
} as const;

export function mailLimitsFromEnv(env: Record<string, string | undefined>): MailLimits {
  const read = (key: keyof MailLimits) => {
    const raw = env[names[key]]?.trim();
    if (!raw) return defaultMailLimits[key];
    if (/^[1-9]\d{0,6}$/.test(raw)) return Number(raw);
    logEvent('warn', 'mail-budget', { warning: 'not a positive number, default used', name: names[key] });
    return defaultMailLimits[key];
  };
  return {
    siteDaily: read('siteDaily'),
    recipientHourly: read('recipientHourly'),
    recipientDaily: read('recipientDaily'),
  };
}

export type BudgetResult = 'ok' | 'site_full' | { retryAfterSec: number };

const HOUR = 3600;
const DAY = 86_400;

export class MailBudget {
  private readonly limiter: RateLimiter;
  private readonly secret: string;
  private readonly trustedProxies: number;
  private readonly notify?: (m: { subject: string; text: string }) => void;
  limits: MailLimits;

  constructor(deps: {
    limiter: RateLimiter;
    /** Keys the hash that stands for the address in the counter store. */
    secret: string;
    limits: MailLimits;
    trustedProxies: number;
    /** Tells the staff that the ceiling is near or reached; must not throw. */
    notify?: (m: { subject: string; text: string }) => void;
  }) {
    this.limiter = deps.limiter;
    this.secret = deps.secret;
    this.limits = deps.limits;
    this.trustedProxies = deps.trustedProxies;
    this.notify = deps.notify;
  }

  /** Takes one mail to `to`. The site is counted last: a request refused before that costs the others nothing. */
  async take(headers: Headers, to: string): Promise<BudgetResult> {
    const box = mailboxHash(this.secret, to);
    const client = (rule: typeof rules.codeIpDay, about?: string) =>
      checkClient(this.limiter, this.trustedProxies, headers, rule, about);
    const here = await client(rules.codeIpRecipient, `:${box}`);
    if (!here.ok) return here;
    for (const [name, limit, windowSec] of [
      ['code-to-hour', this.limits.recipientHourly, HOUR],
      ['code-to-day', this.limits.recipientDaily, DAY],
    ] as const) {
      const d = await this.limiter.check({ name, limit, windowSec }, box);
      if (!d.ok) return d;
    }
    const share = await client(rules.codeIpDay);
    if (!share.ok) return share;
    const { count } = await this.limiter.hit('code-site-day', DAY, 'all');
    this.warn(count);
    return count > this.limits.siteDaily ? 'site_full' : 'ok';
  }

  /** Once at 80 percent and once at the ceiling; every count is seen by exactly one request. */
  private warn(count: number): void {
    const limit = this.limits.siteDaily;
    const full = count === limit;
    if (!full && count !== Math.ceil(limit * 0.8)) return;
    logEvent('warn', 'mail-budget', {
      warning: full ? 'daily ceiling reached' : 'near the ceiling',
      count,
      limit,
    });
    const t = full ? tr.eposta.kodTavaniDolu : tr.eposta.kodTavaniYakin;
    const fill = (s: string) => s.replace('{sayi}', String(count)).replace('{tavan}', String(limit));
    this.notify?.({ subject: t.konu, text: fill(t.metin) });
  }
}
