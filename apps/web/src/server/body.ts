/**
 * The only place that reads the body of a request: every reader has a limit and counts what arrives.
 * test/istek-siniri.test.ts fails when another file reads a request on its own.
 */

/** Room for every JSON input of the contract; the few larger ones name their own limit. */
export const BODY_MAX_BYTES = 64 * 1024;

/** Answered with 413 by internalError (auth/guard.ts), or by the handler when it has a message of its own. */
export class BodyTooLarge extends Error {
  override name = 'BodyTooLarge';
}

export async function readBytes(req: Request, max = BODY_MAX_BYTES): Promise<Buffer> {
  if (Number(req.headers.get('content-length') ?? '0') > max) throw new BodyTooLarge();
  const reader = req.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(parts);
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new BodyTooLarge();
    }
    parts.push(value);
  }
}

export const readText = async (req: Request, max?: number): Promise<string> =>
  new TextDecoder().decode(await readBytes(req, max));

/** Undefined when the body is not JSON. */
export async function readJson(req: Request, max?: number): Promise<unknown> {
  const text = await readText(req, max);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/** Multipart or URL encoded form; null when the body is neither. */
export async function readForm(req: Request, max?: number): Promise<FormData | null> {
  const bytes = await readBytes(req, max);
  const type = req.headers.get('content-type') ?? '';
  try {
    return await new Response(new Uint8Array(bytes), { headers: { 'content-type': type } }).formData();
  } catch {
    return null;
  }
}

/** The same request with its body already read, for a library that reads it itself. */
export async function withReadBody(req: Request, max?: number): Promise<Request> {
  if (!req.body) return req;
  const bytes = await readBytes(req, max);
  return new Request(req.url, {
    method: req.method,
    headers: req.headers,
    signal: req.signal,
    body: new Uint8Array(bytes),
  });
}
