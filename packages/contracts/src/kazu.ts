import { z } from 'zod';
import { ApiError } from './schemas.ts';

/**
 * Documents of the writing desk (/kazu) kept in the user's account (v1.7, ADR-0042): `taslak` is a draft, `yolculuk`
 * the thesis road map (at most one per user). `version` is an optimistic lock, not a history: every update names the
 * version it was based on, and a stale one is refused with 409 and KazuVersionConflict; nothing is overwritten.
 *
 * The envelope is closed like every other request body. The document body is open on purpose: the server checks its
 * structure and keeps every field it does not know, at every level, so a newer client loses nothing.
 */
export const kazuDocumentKinds = ['taslak', 'yolculuk'] as const;
export const KazuDocumentKind = z.enum(kazuDocumentKinds);
export type KazuDocumentKind = z.infer<typeof KazuDocumentKind>;

/** UTF-8 bytes of JSON.stringify(body); more is 413. */
export const KAZU_BODY_MAX_BYTES = 2 * 1024 * 1024;
/** Drafts per user; one more is 409. The road map is not counted, the database allows one. */
export const KAZU_MAX_DRAFTS = 20;
/** Objects and arrays inside each other. A list level takes four, so this is about fifty nested lists. */
export const KAZU_BODY_MAX_DEPTH = 200;

const nestedAtMost = (value: unknown, levels: number): boolean =>
  typeof value !== 'object' ||
  value === null ||
  (levels > 0 && Object.values(value).every((v) => nestedAtMost(v, levels - 1)));
const notTooDeep = (body: unknown) => nestedAtMost(body, KAZU_BODY_MAX_DEPTH);

/** Body of a draft: the type of work, the ProseMirror document and the state of the Kazu panel. */
export const KazuTaslakBody = z
  .looseObject({
    /** Type of work (makale, tez, seminer, bildiri today); an open string, so a new type is not a breaking change. */
    tur: z.string().min(1).max(40),
    /** ProseMirror document. Block nodes are checked to be nodes; their attributes and content are the editor's. */
    govde: z.looseObject({
      type: z.literal('doc'),
      content: z.array(z.looseObject({ type: z.string().min(1) })).optional(),
    }),
    /** Panel work (claim card, sources, cases, checks). Absent in drafts from before the panel. */
    calisma: z.looseObject({}).optional(),
  })
  .refine(notTooDeep, { message: 'body is nested too deeply' });
export type KazuTaslakBody = z.infer<typeof KazuTaslakBody>;

/** Body of the road map: any JSON object; its fields belong to the client. */
export const KazuYolculukBody = z
  .looseObject({})
  .refine(notTooDeep, { message: 'body is nested too deeply' });
export type KazuYolculukBody = z.infer<typeof KazuYolculukBody>;

/** May be empty: a draft starts without a title. Kept as sent, not trimmed. */
const title = z.string().max(200);
const taslak = { kind: z.literal('taslak'), title, body: KazuTaslakBody };
const yolculuk = { kind: z.literal('yolculuk'), title, body: KazuYolculukBody };
const version = z.number().int().min(1).max(2_147_483_647);

/** POST /v1/kazu-documents */
export const KazuDocumentCreateInput = z.discriminatedUnion('kind', [
  z.strictObject(taslak),
  z.strictObject(yolculuk),
]);
export type KazuDocumentCreateInput = z.infer<typeof KazuDocumentCreateInput>;

/** PUT /v1/kazu-documents/{id}: replaces title and body. `kind` must be the kind of the stored document. */
export const KazuDocumentUpdateInput = z.discriminatedUnion('kind', [
  z.strictObject({ baseVersion: version, ...taslak }),
  z.strictObject({ baseVersion: version, ...yolculuk }),
]);
export type KazuDocumentUpdateInput = z.infer<typeof KazuDocumentUpdateInput>;

const meta = {
  id: z.uuid(),
  title: z.string(),
  version: z.number().int().min(1),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
};
/** A document without its body: list items and the answer of create and update. */
export const KazuDocumentMeta = z.object({ ...meta, kind: KazuDocumentKind });
export type KazuDocumentMeta = z.infer<typeof KazuDocumentMeta>;

/** GET /v1/kazu-documents/{id} */
export const KazuDocument = z.discriminatedUnion('kind', [
  z.object({ ...meta, kind: taslak.kind, body: KazuTaslakBody }),
  z.object({ ...meta, kind: yolculuk.kind, body: KazuYolculukBody }),
]);
export type KazuDocument = z.infer<typeof KazuDocument>;

/** 409 of PUT: the common error fields and the version the server holds now. */
export const KazuVersionConflict = z.strictObject({
  ...ApiError.shape,
  code: z.literal('conflict'),
  currentVersion: z.number().int().min(1),
});
export type KazuVersionConflict = z.infer<typeof KazuVersionConflict>;
