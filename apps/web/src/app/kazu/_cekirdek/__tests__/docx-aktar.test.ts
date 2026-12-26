import { getSchema } from '@tiptap/react';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { eklentiler } from '../../_editor/eklentiler.ts';
import { duzeltmeDocx } from '../duzeltme-docx.ts';
import { bosSatir } from '../duzeltme.ts';
import {
  AKTARILAN,
  AktarilamayanIcerik,
  dosyaAdi,
  taslakAktar,
  taslakDocx,
  type PmDugum,
} from '../docx-aktar.ts';

const t = (text: string, ...marks: string[]): PmDugum => ({
  type: 'text',
  text,
  ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}),
});
const p = (...content: (string | PmDugum)[]): PmDugum => ({
  type: 'paragraph',
  content: content.map((c) => (typeof c === 'string' ? t(c) : c)),
});
const h = (level: number, ...content: (string | PmDugum)[]): PmDugum => ({
  ...p(...content),
  type: 'heading',
  attrs: { level },
});
const fn = (...content: (string | PmDugum)[]): PmDugum => ({ ...p(...content), type: 'dipnot' });
const li = (...content: PmDugum[]): PmDugum => ({ type: 'listItem', content });
const doc = (...content: PmDugum[]): PmDugum => ({ type: 'doc', content });

async function parcalar(govde: PmDugum, baslik = '', tur = 'makale') {
  const { bayt, uyari } = await taslakAktar(govde, baslik, tur);
  const zip = unzipSync(bayt);
  const oku = (ad: string) => strFromU8(zip[ad] ?? new Uint8Array());
  return {
    belge: oku('word/document.xml'),
    dipnot: oku('word/footnotes.xml'),
    stil: oku('word/styles.xml'),
    numara: oku('word/numbering.xml'),
    ayar: oku('word/settings.xml'),
    bag: oku('word/_rels/document.xml.rels') + oku('word/_rels/footnotes.xml.rels'),
    cekirdek: oku('docProps/core.xml'),
    altbilgiler: Object.keys(zip)
      .filter((k) => /^word\/footer\d+\.xml$/.test(k))
      .map(oku),
    uyari,
  };
}
const xml = async (...content: PmDugum[]) => (await parcalar(doc(...content))).belge;
const paragraflar = (x: string) => x.match(/<w:p>[\s\S]*?<\/w:p>/g) ?? [];
const yazisi = (x: string) => (x.match(/<w:t(?: [^>]*)?>[^<]*/g) ?? []).map((s) => s.replace(/^.*>/, ''));

/** One sample for every node and mark of the editor, with what it must leave in the file. */
const ORNEKLER: Record<string, { govde: PmDugum; bekle: (x: Awaited<ReturnType<typeof parcalar>>) => void }> =
  {
    doc: { govde: doc(p('a')), bekle: (x) => expect(x.belge).toContain('<w:body>') },
    paragraph: { govde: doc(p('a')), bekle: (x) => expect(x.belge).toContain('<w:pStyle w:val="Govde"/>') },
    heading: {
      govde: doc(h(2, 'Bir'), h(3, 'İki')),
      bekle: (x) => {
        expect(x.belge).toContain('<w:pStyle w:val="Heading1"/>');
        expect(x.belge).toContain('<w:pStyle w:val="Heading2"/>');
      },
    },
    codeBlock: {
      govde: doc({ type: 'codeBlock', content: [t('ilk satır\nikinci satır')] }),
      bekle: (x) => expect(x.belge).toMatch(/ilk satır[\s\S]*<w:br\/>[\s\S]*ikinci satır/),
    },
    blockquote: {
      govde: doc({ type: 'blockquote', content: [p('alıntı')] }),
      bekle: (x) => expect(x.belge).toContain('w:val="Alinti"'),
    },
    bulletList: {
      govde: doc({ type: 'bulletList', content: [li(p('madde'))] }),
      bekle: (x) => expect(x.belge).toMatch(/<w:numPr>[\s\S]*madde/),
    },
    orderedList: {
      govde: doc({ type: 'orderedList', attrs: { start: 4, type: 'a' }, content: [li(p('dördüncü'))] }),
      bekle: (x) => {
        expect(x.numara).toContain('<w:start w:val="4"/>');
        expect(x.numara).toContain('<w:numFmt w:val="lowerLetter"/>');
      },
    },
    listItem: {
      govde: doc({ type: 'bulletList', content: [li(p('ilk'), p('devam'))] }),
      bekle: (x) => {
        const [ilk, devam] = paragraflar(x.belge);
        expect(ilk).toContain('<w:numPr>');
        expect(devam).toContain('devam');
        expect(devam).not.toContain('<w:numPr>');
      },
    },
    horizontalRule: {
      govde: doc(p('üst'), { type: 'horizontalRule' }, p('alt')),
      bekle: (x) => expect(x.belge).toMatch(/<w:pBdr><w:bottom /),
    },
    text: { govde: doc(p('düz yazı')), bekle: (x) => expect(yazisi(x.belge)).toContain('düz yazı') },
    hardBreak: {
      govde: doc(p('bir', { type: 'hardBreak' }, 'iki')),
      bekle: (x) => expect(x.belge).toMatch(/bir[\s\S]*<w:br\/>[\s\S]*iki/),
    },
    dipnot: {
      govde: doc(p('metin', fn('Yargıtay kararı, ', t('Eser Adı', 'italic')))),
      bekle: (x) => {
        expect(x.belge).toMatch(/<w:footnoteReference w:id="\d+"\/>/);
        expect(x.dipnot).toContain('<w:footnoteRef/>');
        expect(x.dipnot).toContain('<w:pStyle w:val="FootnoteText"/>');
        expect(x.dipnot).toMatch(/Yargıtay kararı[\s\S]*<w:i\/>[\s\S]*Eser Adı/);
        // the note's text is in the footnote, not in the running text
        expect(x.belge).not.toContain('Yargıtay kararı');
      },
    },
    bold: {
      govde: doc(p(t('kalın', 'bold'))),
      bekle: (x) => expect(x.belge).toMatch(/<w:b\/>[\s\S]*kalın/),
    },
    italic: {
      govde: doc(p(t('eğik', 'italic'))),
      bekle: (x) => expect(x.belge).toMatch(/<w:i\/>[\s\S]*eğik/),
    },
    underline: {
      govde: doc(p(t('alt', 'underline'))),
      bekle: (x) => expect(x.belge).toMatch(/<w:u [^>]*\/>[\s\S]*alt/),
    },
    strike: {
      govde: doc(p(t('üstü', 'strike'))),
      bekle: (x) => expect(x.belge).toMatch(/<w:strike\/>[\s\S]*üstü/),
    },
    superscript: {
      govde: doc(p('10', t('6', 'superscript'), ' çevrim')),
      bekle: (x) => expect(x.belge).toMatch(/<w:vertAlign w:val="superscript"\/><\/w:rPr><w:t[^>]*>6</),
    },
    subscript: {
      govde: doc(p('H', t('2', 'subscript'), 'O')),
      bekle: (x) => expect(x.belge).toMatch(/<w:vertAlign w:val="subscript"\/><\/w:rPr><w:t[^>]*>2</),
    },
    code: {
      govde: doc(p(t('kod', 'code'))),
      bekle: (x) => expect(x.belge).toMatch(/Courier New[\s\S]*kod/),
    },
    link: {
      govde: doc(
        p({
          type: 'text',
          text: 'kaynak',
          marks: [{ type: 'link', attrs: { href: 'https://example.org/a' } }],
        }),
      ),
      bekle: (x) => {
        expect(x.belge).toMatch(/<w:hyperlink [^>]*r:id=[\s\S]*kaynak/);
        expect(x.bag).toContain('https://example.org/a');
      },
    },
  };

describe('taslakDocx writes everything the editor can hold', () => {
  const sema = getSchema(eklentiler());
  const adlar = [...Object.keys(sema.nodes), ...Object.keys(sema.marks)];

  it('knows every node and mark of the editor schema', () => {
    expect(Object.keys(sema.nodes).filter((n) => !AKTARILAN.dugumler.includes(n))).toEqual([]);
    expect(Object.keys(sema.marks).filter((m) => !AKTARILAN.isaretler.includes(m))).toEqual([]);
    expect(adlar.filter((a) => !(a in ORNEKLER))).toEqual([]);
  });

  it.each(adlar)('%s', async (ad) => {
    const ornek = ORNEKLER[ad];
    if (!ornek) throw new Error(`no sample for ${ad}`);
    const { govde, bekle } = ornek;
    // the sample is a document the editor really accepts
    sema.nodeFromJSON(govde).check();
    bekle(await parcalar(govde));
  });

  it('stops on unknown content and names it, instead of dropping it', async () => {
    const govde = doc(
      p('a'),
      { type: 'table', content: [p('hücre')] },
      p({ type: 'atif', attrs: { id: 'x' } }),
      p({ type: 'text', text: 'renk', marks: [{ type: 'highlight' }] }),
    );
    const hata = await taslakDocx(govde, '').catch((e: unknown) => e);
    expect(hata).toBeInstanceOf(AktarilamayanIcerik);
    expect((hata as AktarilamayanIcerik).turler.sort()).toEqual(['atif', 'highlight', 'table']);
  });

  it('stops on unknown content inside a footnote and on a known node in the wrong place', async () => {
    for (const govde of [doc(p(fn({ type: 'image' }))), doc(t('serbest')), doc(p(li(p('x'))))])
      await expect(taslakDocx(govde, '')).rejects.toBeInstanceOf(AktarilamayanIcerik);
  });

  it('writes footnotes in headings, lists, quotes and after marked text', async () => {
    const x = await parcalar(
      doc(
        h(2, 'Başlık', fn('bir')),
        { type: 'bulletList', content: [li(p('madde', fn('iki')))] },
        { type: 'blockquote', content: [p('alıntı', fn('üç'))] },
        p(t('kalın', 'bold'), fn('dört', { type: 'hardBreak' }, 'beş'), ' sonra'),
      ),
    );
    expect(x.belge.match(/<w:footnoteReference /g)).toHaveLength(4);
    for (const s of ['bir', 'iki', 'üç', 'dört', 'beş']) expect(yazisi(x.dipnot)).toContain(s);
    expect(yazisi(x.belge)).toContain(' sonra');
    expect(x.uyari.bosDipnot).toBe(0);
  });

  it('keeps an empty footnote and says how many there are', async () => {
    const x = await parcalar(doc(p('a', { type: 'dipnot' })));
    expect(x.belge).toMatch(/<w:footnoteReference /);
    expect(x.uyari.bosDipnot).toBe(1);
  });

  it('writes an address that is not safe to open as text, not as a link', async () => {
    const href = 'ftp://example.org/x';
    const x = await parcalar(
      doc(p({ type: 'text', text: 'arşiv', marks: [{ type: 'link', attrs: { href } }] })),
    );
    expect(x.belge).not.toContain('<w:hyperlink');
    expect(x.belge).toContain(`arşiv (${href})`);
  });

  it('writes lists and quotes inside a quote', async () => {
    const belge = await xml({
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
    const x = await parcalar(
      doc({ type: 'orderedList', attrs: { start: 1 }, content: [li(p('a')), li(p('b'))] }, p('ara'), {
        type: 'orderedList',
        attrs: { start: 4 },
        content: [li(p('c'))],
      }),
    );
    const numId = (s: string) => /<w:numId w:val="(\d+)"\/>/.exec(s)?.[1];
    const [a, b, , c] = paragraflar(x.belge).map(numId);
    expect(a).toBeDefined();
    expect(b).toBe(a);
    expect(c).not.toBe(a);
  });

  it('gives an article one section, the title on top and page numbers, without a table of contents', async () => {
    const x = await parcalar(doc(h(2, 'Giriş'), p('a')), 'Çalışma başlığı');
    expect(x.belge.match(/<w:sectPr>/g)).toHaveLength(1);
    expect(x.belge).toContain('w:val="Baslik"');
    expect(x.belge).not.toContain('TOC \\');
    expect(x.altbilgiler.join()).toContain('PAGE');
    expect(x.cekirdek).toContain('Çalışma başlığı');
    expect(x.uyari.icindekiler).toBe(false);
    expect((await parcalar({ type: 'doc' })).belge).not.toContain('w:val="Baslik"');
  });
});

describe('taslakDocx thesis', () => {
  const govde = doc(
    h(2, 'Özet'),
    p('özet metni'),
    h(2, '1. GİRİŞ'),
    p('giriş metni', fn('dipnot metni')),
    h(2, 'Birinci bölüm', fn('başlık dipnotu')),
    h(3, 'Alt başlık'),
    h(3),
    p('bölüm metni '.repeat(900)),
    h(2, 'Sonuç'),
    p('son'),
  );
  const BASLIKLAR = ['Özet', '1. GİRİŞ', 'Birinci bölüm', 'Alt başlık', 'Sonuç'];
  const satirlar = (belge: string) =>
    paragraflar(belge)
      .filter((s) => /<w:pStyle w:val="TOC\d"\/>/.test(s))
      .map((s) => yazisi(s).filter(Boolean));
  const bolumler = (belge: string) => belge.match(/<w:sectPr>[\s\S]*?<\/w:sectPr>/g) ?? [];

  it('has an unnumbered cover, roman front matter and the main text from 1', async () => {
    const x = await parcalar(govde, 'Tez başlığı', 'tez');
    const [kapak, on, ana] = bolumler(x.belge);
    expect(bolumler(x.belge)).toHaveLength(3);
    expect(kapak).toContain('<w:pgNumType w:start="1" w:fmt="lowerRoman"/>');
    expect(kapak).not.toContain('footerReference');
    expect(on).toContain('<w:pgNumType w:fmt="lowerRoman"/>');
    expect(on).toContain('footerReference');
    expect(ana).toContain('<w:pgNumType w:start="1" w:fmt="decimal"/>');
    expect(ana).toContain('footerReference');
    expect(x.altbilgiler.every((f) => f.includes('PAGE'))).toBe(true);
    // the abstract is front matter, "Giriş" opens the main text
    const basliklar = x.belge.split('<w:sectPr>');
    expect(basliklar[1]).toContain('özet metni');
    expect(basliklar[1]).not.toContain('giriş metni');
    expect(x.uyari).toEqual({ icindekiler: true, eksikNumara: 0, girisYok: false, bosDipnot: 0 });
  });

  it('writes one table of contents row per heading, with its page number, and asks Word nothing', async () => {
    const x = await parcalar(govde, 'Tez başlığı', 'tez');
    const s = satirlar(x.belge);
    expect(s.map((r) => r[0])).toEqual(BASLIKLAR);
    for (const r of s) expect(r[1], r[0]).toMatch(/^([ivx]+|\d+)$/);
    const numara = s.map((r) => r[1]);
    expect(numara.slice(0, 2)).toEqual(['ii', '1']);
    expect(Number(numara[4])).toBeGreaterThan(Number(numara[2]));
    expect(x.ayar).not.toContain('updateFields');
    expect(x.belge).not.toContain('w:dirty');
    expect(x.belge).toContain('TOC \\h \\o &quot;1-2&quot;');
  });

  it('starts chapters on a new page and defines every style once', async () => {
    const x = await parcalar(govde, 'Tez başlığı', 'tez');
    const h1 = x.stil.match(/<w:style [^>]*w:styleId="Heading1"[\s\S]*?<\/w:style>/)?.[0] ?? '';
    expect(h1).toContain('<w:pageBreakBefore/>');
    expect(h1).toContain('<w:outlineLvl w:val="0"/>');
    const ids = [...x.stil.matchAll(/<w:style [^>]*w:styleId="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('says so when there is no "Giriş" heading and numbers the whole text from 1', async () => {
    const x = await parcalar(doc(h(2, 'Birinci bölüm'), p('a')), 'Tez', 'tez');
    expect(x.uyari.girisYok).toBe(true);
    expect(bolumler(x.belge)).toHaveLength(3);
    expect(satirlar(x.belge)).toEqual([['Birinci bölüm', '1']]);
  });

  it('works without a title: no cover, front matter from i', async () => {
    const x = await parcalar(doc(h(2, 'Giriş'), p('a')), '', 'tez');
    const [on, ana] = bolumler(x.belge);
    expect(bolumler(x.belge)).toHaveLength(2);
    expect(on).toContain('<w:pgNumType w:start="1" w:fmt="lowerRoman"/>');
    expect(ana).toContain('w:fmt="decimal"');
  });
});

describe('taslakDocx five heading levels', () => {
  const stilVeYazi = (belge: string) =>
    paragraflar(belge).map(
      (s) => `${/<w:pStyle w:val="([^"]+)"\/>/.exec(s)?.[1] ?? ''}|${yazisi(s).join('')}`,
    );
  const seviyeler = [2, 3, 4, 5, 6];
  const derin = doc(h(2, 'Giriş'), ...seviyeler.flatMap((n) => [h(n, `Başlık ${n - 1}`), p('metin')]));

  it('gives each level its own Word heading, outline level and contents row', async () => {
    const x = await parcalar(derin, 'Tez', 'tez');
    const satir = stilVeYazi(x.belge);
    for (const n of [1, 2, 3, 4, 5]) {
      expect(satir).toContain(`Heading${n}|Başlık ${n}`);
      expect(satir.find((s) => s.startsWith(`TOC${n}|Başlık ${n}`))).toBeDefined();
      const stil = x.stil.match(new RegExp(`<w:style [^>]*w:styleId="Heading${n}"[\\s\\S]*?</w:style>`))?.[0];
      expect(stil).toContain(`<w:outlineLvl w:val="${n - 1}"/>`);
    }
    expect(x.belge).toContain('TOC \\h \\o &quot;1-5&quot;');
  });

  // Written from the output of the two level editor: an old draft must keep the Word file it had.
  it('writes a draft with two heading levels as before', async () => {
    const x = await parcalar(
      doc(h(2, 'Giriş'), p('a'), h(3, 'Kavram'), p('b'), h(2, 'Sonuç'), p('c')),
      '',
      'tez',
    );
    expect(stilVeYazi(x.belge).filter((s) => !s.endsWith('|'))).toEqual([
      'IcindekilerBasligi|İÇİNDEKİLER',
      expect.stringMatching(/^TOC1\|Giriş/),
      expect.stringMatching(/^TOC2\|Kavram/),
      expect.stringMatching(/^TOC1\|Sonuç/),
      'Heading1|Giriş',
      'Govde|a',
      'Heading2|Kavram',
      'Govde|b',
      'Heading1|Sonuç',
      'Govde|c',
    ]);
    expect(x.belge).toContain('TOC \\h \\o &quot;1-2&quot;');
  });
});

describe('taslakDocx', () => {
  it('gives the stage forms of the thesis journey the bytes of a plain document', async () => {
    const zip = unzipSync(await taslakDocx(doc(h(2, 'Soru'), p('cevap')), 'Aşama'));
    const belge = strFromU8(zip['word/document.xml'] ?? new Uint8Array());
    expect(belge).toContain('cevap');
    expect(belge).not.toContain('TOC \\');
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

/** XML 1.0 allows no other character, not even written as an entity; one of them and Word may refuse the file. */
const GECERSIZ = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u;

describe('characters a Word file cannot hold', () => {
  const kodlar = [0, 1, 2, 8, 0xb, 0xc, 0xe, 0x1b, 0x1f, 0xfffe, 0xffff];
  const kotu = String.fromCharCode(...kodlar);
  // Valid text that looks unusual: emoji with joiners, superscripts, a letter outside the first plane, soft hyphen.
  const iyi = '👩🏽‍⚖️ 🇹🇷 m² x⁻¹ 𝔸 İıŞşĞğ â “tırnak” a\u00ADb \uFFFD';

  it('are left out of the text, the title, footnotes and links; everything valid stays as it was', async () => {
    const x = await parcalar(
      doc(
        h(2, 'Gi\u0002\uFFFEriş'),
        p(`araş\uFFFEtırma ${iyi}`, fn(`dip${kotu}not ${iyi}`), {
          ...t('bağ'),
          marks: [{ type: 'link', attrs: { href: `https://ornek.example/a\uFFFEb` } }],
        }),
        p(`${iyi.slice(0, 1)}yarım`, `${'\uDE00'}yarım`),
      ),
      `Baş${kotu}lık ${iyi}`,
      'tez',
    );
    for (const [ad, m] of Object.entries(x)) if (typeof m === 'string') expect(m, ad).not.toMatch(GECERSIZ);
    expect(x.belge).toContain(`araştırma ${iyi}`);
    expect(x.belge).toContain('Giriş');
    expect(x.dipnot).toContain(`not ${iyi}`);
    expect(x.cekirdek).toContain(`lık ${iyi}`);
    expect(x.bag).toContain('https://ornek.example/ab');
    // A heading with such a character still starts the main text.
    expect(x.uyari.girisYok).toBe(false);
  });

  it('a line break of an old word processor does not join two words', async () => {
    expect(yazisi(await xml(p('bir\u000biki\u000cüç'))).join('')).toBe('bir iki üç');
  });

  it('are left out of the correction list too', async () => {
    const satir = { ...bosSatir('juri'), istek: `is${kotu}tek ${iyi}`, yer: 's. 1\uFFFE2', yanit: iyi };
    const zip = unzipSync(await duzeltmeDocx([satir]));
    const m = strFromU8(zip['word/document.xml'] ?? new Uint8Array());
    expect(m).not.toMatch(GECERSIZ);
    expect(m).toContain('s. 12');
    expect(m.split(iyi)).toHaveLength(3);
  });
});
