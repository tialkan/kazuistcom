import { createServer, type AddressInfo, type Socket } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { smtpOptions, smtpTransport } from '../transports.ts';

/** The worker's connection rules against fake servers on this machine (review A5). */
const closers: (() => void)[] = [];
afterEach(() => closers.splice(0).forEach((c) => c()));

async function server(greeting: string | null) {
  let sent = '';
  const sockets = new Set<Socket>();
  const srv = createServer((s) => {
    sockets.add(s);
    s.on('error', () => {});
    s.on('data', (d) => {
      const chunk = Buffer.from(d).toString('latin1');
      sent += chunk;
      s.write(chunk.startsWith('EHLO') ? '250-sahte\r\n250 AUTH PLAIN\r\n' : '502 yok\r\n');
    });
    if (greeting) s.write(greeting);
  });
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  closers.push(() => {
    sockets.forEach((s) => s.destroy());
    srv.close();
  });
  return { url: `smtp://u:gizli@127.0.0.1:${(srv.address() as AddressInfo).port}`, sent: () => sent };
}

const mail = { to: 'a@example.invalid', subject: 'Konu', text: 'Metin' };

describe('worker SMTP connection', () => {
  it('requires TLS outside this machine and ignores the query string', () => {
    const l = { connectMs: 10, idleMs: 20 };
    expect(smtpOptions('smtp://mail.example.invalid:587?requireTLS=false', l)).toMatchObject({
      secure: false,
      requireTLS: true,
      connectionTimeout: 10,
      greetingTimeout: 10,
      socketTimeout: 20,
    });
    expect(smtpOptions('smtp://mail.example.invalid:465', l)).toMatchObject({ secure: true });
    expect(smtpOptions('smtp://127.0.0.1:1025', l)).toMatchObject({ secure: false, requireTLS: false });
  });

  it('a server without STARTTLS gets neither the login nor the message', async () => {
    const srv = await server('220 sahte\r\n');
    const t = smtpTransport(srv.url, undefined, undefined, { plainLoopback: false });
    await expect(t.send(mail)).rejects.toThrow();
    expect(srv.sent()).toContain('STARTTLS');
    expect(srv.sent()).not.toMatch(/AUTH|MAIL FROM/);
  });

  it('a malformed URL fails the send without repeating the URL', async () => {
    const t = smtpTransport('smtp://u:gizli@mail.example.invalid:abc');
    await expect(t.send(mail)).rejects.toThrow(/^MAIL_SMTP_URL is not a valid URL$/);
  });

  it('a server that never greets ends in an error instead of holding the worker', async () => {
    const srv = await server(null);
    const t = smtpTransport(srv.url, undefined, undefined, { limits: { connectMs: 300, idleMs: 300 } });
    await expect(t.send(mail)).rejects.toMatchObject({ code: 'ETIMEDOUT' });
  });
});
