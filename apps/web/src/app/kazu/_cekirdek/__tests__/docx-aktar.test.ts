import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { dosyaAdi, taslakDocx, type PmDugum } from '../docx-aktar.ts';

const govde: PmDugum = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Giriş' }] },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'İşveren ' },
        { type: 'text', text: 'denetimi', marks: [{ type: 'bold' }] },
        { type: 'text', text: ' sınırlıdır.', marks: [{ type: 'italic' }] },
      ],
    },
    {
      type: 'orderedList',
      content: [
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bir' }] }] },
      ],
    },
    { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Alıntı' }] }] },
    { type: 'paragraph' },
  ],
};

describe('taslakDocx', () => {
  it('writes the title, headings, marks, lists, quotes and page numbers', async () => {
    const zip = unzipSync(await taslakDocx(govde, 'Çalışma başlığı'));
    const xml = strFromU8(zip['word/document.xml'] ?? new Uint8Array());
    expect(xml).toContain('Çalışma başlığı');
    expect(xml).toContain('w:val="Bolum1"');
    expect(xml).toContain('Giriş');
    expect(xml).toMatch(/<w:b\/>[\s\S]*?denetimi/);
    expect(xml).toMatch(/<w:i\/>[\s\S]*?sınırlıdır/);
    expect(xml).toContain('<w:numPr>');
    expect(xml).not.toContain('<w:b w:val="false"/>');
    expect(xml).toContain('w:val="Alinti"');
    const footer = Object.keys(zip).find((k) => k.startsWith('word/footer'));
    expect(strFromU8(zip[footer ?? ''] ?? new Uint8Array())).toContain('PAGE');
    expect(strFromU8(zip['docProps/core.xml'] ?? new Uint8Array())).toContain('Çalışma başlığı');
  });

  it('works without a title', async () => {
    const xml = strFromU8(
      unzipSync(await taslakDocx({ type: 'doc' }, ''))['word/document.xml'] ?? new Uint8Array(),
    );
    expect(xml).not.toContain('w:val="Baslik"');
  });
});

describe('taslakDocx keeps everything the editor can hold', () => {
  const t = (text: string, ...marks: string[]): PmDugum => ({
    type: 'text',
    text,
    ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}),
  });
  const p = (text: string): PmDugum => ({ type: 'paragraph', content: [t(text)] });
  const li = (...content: PmDugum[]): PmDugum => ({ type: 'listItem', content });
  const xmlOf = async (...content: PmDugum[]) => {
    const zip = unzipSync(await taslakDocx({ type: 'doc', content }, ''));
    return {
      belge: strFromU8(zip['word/document.xml'] ?? new Uint8Array()),
      numara: strFromU8(zip['word/numbering.xml'] ?? new Uint8Array()),
    };
  };
  const paragraflar = (xml: string) => xml.match(/<w:p>[\s\S]*?<\/w:p>/g) ?? [];
  const numId = (xml: string) => /<w:numId w:val="(\d+)"\/>/.exec(xml)?.[1];

  it('writes code blocks line by line', async () => {
    const { belge } = await xmlOf({ type: 'codeBlock', content: [t('ilk satır\nikinci satır')] });
    expect(belge).toMatch(/ilk satır[\s\S]*<w:br\/>[\s\S]*ikinci satır/);
  });

  it('writes lists and quotes inside a quote', async () => {
    const { belge } = await xmlOf({
      type: 'blockquote',
      content: [
        p('dış'),
        { type: 'bulletList', content: [li(p('madde'))] },
        { type: 'blockquote', content: [p('iç')] },
      ],
    });
    for (const s of ['dış', 'madde', 'iç']) expect(belge).toContain(s);
    expect(belge.match(/w:val="Alinti"/g)).toHaveLength(2);
  });

  it('starts every numbered list on its own number', async () => {
    const { belge, numara } = await xmlOf(
      { type: 'orderedList', attrs: { start: 1 }, content: [li(p('a')), li(p('b'))] },
      p('ara'),
      { type: 'orderedList', attrs: { start: 4 }, content: [li(p('c'))] },
    );
    const [a, b, , c] = paragraflar(belge).map(numId);
    expect(a).toBeDefined();
    expect(b).toBe(a);
    expect(c).not.toBe(a);
    const soyut = new RegExp(`<w:num w:numId="${c}"[^>]*><w:abstractNumId w:val="(\\d+)"`).exec(numara)?.[1];
    expect(numara).toMatch(
      new RegExp(`<w:abstractNum w:abstractNumId="${soyut}"[^>]*>[\\s\\S]*?<w:start w:val="4"/>`),
    );
  });

  it('numbers only the first paragraph of a list item', async () => {
    const { belge } = await xmlOf({ type: 'bulletList', content: [li(p('ilk'), p('devam'))] });
    const [ilk, devam] = paragraflar(belge);
    expect(ilk).toContain('<w:numPr>');
    expect(devam).toContain('devam');
    expect(devam).not.toContain('<w:numPr>');
  });

  it('keeps underline and strike', async () => {
    const { belge } = await xmlOf({
      type: 'paragraph',
      content: [t('alt', 'underline'), t('üst', 'strike')],
    });
    expect(belge).toMatch(/<w:u [^>]*\/>[\s\S]*alt/);
    expect(belge).toMatch(/<w:strike\/>[\s\S]*üst/);
  });
});

describe('dosyaAdi', () => {
  it('does not cut a character in half at the length limit', () => {
    const harf = String.fromCodePoint(0x1d49c);
    expect(dosyaAdi('a'.repeat(79) + harf + 'b')).toBe(`${'a'.repeat(79)}${harf}.docx`);
  });

  it('keeps Turkish letters and drops unsafe characters', () => {
    expect(dosyaAdi('İşveren: denetim / sınır?')).toBe('İşveren denetim  sınır.docx');
    expect(dosyaAdi('  ')).toBe('kazuist-taslak.docx');
  });
});
