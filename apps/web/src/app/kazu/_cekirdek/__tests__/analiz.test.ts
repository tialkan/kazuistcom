import { describe, expect, it } from 'vitest';
import { BOS_CALISMA, bolumler, bolumMetni, otomatikKontroller, type PmDugum } from '../analiz.ts';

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
