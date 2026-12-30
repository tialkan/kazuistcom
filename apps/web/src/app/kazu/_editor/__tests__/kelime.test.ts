import { describe, expect, it } from 'vitest';
import { getSchema } from '@tiptap/react';
import { Node } from '@tiptap/pm/model';
import { kelimeSayisi } from '../../_bilesen/taslak.ts';
import { eklentiler } from '../eklentiler.ts';
import { kelimeler } from '../icerik.ts';

/** The start screen counts from the stored record, without the editor; the two counts must not differ. */
const p = (...content: object[]) => ({ type: 'paragraph', content });
const t = (text: string, marks?: object[]) => ({ type: 'text', text, ...(marks ? { marks } : {}) });

const belge = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [t('Giriş ve amaç')] },
    p(t('kira'), t('cılar', [{ type: 'bold' }]), t(' bilgi')),
    p(t('bir'), { type: 'hardBreak' }, t('iki')),
    p(t('metin'), { type: 'dipnot', content: [t('dipnot sözleri sayılmaz')] }, t('sonrası')),
    { type: 'paragraph' },
    { type: 'bulletList', content: [{ type: 'listItem', content: [p(t('madde bir'))] }] },
    { type: 'blockquote', content: [p(t('uzun bir alıntı'))] },
    { type: 'codeBlock', content: [t('kod satırı')] },
  ],
};

describe('kelimeSayisi', () => {
  it('counts as the head of the desk does', () => {
    const doc = Node.fromJSON(getSchema(eklentiler(() => '')), belge);
    doc.check();
    expect(kelimeSayisi(belge)).toBe(kelimeler(doc).metin);
    expect(kelimeSayisi(belge)).toBe(15);
  });

  it('is zero for a record without a text', () => {
    expect(kelimeSayisi(undefined)).toBe(0);
    expect(kelimeSayisi({ type: 'doc' })).toBe(0);
  });
});
