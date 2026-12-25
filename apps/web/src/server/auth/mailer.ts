import { AsyncLocalStorage } from 'node:async_hooks';
import nodemailer from 'nodemailer';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };

/**
 * Transactional mail sent synchronously from the web process (sign in codes, edu.tr codes).
 * Codes never enter the jobs table (Ek C.3: payload carries ids only). Other notifications go
 * through notify.send jobs in apps/worker-node/src/notify.
 */
export type CodePurpose =
  'sign-in' | 'email-verification' | 'forget-password' | 'change-email' | 'edu' | 'kvkk-guest';

export interface Mailer {
  /** False when no provider is configured: forms that send a code answer 503 before doing anything. */
  readonly configured: boolean;
  sendCode(to: string, purpose: CodePurpose, code: string): Promise<void>;
  /** A notice that carries no code (account closed, staff warning). */
  sendText(to: string, mail: { subject: string; text: string }): Promise<void>;
  /** Connects and logs in like sendCode but sends nothing; throws MailUnavailableError when that fails. */
  probe(): Promise<void>;
}

/** A code could not be handed to the mail provider (none configured, or the provider failed). */
export class MailUnavailableError extends Error {
  override name = 'MailUnavailableError';
}

/**
 * Better Auth catches a failed sendVerificationOTP and answers 200 (runInBackgroundOrAwait), which would make
 * a form look successful without a code. authHandler runs each request in trackMail and answers 503 when the send
 * callback reported a failure. `tried` stays false when Better Auth silently skipped the mail because the address
 * has no account (or already has one): authHandler then probes the provider, so an outage answers 503 for both.
 */
interface MailState {
  tried: boolean;
  failed: boolean;
  /** The budget let this request send its code (mail-budget.ts). */
  taken: boolean;
}
const mailState = new AsyncLocalStorage<MailState>();

export const mailTaken = (): boolean => mailState.getStore()?.taken === true;

export function noteMail(what: keyof MailState): void {
  const s = mailState.getStore();
  if (s) s[what] = true;
}

export async function trackMail<T>(
  fn: () => Promise<T>,
): Promise<{ value: T; tried: boolean; failed: boolean }> {
  const state: MailState = { tried: false, failed: false, taken: false };
  const value = await mailState.run(state, fn);
  return { value, tried: state.tried, failed: state.failed };
}

const subjects: Record<CodePurpose, string> = tr.eposta.konu;

export function codeMail(purpose: CodePurpose, code: string): { subject: string; text: string } {
  return { subject: subjects[purpose], text: tr.eposta.kodMetni.replace('{kod}', code) };
}

export interface SmtpLimits {
  /** DNS, TCP, greeting and the TLS upgrade together (nodemailer connectionTimeout). */
  connectMs: number;
  /** Longest silence on an open connection (nodemailer socketTimeout). */
  idleMs: number;
}

const isLoopback = (host: string) =>
  host === 'localhost' || host === '[::1]' || /^127(\.\d{1,3}){3}$/.test(host);

/** A password with a bare percent sign is taken as written. */
const decoded = (v: string) => {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

/**
 * nodemailer options for MAIL_SMTP_URL. Port 465 or smtps: speaks TLS from the first byte; every other port must
 * upgrade with STARTTLS before the login and the message, otherwise nothing is sent (requireTLS). Plain text is left
 * to a mail catcher on this machine (Mailpit); tests pass `plainLoopback` false to meet the production rule there.
 * The URL is read here because nodemailer lets its query string override these options, so a query string is ignored.
 * apps/worker-node/src/notify/transports.ts keeps the same function; change both.
 */
export function smtpOptions(url: string, limits: SmtpLimits, plainLoopback = true) {
  // The error of URL carries its input, that is the provider password; it must not reach a log.
  if (!URL.canParse(url)) throw new Error('MAIL_SMTP_URL is not a valid URL');
  const u = new URL(url);
  const port = Number(u.port) || (u.protocol === 'smtps:' ? 465 : 587);
  const secure = u.protocol === 'smtps:' || port === 465;
  return {
    host: u.hostname.replace(/^\[|\]$/g, ''),
    port,
    secure,
    requireTLS: !secure && !(plainLoopback && isLoopback(u.hostname)),
    auth: u.username ? { user: decoded(u.username), pass: decoded(u.password) } : undefined,
    connectionTimeout: limits.connectMs,
    greetingTimeout: limits.connectMs,
    socketTimeout: limits.idleMs,
  };
}

/**
 * A web request waits this long for the provider, then the form answers 503. The nodemailer limits alone do not bound
 * it: socketTimeout restarts with every byte. The rest of the request fits in the 15 seconds promised to the reader.
 */
export const SEND_DEADLINE_MS = 12_000;
const webLimits: SmtpLimits = { connectMs: 10_000, idleMs: 10_000 };

/** SMTP mailer; in development MAIL_SMTP_URL points to Mailpit (smtp://localhost:1025). */
export function smtpMailer(
  url: string,
  from = '"Kazuist" <bildirim@kazuist.com>',
  plainLoopback = true,
): Mailer {
  // Created on first use: a malformed URL makes the mail forms answer 503 and leaves password sign in working.
  let transport: ReturnType<typeof open> | undefined;
  const open = () => nodemailer.createTransport(smtpOptions(url, webLimits, plainLoopback));
  const bounded = async (work: (t: ReturnType<typeof open>) => Promise<unknown>) => {
    let timer: NodeJS.Timeout | undefined;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('deadline')), SEND_DEADLINE_MS);
    });
    try {
      await Promise.race([work((transport ??= open())), deadline]);
    } catch {
      // The provider's error may carry the address; only the class leaves this function.
      throw new MailUnavailableError('mail provider failed');
    } finally {
      clearTimeout(timer);
    }
  };
  const sendText: Mailer['sendText'] = (to, m) =>
    bounded((t) => t.sendMail({ from, to, subject: m.subject, text: m.text }));
  return {
    configured: true,
    sendCode: (to, purpose, code) => sendText(to, codeMail(purpose, code)),
    sendText,
    probe: () => bounded((t) => t.verify()),
  };
}

/** Fails loudly when no provider is configured (plan 14.6, wt.149d): never pretends success. */
export const unconfiguredMailer: Mailer = {
  configured: false,
  async sendCode() {
    throw new MailUnavailableError('mail provider not configured');
  },
  async sendText() {
    throw new MailUnavailableError('mail provider not configured');
  },
  async probe() {
    throw new MailUnavailableError('mail provider not configured');
  },
};

export class MemoryMailer implements Mailer {
  readonly sent: { to: string; purpose: CodePurpose; code: string }[] = [];
  readonly texts: { to: string; subject: string; text: string }[] = [];
  /** Tests switch these to exercise the 503 paths: no provider, or a provider that fails. */
  configured = true;
  failing = false;
  async sendCode(to: string, purpose: CodePurpose, code: string) {
    if (!this.configured || this.failing) throw new MailUnavailableError('memory mailer unavailable');
    this.sent.push({ to, purpose, code });
  }
  async sendText(to: string, mail: { subject: string; text: string }) {
    if (!this.configured || this.failing) throw new MailUnavailableError('memory mailer unavailable');
    this.texts.push({ to, ...mail });
  }
  async probe() {
    if (!this.configured || this.failing) throw new MailUnavailableError('memory mailer unavailable');
  }
  last(to: string, purpose?: CodePurpose) {
    return [...this.sent].reverse().find((m) => m.to === to && (!purpose || m.purpose === purpose));
  }
}
