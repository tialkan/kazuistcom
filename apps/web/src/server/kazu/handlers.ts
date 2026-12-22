import { randomUUID } from 'node:crypto';
import {
  KAZU_BODY_MAX_BYTES,
  KAZU_MAX_DRAFTS,
  KazuDocumentCreateInput,
  KazuDocumentUpdateInput,
  type KazuVersionConflict,
} from '@kazuist/contracts';
import tr from '@kazuist/i18n/tr/kazu-belgeler.json' with { type: 'json' };
import { z } from 'zod';
import { withAuth } from '@/server/auth/guard.ts';
import { apiError, json, noStore } from '@/server/auth/http.ts';
import type { RateRule } from '@/server/auth/rate-limit.ts';
import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  storableJson,
  updateDocument,
  type StoredBody,
} from './documents.ts';

/**
 * /api/v1/kazu-documents (contract v1.7, ADR-0042). Validation answers are the plain error codes: no zod issue, title
 * or body goes into a message or a log.
 */

/** Per user. Writes leave room for two tabs that autosave every 800 ms, the pace of the local draft. */
export const kazuRates = {
  read: { name: 'kazu-read', limit: 120, windowSec: 60 },
  write: { name: 'kazu-write', limit: 180, windowSec: 60 },
} satisfies Record<string, RateRule>;

/** Room for kind, title and baseVersion around a body of the largest size. */
const REQUEST_MAX_BYTES = KAZU_BODY_MAX_BYTES + 8 * 1024;

const tooLarge = () => apiError('payload_too_large', tr.hata.cokBuyuk);

/** JSON of the request, read no further than the limit whatever Content-Length says; undefined when not JSON. */
async function readLimited(req: Request): Promise<{ value: unknown } | 'too_large'> {
  if (Number(req.headers.get('content-length') ?? '0') > REQUEST_MAX_BYTES) return 'too_large';
  const reader = req.body?.getReader();
  if (!reader) return { value: undefined };
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > REQUEST_MAX_BYTES) {
      await reader.cancel();
      return 'too_large';
    }
    parts.push(value);
  }
  try {
    return { value: JSON.parse(Buffer.concat(parts).toString('utf8')) };
  } catch {
    return { value: undefined };
  }
}

/** The validated input with its body only as the text to store, so the parsed one is free, or the error response. */
async function readInput<T extends { title: string; body: unknown }>(
  req: Request,
  input: z.ZodType<T>,
): Promise<{ data: Omit<T, 'body'>; stored: StoredBody } | Response> {
  const raw = await readLimited(req);
  if (raw === 'too_large') return tooLarge();
  const parsed = input.safeParse(raw.value);
  if (!parsed.success) return apiError('bad_request');
  const { body, ...data } = parsed.data;
  const text = storableJson(body);
  if (Buffer.byteLength(text) > KAZU_BODY_MAX_BYTES) return tooLarge();
  return { data, stored: { title: parsed.data.title, json: text } };
}

const documentId = (params: Record<string, string>) => z.uuid().safeParse(params.id).data;

export const kazuDocumentsGet = withAuth({ rate: kazuRates.read }, async (_req, p, ctx) =>
  json(await listDocuments(ctx.db, p.userId)),
);

export const kazuDocumentsPost = withAuth({ rate: kazuRates.write }, async (req, p, ctx) => {
  const input = await readInput(req, KazuDocumentCreateInput);
  if (input instanceof Response) return input;
  const { kind } = input.data;
  const meta = await createDocument(ctx.db, p.userId, kind, input.stored, ctx.now());
  if (meta) return json(meta, 201);
  return apiError(
    'conflict',
    kind === 'yolculuk'
      ? tr.hata.yolculukVar
      : tr.hata.taslakSiniri.replace('{sayi}', String(KAZU_MAX_DRAFTS)),
  );
});

export const kazuDocumentGet = withAuth({ rate: kazuRates.read }, async (_req, p, ctx, params) => {
  const id = documentId(params);
  const doc = id ? await getDocument(ctx.db, p.userId, id) : null;
  return doc ? json(doc) : apiError('not_found');
});

export const kazuDocumentPut = withAuth({ rate: kazuRates.write }, async (req, p, ctx, params) => {
  const id = documentId(params);
  if (!id) return apiError('not_found');
  const input = await readInput(req, KazuDocumentUpdateInput);
  if (input instanceof Response) return input;
  const r = await updateDocument(ctx.db, p.userId, id, input.data, input.stored, ctx.now());
  if (!r) return apiError('not_found');
  if (r === 'wrong_kind') return apiError('bad_request');
  if (!('currentVersion' in r)) return json(r);
  const conflict: KazuVersionConflict = {
    code: 'conflict',
    message: tr.hata.surumDegisti,
    requestId: randomUUID(),
    currentVersion: r.currentVersion,
  };
  return json(conflict, 409);
});

export const kazuDocumentDelete = withAuth({ rate: kazuRates.write }, async (_req, p, ctx, params) => {
  const id = documentId(params);
  if (!id || !(await deleteDocument(ctx.db, p.userId, id))) return apiError('not_found');
  return new Response(null, { status: 204, headers: noStore });
});
