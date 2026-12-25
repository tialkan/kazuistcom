import { createServer, type AddressInfo, type Socket } from 'node:net';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { afterAll, describe, expect, it } from 'vitest';
import { authHandler } from '../handlers.ts';
import { MailUnavailableError, smtpMailer, smtpOptions } from '../mailer.ts';
import { authReq, createHarness, signUp } from './harness.ts';

/**
 * A provider that hangs or offers no encryption (review A5). Fake SMTP servers on this machine; `plainLoopback`
 * false makes the mailer treat them like a remote provider.
 */
const closers: (() => void)[] = [];
afterAll(() => closers.forEach((c) => c()));

/** Starts a server; `seen` collects what the client sent. */
async function server(onConnect: (s: Socket) => void, onLine?: (line: string, s: Socket) => void) {
  const seen: Buffer[] = [];
  const sockets = new Set<Socket>();
  const srv = createServer((s) => {
    sockets.add(s);
    s.on('error', () => {});
    s.on('data', (d) => {
      const chunk = Buffer.from(d);
      seen.push(chunk);
      for (const l of chunk.toString('latin1').split('\r\n')) if (l) onLine?.(l, s);
    });
    onConnect(s);
  });
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  closers.push(() => {
    sockets.forEach((s) => s.destroy());
    srv.close();
  });
  return { port: (srv.address() as AddressInfo).port, sent: () => Buffer.concat(seen) };
}

const limits = { connectMs: 1, idleMs: 2 };

describe('smtpOptions', () => {
  it.each([
    ['smtp://u:p%40x@mail.example.invalid:587', { port: 587, secure: false, requireTLS: true }],
    ['smtp://mail.example.invalid', { port: 587, secure: false, requireTLS: true }],
    ['smtp://mail.example.invalid:25', { port: 25, secure: false, requireTLS: true }],
    ['smtp://mail.example.invalid:465', { port: 465, secure: true, requireTLS: false }],
    ['smtps://mail.example.invalid', { port: 465, secure: true, requireTLS: false }],
    ['smtp://127.0.0.1:1025', { port: 1025, secure: false, requireTLS: false }],
    ['smtp://localhost:1025', { port: 1025, secure: false, requireTLS: false }],
    ['smtp://[::1]:1025', { host: '::1', secure: false, requireTLS: false }],
    ['smtp://127.0.0.1.example.invalid:587', { secure: false, requireTLS: true }],
    ['smtp://localhost.example.invalid:587', { secure: false, requireTLS: true }],
  ])('%s', (url, want) => {
    expect(smtpOptions(url, limits)).toMatchObject(want);
  });

  it('decodes the login and ignores a query string that would weaken the connection', () => {
    const o = smtpOptions(
      'smtp://u:p%40x@mail.example.invalid:587?requireTLS=false&ignoreTLS=true&socketTimeout=999999',
      limits,
    );
    expect(o).toEqual({
      host: 'mail.example.invalid',
      port: 587,
      secure: false,
      requireTLS: true,
      auth: { user: 'u', pass: 'p@x' },
      connectionTimeout: 1,
      greetingTimeout: 1,
      socketTimeout: 2,
    });
  });
});

describe('a malformed MAIL_SMTP_URL', () => {
  it('fails when a mail is sent, not when the mailer is built, and never repeats the URL', async () => {
    const bad = 'smtp://u:gizli@mail.example.invalid:abc';
    await expect(smtpMailer(bad).sendCode('a@example.invalid', 'sign-in', '123456')).rejects.toThrow(
      MailUnavailableError,
    );
    expect(() => smtpOptions(bad, limits)).toThrow(/^MAIL_SMTP_URL is not a valid URL$/);
  });

  it('takes a bare percent sign in the password as written', () => {
    expect(smtpOptions('smtp://u:50%zz@mail.example.invalid', limits).auth?.pass).toBe('50%zz');
  });
});

describe('encryption is mandatory', () => {
  const plain = () =>
    server(
      (s) => s.write('220 sahte ESMTP\r\n'),
      (line, s) => s.write(line.startsWith('EHLO') ? '250-sahte\r\n250 AUTH PLAIN LOGIN\r\n' : '502 yok\r\n'),
    );

  it('port 587 rule: a server without STARTTLS gets neither the login nor the message', async () => {
    const srv = await plain();
    const mailer = smtpMailer(`smtp://kullanici:gizli@127.0.0.1:${srv.port}`, undefined, false);
    await expect(mailer.sendCode('a@example.invalid', 'sign-in', '123456')).rejects.toThrow(
      MailUnavailableError,
    );
    await expect(mailer.probe()).rejects.toThrow(MailUnavailableError);
    const sent = srv.sent().toString('latin1');
    expect(sent).toContain('STARTTLS');
    expect(sent).not.toMatch(/AUTH|MAIL FROM|123456/);
  });

  it('port 465 rule: the first byte is a TLS handshake', async () => {
    const srv = await server(() => {});
    void smtpMailer(`smtps://127.0.0.1:${srv.port}`)
      .probe()
      .catch(() => {});
    await expect.poll(() => srv.sent()[0]).toBe(0x16);
  });

  it('a mail catcher on this machine still takes plain text', async () => {
    let data = false;
    const srv = await server(
      (s) => s.write('220 yakalayici\r\n'),
      (line, s) => {
        if (data) {
          if (line === '.') {
            data = false;
            s.write('250 tamam\r\n');
          }
        } else if (line === 'DATA') {
          data = true;
          s.write('354 devam\r\n');
        } else s.write('250 tamam\r\n');
      },
    );
    await smtpMailer(`smtp://127.0.0.1:${srv.port}`).sendCode('a@example.invalid', 'sign-in', '123456');
    expect(srv.sent().toString('latin1')).toContain('123456');
  });
});

describe('a provider that hangs', () => {
  /** Timed through the real handler: what a reader who asked for a code waits for. */
  async function timed(email: string) {
    const t = performance.now();
    const res = await authHandler(
      authReq('/email-otp/send-verification-otp', { email, type: 'email-verification' }),
    );
    return { ms: performance.now() - t, status: res.status, body: (await res.json()) as { message: string } };
  }

  it('never greets, or keeps sending single bytes: 503 within 15 seconds, with or without an account', async () => {
    const silent = await server(() => {});
    const trickle = await server((s) => {
      const t = setInterval(() => s.write('2'), 500);
      s.on('close', () => clearInterval(t));
    });
    // A greeting, then an endless EHLO answer: every line restarts nodemailer's idle limit.
    const endless = await server(
      (s) => s.write('220 sahte\r\n'),
      (line, s) => {
        if (!line.startsWith('EHLO')) return;
        const t = setInterval(() => s.write('250-devam\r\n'), 500);
        s.on('close', () => clearInterval(t));
      },
    );
    for (const srv of [silent, trickle, endless]) {
      const h = await createHarness({ mailer: smtpMailer(`smtp://127.0.0.1:${srv.port}`, undefined, false) });
      await signUp('bekleyen@example.invalid');
      const [known, unknown] = await Promise.all([
        timed('bekleyen@example.invalid'),
        timed('hesabi-yok@example.invalid'),
      ]);
      for (const r of [known, unknown]) {
        expect(r.status).toBe(503);
        expect(r.body.message).toBe(tr.hata.epostaYok);
        expect(r.ms).toBeLessThan(15_000);
      }
      await h.pg.close();
    }
  }, 90_000);
});
