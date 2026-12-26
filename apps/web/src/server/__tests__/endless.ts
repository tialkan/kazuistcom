/** A body that never ends unless the reader stops; `sent` counts what was pulled. */
export function endless(headers: Record<string, string> = {}, path = '/') {
  const chunk = new TextEncoder().encode('a'.repeat(16 * 1024));
  const state = { sent: 0, cancelled: false };
  const body = new ReadableStream<Uint8Array>({
    pull(c) {
      state.sent += chunk.length;
      if (state.sent > 64 * 1024 * 1024) c.error(new Error('nobody stopped reading'));
      else c.enqueue(chunk);
    },
    cancel() {
      state.cancelled = true;
    },
  });
  const init: RequestInit & { duplex: 'half' } = { method: 'POST', headers, body, duplex: 'half' };
  return { req: new Request(`http://localhost:3000${path}`, init), state };
}
