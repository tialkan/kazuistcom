import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { z } from 'zod';
import { describe, expect, it } from 'vitest';
import {
  ApiError,
  KAZU_BODY_MAX_BYTES,
  KAZU_BODY_MAX_DEPTH,
  KAZU_MAX_DRAFTS,
  KazuDocument,
  KazuDocumentCreateInput,
  KazuDocumentMeta,
  KazuDocumentUpdateInput,
  KazuVersionConflict,
} from '../src/index.ts';

type Json = { [key: string]: unknown };
const yaml = readFileSync(fileURLToPath(new URL('../openapi.yaml', import.meta.url)), 'utf8');
const spec = parse(yaml) as {
  paths: Record<string, Record<string, { description?: string; responses: Record<string, unknown> }>>;
  components: { schemas: Record<string, Json>; responses: Record<string, { description: string }> };
};

/** A draft as a newer client may send it: fields this version does not know, at every level. */
const body = {
  tur: 'tez',
  iddia: { sorun: 'eski taslak alanı' },
  govde: {
    type: 'doc',
    attrs: { sablon: 'yeni' },
    content: [
      { type: 'heading', attrs: { level: 2, id: 'b1' }, content: [{ type: 'text', text: 'Giriş' }] },
      {
        type: 'dipnotluParagraf',
        veri: [1, null, true],
        content: [{ type: 'text', text: 'a', marks: [{}] }],
      },
    ],
  },
  calisma: { iddia: { sorun: '' }, yeniAlan: { ic: [{ x: 1 }] } },
};
const taslak = { kind: 'taslak', title: '', body };
const yolculuk = {
  kind: 'yolculuk',
  title: 'Tezim',
  body: { adim: 3, adimlar: [{ ad: 'Konu', bitti: true }] },
};
const nested = (levels: number): unknown => (levels === 0 ? 'x' : [nested(levels - 1)]);

describe('contract v1.7 (ADR-0042): Kazu documents', () => {
  it('keeps every unknown field of a body', () => {
    for (const d of [taslak, yolculuk]) {
      expect(KazuDocumentCreateInput.parse(d)).toEqual(d);
      expect(KazuDocumentUpdateInput.parse({ ...d, baseVersion: 1 })).toEqual({ ...d, baseVersion: 1 });
    }
  });

  it('checks the structure of a draft', () => {
    const { tur, govde } = body;
    expect(KazuDocumentCreateInput.safeParse({ ...taslak, body: { tur, govde } }).success).toBe(true);
    for (const bad of [
      null,
      [],
      'metin',
      {},
      { ...body, tur: '' },
      { ...body, govde: undefined },
      { ...body, govde: { type: 'paragraph' } },
      { ...body, govde: { type: 'doc', content: ['metin'] } },
      { ...body, govde: { type: 'doc', content: [{ text: 'türsüz' }] } },
      { ...body, calisma: [] },
    ])
      expect(KazuDocumentCreateInput.safeParse({ ...taslak, body: bad }).success, JSON.stringify(bad)).toBe(
        false,
      );
    for (const bad of [null, [], 'metin'])
      expect(KazuDocumentCreateInput.safeParse({ ...yolculuk, body: bad }).success).toBe(false);
  });

  it('closes the envelope and limits title, version and depth', () => {
    for (const bad of [
      { ...taslak, ekstra: 1 },
      { ...taslak, userId: 'x' },
      { ...taslak, kind: 'roman' },
      { ...taslak, title: undefined },
      { ...taslak, title: 'x'.repeat(201) },
      // A create has no version to compare with, so it is refused instead of ignored.
      { ...taslak, baseVersion: 1 },
    ])
      expect(KazuDocumentCreateInput.safeParse(bad).success).toBe(false);
    expect(KazuDocumentCreateInput.safeParse({ ...taslak, title: 'x'.repeat(200) }).success).toBe(true);
    for (const baseVersion of [undefined, 0, 1.5, '1', 2 ** 31])
      expect(KazuDocumentUpdateInput.safeParse({ ...taslak, baseVersion }).success).toBe(false);
    // The body itself is one level.
    const deep = (n: number) =>
      KazuDocumentCreateInput.safeParse({ ...yolculuk, body: { x: nested(n) } }).success;
    expect(deep(KAZU_BODY_MAX_DEPTH - 1)).toBe(true);
    expect(deep(KAZU_BODY_MAX_DEPTH)).toBe(false);
  });

  it('the 409 of an update is the error body plus currentVersion; Error itself stays closed', () => {
    const c = { code: 'conflict', message: 'm', requestId: 'r', currentVersion: 4 };
    expect(KazuVersionConflict.parse(c)).toEqual(c);
    expect(KazuVersionConflict.safeParse({ ...c, currentVersion: undefined }).success).toBe(false);
    expect(ApiError.safeParse(c).success).toBe(false);
    expect(spec.paths['/v1/kazu-documents/{id}']?.put?.responses['409']).toMatchObject({
      content: { 'application/json': { schema: { $ref: '#/components/schemas/KazuVersionConflict' } } },
    });
  });

  it('OpenAPI states the same rules and numbers as zod', () => {
    const drop = new Set(['$schema', 'description', 'examples', 'discriminator', 'pattern']);
    /** Refs followed, prose removed, an open object written in one way. */
    const plain = (x: unknown): unknown => {
      if (Array.isArray(x)) return x.map(plain);
      if (!x || typeof x !== 'object') return x;
      const s = x as Json;
      if (typeof s.$ref === 'string')
        return plain(spec.components.schemas[s.$ref.split('/').pop() as string]);
      const out: Json = {};
      for (const [k, v] of Object.entries(s)) {
        if (k === 'additionalProperties') {
          if (v === false) out[k] = false;
        } else if (k === 'properties') {
          const props = Object.entries(v as Json).map(([n, p]) => [n, plain(p)]);
          if (props.length) out[k] = Object.fromEntries(props);
        } else if (k === 'required') out[k] = [...(v as string[])].sort();
        else if (!drop.has(k)) out[k] = plain(v);
      }
      return out;
    };
    const zod = (s: z.ZodType) => plain(z.toJSONSchema(s, { io: 'input' }));
    const openapi = (name: string) => plain(spec.components.schemas[name]);
    expect(openapi('KazuDocumentCreateInput')).toEqual(zod(KazuDocumentCreateInput));
    expect(openapi('KazuDocumentUpdateInput')).toEqual(zod(KazuDocumentUpdateInput));
    expect(openapi('KazuDocumentMeta')).toMatchObject({
      required: (zod(KazuDocumentMeta) as { required: string[] }).required,
    });
    expect((openapi('KazuDocument') as { oneOf: Json[] }).oneOf.map((d) => d.required)).toEqual(
      (zod(KazuDocument) as { oneOf: Json[] }).oneOf.map((d) => d.required),
    );
    expect(spec.components.responses.KazuBodyTooLarge?.description).toContain(`${KAZU_BODY_MAX_BYTES} bytes`);
    expect(spec.components.schemas.KazuTaslakBody?.description).toContain(`${KAZU_BODY_MAX_DEPTH} levels`);
    expect(spec.paths['/v1/kazu-documents']?.get?.description).toContain(`${KAZU_MAX_DRAFTS} drafts`);
  });
});
