import { describe, expect, it } from 'vitest';
import { BOS_CALISMA, type Calisma, type PmDugum } from '../analiz.ts';
import { masaIsleri } from '../masa-isi.ts';

const h = (text: string): PmDugum => ({
  type: 'heading',
  attrs: { level: 2 },
  content: [{ type: 'text', text }],
});
const p = (text = ''): PmDugum => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] });
const doc = (...content: PmDugum[]): PmDugum => ({ type: 'doc', content });
const is = (c: Partial<Calisma>, govde: PmDugum, bekleyen = 0) =>
  masaIsleri({
    c: { ...BOS_CALISMA, ...c },
    govde,
    baslik: 'Ad',
    disiplin: 'hukuk',
    iskelet: ['Özet', 'Giriş', 'Birinci bölüm', 'Sonuç'],
    geciciler: ['Birinci bölüm'],
    elle: ['a'],
    bekleyen,
  });
const iskelet = doc(h('Özet'), p(), h('Giriş'), p(), h('Birinci bölüm'), p(), h('Sonuç'), p());
const iddia = { sorun: 's', cevap: 'c', yakin: 'y', katki: 'k' };
const kaynak = { eser: 'Eser', yer: 's. 1', iddia: '', tur: 'asil' as const };
const kaynaklar = [kaynak];

describe('the next job on the desk', () => {
  it('starts with the question and follows what is written', () => {
    expect(is({}, iskelet)[0]).toEqual({ adim: '2', is: 'sorun' });
    expect(is({ iddia: { ...iddia, cevap: ' ' } }, iskelet)[0]).toEqual({ adim: '2', is: 'cevap' });
    expect(is({ iddia }, iskelet)[0]).toEqual({ adim: '3', is: 'kaynak' });
    expect(is({ iddia, kaynaklar: [{ ...kaynak, yer: '' }] }, iskelet)[0]?.is).toBe('kaynakYer');
    expect(is({ iddia, kaynaklar }, iskelet)[0]).toEqual({ adim: '4', is: 'baslik', ad: 'Birinci bölüm' });
  });
  it('sends to the chapters before the abstract, the introduction and the conclusion', () => {
    const govde = doc(h('Özet'), p(), h('Giriş'), p(), h('Uyarlama dar tutulmalıdır'), p(), h('Sonuç'), p());
    expect(is({ iddia, kaynaklar }, govde)[0]).toMatchObject({
      is: 'bolum',
      ad: 'Uyarlama dar tutulmalıdır',
    });
  });
  it('puts a waiting request first, and ends', () => {
    expect(is({}, iskelet, 2)[0]).toEqual({ adim: 'duzeltme', is: 'duzeltme', ad: '2' });
    const govde = doc(h('Özet'), p('a'), h('Giriş'), p('b'), h('Bölüm A'), p('c'), h('Sonuç'), p('d'));
    const c = { iddia, kaynaklar, itiraz: 'i', cevap: 'c', tur: 4, isaret: { a: true } };
    expect(is(c, govde)).toEqual([]);
    expect(is({ ...c, isaret: {} }, govde)[0]?.is).toBe('kontrol');
  });
});
