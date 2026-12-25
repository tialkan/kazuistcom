import { getSchema } from '@tiptap/react';
import { describe, expect, it } from 'vitest';
import { eklentiler } from '../../_editor/eklentiler.ts';
import { dipnotsuz, kelimeler, taninmayanIcerik } from '../../_editor/icerik.ts';
import { kimliklendir } from '../../_editor/kimlik.ts';
import { bolumler, bolumMetni, type PmDugum } from '../analiz.ts';

/** A draft as the editor before paragraph ids saved it. */
const eski: PmDugum = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Giriş' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Aynı satır.' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Aynı satır.' }] },
    { type: 'paragraph' },
  ],
};
const kimlikler = (d: PmDugum): unknown[] => [
  ...(d.attrs?.id ? [d.attrs.id] : []),
  ...(d.content ?? []).flatMap(kimlikler),
];

describe('kimliklendir', () => {
  it('gives every block its own id, the same on every device', () => {
    const bir = kimliklendir(eski);
    const ids = kimlikler(bir);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
    expect(kimliklendir(structuredClone(eski))).toEqual(bir);
    expect(kimliklendir(bir)).toEqual(bir);
    // the draft keeps its level and text; the editor accepts the result
    expect(bir.content?.[0]?.attrs?.level).toBe(2);
    getSchema(eklentiler()).nodeFromJSON(bir).check();
    expect(eski.content?.[1]?.attrs).toBeUndefined();
  });

  it('keeps ids that exist and replaces a repeated one', () => {
    const p = { type: 'paragraph', attrs: { id: 'x' } };
    const ids = kimlikler(kimliklendir({ type: 'doc', content: [p, p] }));
    expect(ids[0]).toBe('x');
    expect(ids[1]).not.toBe('x');
  });
});

const dipnotlu: PmDugum = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Giriş' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Denetim sınırlıdır.' },
        { type: 'dipnot', content: [{ type: 'text', text: 'Yargıtay, kaynak aranacak' }] },
        { type: 'text', text: ' Devamı gelir.' },
      ],
    },
  ],
};

describe('footnotes and the Kazu panel', () => {
  it('counts the running text and the footnotes apart', () => {
    const doc = getSchema(eklentiler()).nodeFromJSON(dipnotlu);
    expect(kelimeler(doc)).toEqual({ metin: 5, dipnot: 3 });
  });

  // analiz.ts joins inline nodes without a space, so it must get the text without footnotes.
  it('gives the panel the running text only', () => {
    expect(bolumMetni(dipnotlu, 0)).toContain('sınırlıdır.Yargıtay');
    const temiz = dipnotsuz(dipnotlu);
    expect(bolumMetni(temiz, 0)).toBe('Denetim sınırlıdır. Devamı gelir.');
    expect(bolumler(temiz)[0]).toMatchObject({ kelime: 4, not: 0 });
  });
});

describe('taninmayanIcerik', () => {
  it('opens what the editor can hold', () => {
    expect(taninmayanIcerik(eski)).toEqual([]);
    expect(taninmayanIcerik(dipnotlu)).toEqual([]);
  });
  it('names what it cannot, so the editor is never built over it', () => {
    expect(
      taninmayanIcerik({
        type: 'doc',
        content: [
          { type: 'table' },
          { type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'highlight' }] }] },
        ] as PmDugum[],
      }),
    ).toEqual(['table', 'highlight']);
    expect(taninmayanIcerik({ type: 'doc', content: [{ type: 'listItem' }] })).toEqual(['yapi']);
  });
});
