import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { logError } from '@kazuist/log';
import { hataKaydiniKur } from '../hata-kaydi.ts';

const asil = { error: console.error, warn: console.warn };
const satirlar: string[] = [];
beforeAll(() => {
  const topla = (...a: unknown[]) => void satirlar.push(a.map(String).join(' '));
  console.error = topla;
  console.warn = topla;
  hataKaydiniKur();
  hataKaydiniKur();
});
beforeEach(() => void (satirlar.length = 0));
afterAll(() => void Object.assign(console, asil));

it('writes the method, the path, a random number and the class of an error in a request, nothing else', async () => {
  const server = createServer((_req, res) => {
    setTimeout(() => {
      console.error(new TypeError('gizli ileti'));
      res.end();
    }, 1);
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  try {
    const { port } = server.address() as AddressInfo;
    const iste = (yol: string) => fetch(`http://127.0.0.1:${port}${yol}`, { headers: { x: 'gizli baslik' } });
    await Promise.all([iste('/kazu/yol?soru=gizli'), iste('/kazu')]);
  } finally {
    server.close();
  }
  const kayit = satirlar.map((s) => JSON.parse(s) as Record<string, string>);
  expect(kayit.map((k) => k.path).sort()).toEqual(['/kazu', '/kazu/yol']);
  for (const k of kayit)
    expect(k).toEqual({
      at: 'next',
      level: 'error',
      method: 'GET',
      path: k.path,
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
      error: 'TypeError',
    });
  expect(kayit[0]?.requestId).not.toBe(kayit[1]?.requestId);
});

it('reduces what is printed outside a request to one line without message, stack or address', () => {
  console.error(new RangeError('gizli'));
  console.error('Failed to handle request for /kazu?gizli=1');
  console.error('x', new TypeError('gizli'), 'gizli');
  console.warn('gizli');
  // Text that only looks like a line of our own.
  console.error('{"at":gizli');
  console.error('{"at":"x"}', 'gizli');
  expect(satirlar.map((s) => JSON.parse(s) as unknown)).toEqual([
    { at: 'next', level: 'error', error: 'RangeError' },
    { at: 'next', level: 'error', error: 'Unknown' },
    { at: 'next', level: 'error', error: 'TypeError' },
    { at: 'next', level: 'warn', error: 'Unknown' },
    { at: 'next', level: 'error', error: 'Unknown' },
    { at: 'next', level: 'error', error: 'Unknown' },
  ]);
});

it('lets a line of the log package through as it is', () => {
  logError('bir-yer', new Error('gizli'), { path: '/x' });
  expect(satirlar).toEqual(['{"at":"bir-yer","level":"error","path":"/x","error":"Error"}']);
});
