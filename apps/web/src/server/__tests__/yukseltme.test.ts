import { createServer } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import { expect, it } from 'vitest';
import { yukseltmeyiKapat } from '../yukseltme.ts';

it('an upgrade request is answered as a plain one, on the first connection too', async () => {
  yukseltmeyiKapat();
  const server = createServer((_req, res) => res.end('sayfa'));
  // As Next.js does with an address it does not know: no answer.
  server.on('upgrade', () => {});
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  try {
    const { port } = server.address() as AddressInfo;
    for (let i = 0; i < 2; i++) {
      const yanit = await new Promise<string>((ok, fail) => {
        const s = connect(port, '127.0.0.1', () =>
          s.write('GET /x HTTP/1.1\r\nHost: a\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n'),
        );
        s.setTimeout(3000, () => s.destroy(new Error('no answer')));
        s.on('data', (d) => (ok(d.toString()), s.destroy()));
        s.on('error', fail);
      });
      expect(yanit).toMatch(/^HTTP\/1\.1 200 [\s\S]*sayfa/);
    }
  } finally {
    server.close();
  }
});
