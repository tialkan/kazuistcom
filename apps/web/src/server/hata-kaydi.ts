import { AsyncLocalStorage } from 'node:async_hooks';
import { subscribe } from 'node:diagnostics_channel';
import type { IncomingMessage } from 'node:http';
import { logError, logEvent, logWarn } from '@kazuist/log';
import { hamYol } from './hesap-kapisi.ts';

/** A line of @kazuist/log, which is already clean. */
function kendiSatirimiz(args: readonly unknown[]): boolean {
  const [satir] = args;
  if (args.length !== 1 || typeof satir !== 'string' || !satir.startsWith('{"at":')) return false;
  try {
    JSON.parse(satir);
    return true;
  } catch {
    return false;
  }
}

const KURULU = Symbol.for('kazuist.server.hataKaydi');

/**
 * What production writes down about an error no handler caught (gizlilik.md section 2, docs/kvkk/envanter.md A1;
 * ADR-0039): the method, the path without its query, a random number and the class of the error.
 *
 * Next.js has no setting for its error lines, which carry the message, the stack and at times raw parts of the request, and
 * `onRequestError` only adds to them. So everything that reaches console.error or console.warn is reduced to that one line.
 * The request is remembered as it arrives, as in hesap-kapisi.ts; an error outside a request has no path. console.log is
 * left alone: Next.js uses it for the start-up lines.
 */
export function hataKaydiniKur(): void {
  const g = globalThis as typeof globalThis & { [KURULU]?: true };
  if (g[KURULU]) return;
  g[KURULU] = true;

  const istek = new AsyncLocalStorage<{ method: string; path: string; requestId: string }>();
  subscribe('http.server.request.start', (olay) => {
    const { request } = olay as { request: IncomingMessage };
    istek.enterWith({
      method: request.method ?? '',
      path: hamYol(request.url ?? ''),
      requestId: crypto.randomUUID(),
    });
  });

  /* eslint-disable no-console -- the one place that stands between Next.js and the console */
  for (const duzey of ['error', 'warn'] as const) {
    const yaz = console[duzey].bind(console);
    console[duzey] = (...args: unknown[]) => {
      if (kendiSatirimiz(args)) return yaz(args[0]);
      const hata = args.find((a) => a instanceof Error);
      // These come back here as a line of our own.
      if (hata === undefined) logEvent(duzey, 'next', { ...istek.getStore(), error: 'Unknown' });
      else (duzey === 'error' ? logError : logWarn)('next', hata, istek.getStore());
    };
  }
  /* eslint-enable no-console */
}
