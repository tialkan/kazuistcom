import { subscribe, unsubscribe } from 'node:diagnostics_channel';
import { Server } from 'node:http';
import type { Socket } from 'node:net';

/**
 * Nothing here speaks WebSocket. Next.js takes every `Upgrade` request for one of a custom server and leaves its connection
 * open without an answer or a time limit; with this, Node.js treats it as the plain request it also is, so it is routed,
 * gated and closed like any other. Development needs upgrades for hot reload and never calls this.
 */
export function yukseltmeyiKapat(): void {
  // Next.js does not hand out its server; the first connection does.
  const kur = (olay: unknown) => {
    const { server } = (olay as { socket: Socket & { server?: unknown } }).socket;
    if (!(server instanceof Server)) return;
    (server as Server & { shouldUpgradeCallback: () => boolean }).shouldUpgradeCallback = () => false;
    unsubscribe('net.server.socket', kur);
  };
  subscribe('net.server.socket', kur);
}
