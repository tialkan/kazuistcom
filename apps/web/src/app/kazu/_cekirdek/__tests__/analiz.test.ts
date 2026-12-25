import { describe, expect, it } from 'vitest';
import { dipnotsuz } from '../../_editor/icerik.ts';
import { BOS_CALISMA, bolumler, bolumMetni, isaretsiz, otomatikKontroller, type PmDugum } from '../analiz.ts';

const h = (t: string, level = 2): PmDugum => ({
  type: 'heading',
  attrs: { level },
  content: [{ type: 'text', text: t }],
});
const p = (t?: string): PmDugum => ({ type: 'paragraph', content: t ? [{ type: 'text', text: t }] : [] });

const TEZ = ['Özet', 'Giriş', 'Sonuç', 'Kaynakça'];
const govde: PmDugum = {
  type: 'doc',
  content: [
    p('Açılış cümlesi burada.'),
    h('Özet'),
    p('Bu çalışma bir iddia kurar.'),
    h('Giriş'),
    p('Önceden bilgilendirme yeterli değildir, buraya dayanak eklenecek.'),
    h('Alt konu', 3),
    p('Kaynak aranacak [[Yargıtay kararı]]'),
    h('Sonuç'),
    p(),
    h('Kaynakça'),
  ],
};

describe('bolumMetni', () => {
  it('gives the text of one section with the deeper ones below it, and nothing of its neighbours', () => {
    const ad = bolumler(govde).map((b) => b.baslik);
    expect(bolumMetni(govde, 0)).toBe('Açılış cümlesi burada.');
    expect(bolumMetni(govde, ad.indexOf('Giriş'))).toBe(
      'Önceden bilgilendirme yeterli değildir, buraya dayanak eklenecek.\nAlt konu\nKaynak aranacak [[Yargıtay kararı]]',
    );
    expect(bolumMetni(govde, ad.indexOf('Alt konu'))).toBe('Kaynak aranacak [[Yargıtay kararı]]');
    expect(bolumMetni(govde, ad.indexOf('Sonuç'))).toBe('');
    expect(bolumMetni(govde, 99)).toBe('');
    expect(bolumMetni(null, 0)).toBe('');
  });
});

describe('raised and lowered figures in the text Kazu reads', () => {
  const s = (text: string, ...marks: string[]): PmDugum => ({
    type: 'text',
    text,
    ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}),
  });
  const belge: PmDugum = {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [s('CO'), s('2', 'subscript'), s(' salımı')] },
      {
        type: 'paragraph',
        content: [
          s('Deney 10'),
          s('6', 'superscript'),
          s(' çevrim; x'),
          // one raised run split by another mark
          s('n+', 'superscript'),
          s('1', 'superscript', 'italic'),
          s(', s'),
          s('-1', 'superscript'),
          s(' ve a'),
          s(' ', 'superscript'),
          s('b', 'subscript'),
        ],
      },
    ],
  };

  it('writes them behind a sign, so that 10⁶ is not read as 106', () => {
    expect(bolumMetni(belge, 0)).toBe('Deney 10^6 çevrim; x^(n+1), s^-1 ve a _b');
  });

  it('leaves the word count and the heading on the screen as they were, and marks the heading that is sent', () => {
    expect(bolumler(belge)).toEqual([
      { baslik: 'CO2 salımı', giden: 'CO_2 salımı', seviye: 2, kelime: 8, toplam: 8, not: 0 },
    ]);
  });
});

describe('bolumler', () => {
  it('splits the draft into sections with words and open notes', () => {
    expect(bolumler(govde)).toEqual([
      { baslik: '', seviye: 2, kelime: 3, toplam: 3, not: 0 },
      { baslik: 'Özet', seviye: 2, kelime: 5, toplam: 5, not: 0 },
      { baslik: 'Giriş', seviye: 2, kelime: 7, toplam: 11, not: 1 },
      { baslik: 'Alt konu', seviye: 3, kelime: 4, toplam: 4, not: 2 },
      { baslik: 'Sonuç', seviye: 2, kelime: 0, toplam: 0, not: 0 },
      { baslik: 'Kaynakça', seviye: 2, kelime: 0, toplam: 0, not: 0 },
    ]);
  });

  it('handles an empty draft', () => {
    expect(bolumler(null)).toEqual([]);
    expect(bolumler({ type: 'doc' })).toEqual([]);
  });
});

describe('otomatikKontroller', () => {
  it('flags a missing title, claim card, empty conclusion, open notes and sources without a location', () => {
    const c = {
      ...BOS_CALISMA,
      kaynaklar: [{ eser: 'A, Kitap', yer: '', iddia: 'x', tur: 'asil' as const }],
    };
    const k = Object.fromEntries(otomatikKontroller(govde, '', c, TEZ).map((x) => [x.id, x]));
    expect(k.baslik?.durum).toBe('eksik');
    expect(k.iddia?.durum).toBe('eksik');
    expect(k.ozet?.durum).toBe('tamam');
    expect(k.sonuc?.durum).toBe('eksik');
    expect(k.bosBolum).toEqual({ id: 'bosBolum', durum: 'eksik', sayi: 1 });
    expect(k.not).toEqual({ id: 'not', durum: 'eksik', sayi: 3 });
    expect(k.kaynakYer).toEqual({ id: 'kaynakYer', durum: 'eksik', sayi: 1 });
  });

  it('passes a finished draft', () => {
    const bitmis: PmDugum = { type: 'doc', content: [h('Özet'), p('Var.'), h('Sonuç'), p('Var.')] };
    const c = {
      ...BOS_CALISMA,
      iddia: { sorun: 'a', cevap: 'b', yakin: 'c', katki: 'd' },
      kaynaklar: [{ eser: 'A', yer: 's. 4', iddia: 'x', tur: 'asil' as const }],
    };
    expect(otomatikKontroller(bitmis, 'Başlık', c, TEZ).every((x) => x.durum === 'tamam')).toBe(true);
  });

  const durumlar = (content: PmDugum[], iskelet = TEZ) =>
    Object.fromEntries(
      otomatikKontroller({ type: 'doc', content }, 'B', BOS_CALISMA, iskelet).map((x) => [x.id, x]),
    );

  it.each([
    'Sonuç',
    'Sonuçlar',
    '5. SONUÇ VE ÖNERİLER',
    'Sonuç ve Öneri',
    'Sonuç ve Değerlendirme',
    'Sonuç ve Tartışma',
    'Tartışma ve Sonuç',
    'BEŞİNCİ BÖLÜM: SONUÇ',
    'V. TARTIŞMA, SONUÇ VE ÖNERİLER',
    'Genel Sonuç',
    'Sonuçlar ve Öneriler:',
  ])('takes "%s" as the conclusion', (baslik) => {
    expect(durumlar([h('Özet'), p('Var.'), h(baslik), p('Var.')]).sonuc?.durum).toBe('tamam');
  });

  it.each(['Sonuçların Tartışılması', 'Yargılama Sonuçları', 'Bulgular'])(
    'does not take "%s" as the conclusion',
    (baslik) => {
      expect(durumlar([h(baslik), p('Var.')]).sonuc?.durum).toBe('eksik');
    },
  );

  it('takes "Öz" as the abstract and leaves an empty "Kaynaklar" alone', () => {
    const k = durumlar([h('Öz'), p('Var.'), h('Sonuç'), p('Var.'), h('Kaynaklar')]);
    expect(k.ozet?.durum).toBe('tamam');
    expect(k.bosBolum?.durum).toBe('tamam');
  });

  it('does not call a section empty when its text sits under sub-headings', () => {
    const k = durumlar([
      h('Özet'),
      p('Var.'),
      h('Birinci bölüm'),
      h('Kavram', 3),
      p('Metin.'),
      h('Sonuç'),
      p('Var.'),
    ]);
    expect(k.bosBolum?.sayi).toBe(0);
  });

  it('reports a deleted abstract, and asks a seminar paper for none', () => {
    expect(durumlar([h('Giriş'), p('Metin.')]).ozet?.durum).toBe('eksik');
    expect(durumlar([h('Giriş'), p('Metin.')], ['Giriş', 'Sonuç', 'Kaynakça']).ozet).toBeUndefined();
  });

  it('knows numbered, capital and partly bold headings', () => {
    const kalin: PmDugum = {
      type: 'heading',
      attrs: { level: 2 },
      content: [
        { type: 'text', text: 'So' },
        { type: 'text', text: 'nuç' },
      ],
    };
    const k = durumlar([h('1. ÖZET'), p('Var.'), kalin, p('Var.'), h('IV. Kaynakça')]);
    expect([k.ozet?.durum, k.sonuc?.durum, k.bosBolum?.sayi]).toEqual(['tamam', 'tamam', 0]);
  });
});

describe('footnotes', () => {
  const t = (text: string): PmDugum => ({ type: 'text', text });
  const d = (...content: PmDugum[]): PmDugum => ({ type: 'dipnot', attrs: { id: 'x' }, content });
  const blok = (type: string, ...content: PmDugum[]): PmDugum => ({ type, content });
  const dipnotlu: PmDugum = {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [t('Özet'), d(t('Tezden üretildi.'))] },
      blok('paragraph', t('Denetim'), d(t('Birinci not, kaynak aranacak')), t(' sınırlıdır.'), d()),
      blok('paragraph', t('Dipnotsuz satır.')),
      { type: 'heading', attrs: { level: 3 }, content: [t('Alt'), d(t('Alt not.'))] },
      blok(
        'bulletList',
        blok('listItem', blok('paragraph', t('Madde.'), d(t('İki'), { type: 'hardBreak' }, t('satır.')))),
      ),
      { type: 'heading', attrs: { level: 2 }, content: [t('Sonuç')] },
    ],
  };

  it('marks the place and the state, numbers through the draft and leaves the text out', () => {
    expect(bolumMetni(dipnotlu, 0)).toBe(
      [
        'Denetim[dipnot 2: kaynak aranacak] sınırlıdır.[dipnot 3: boş]',
        'Dipnotsuz satır.',
        'Alt[dipnot 4]',
        'Madde.[dipnot 5]',
      ].join('\n'),
    );
    expect(bolumMetni(dipnotlu, 1)).toBe('Madde.[dipnot 5]');
  });

  it('counts open notes in footnotes but not their words, and names headings without them', () => {
    expect(bolumler(dipnotlu)).toEqual([
      { baslik: 'Özet', seviye: 2, kelime: 4, toplam: 5, not: 1 },
      { baslik: 'Alt', seviye: 3, kelime: 1, toplam: 1, not: 0 },
      { baslik: 'Sonuç', seviye: 2, kelime: 0, toplam: 0, not: 0 },
    ]);
    const k = otomatikKontroller(dipnotlu, 'B', BOS_CALISMA, TEZ);
    expect(k.find((x) => x.id === 'ozet')?.durum).toBe('tamam');
    expect(k.find((x) => x.id === 'not')).toEqual({ id: 'not', durum: 'eksik', sayi: 1 });
  });

  it('changes nothing else: without marks it is the text of the same draft without footnotes', () => {
    const temiz = dipnotsuz(dipnotlu);
    const sayi = (g: PmDugum) => bolumler(g).map(({ not: _, ...b }) => b);
    expect(sayi(dipnotlu)).toEqual(sayi(temiz));
    bolumler(dipnotlu).forEach((_, i) => {
      expect(isaretsiz(bolumMetni(dipnotlu, i))).toBe(bolumMetni(temiz, i));
    });
  });
});
