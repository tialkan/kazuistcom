import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  beyanEksikleri,
  beyanMetni,
  beyanTemizle,
  BOS_BEYAN,
  bolumSorulur,
  okunanBolumler,
} from '../beyan.ts';
import { GOREVLER } from '../istem.ts';
import { beyanBilgisi, beyanYaz, yeniYolculuk } from '../yolculuk.ts';
import { kullanimOzeti, type YzKaydi } from '../yz-kayit.ts';

const kayit = (adim: YzKaydi['adim'], tarih: string, model = 'anthropic/claude-haiku-5.5'): YzKaydi => ({
  no: `${adim}${tarih}`,
  tarih,
  adim,
  model,
});
const OZET = kullanimOzeti([
  kayit('konu', '2026-12-01'),
  kayit('konu', '2026-12-04'),
  kayit('bolum2', '2026-12-20', 'openai/gpt-x'),
]);
const DOLU = {
  ...BOS_BEYAN,
  dogrulama: 'Her yorumu asıl kaynaktan denetledim.',
  bolumler: 'Yöntem, Bulgular',
};

describe('declaration draft', () => {
  it('carries the eight facts the forms ask for', () => {
    const m = beyanMetni(OZET, DOLU);
    expect(beyanEksikleri(OZET, DOLU)).toEqual([]);
    for (const bilgi of [
      'Araç: Kazuist uygulamasındaki Kazu, OpenRouter üzerinden.', // tool
      'Model: anthropic/claude-haiku-5.5.', // version or model
      'Kullanım tarihi: 1 Aralık 2026 ile 20 Aralık 2026 arasında.', // dates
      'Tez konusu ve araştırma sorusu: 2 kez', // step
      'Amaç: araştırma sorusunu sorgulamak.', // purpose
      'Bölüm: Yöntem, Bulgular.', // section
      'Doğrulama: Her yorumu asıl kaynaktan denetledim.', // verification
      'Çalışmanın sorumluluğu bana aittir.', // responsibility
    ])
      expect(m).toContain(bilgi);
    expect(m).not.toMatch(/\{\w+\}|\[/);
  });

  it('shows a gap instead of a claim where the product knows nothing', () => {
    const m = beyanMetni(OZET, BOS_BEYAN);
    expect(beyanEksikleri(OZET, BOS_BEYAN)).toEqual(['dogrulama', 'bolumler']);
    expect(m).toContain(tr.beyan.bos.dogrulama);
    expect(m).toContain(tr.beyan.bos.bolumler);
    expect(m).not.toContain('Metni ben yazdım');
    expect(m).not.toContain('Kaynakları ben seçtim');
    expect(beyanEksikleri(OZET, { ...DOLU, dogrulama: '  ' })).toEqual(['dogrulama']);
  });

  it('adds a sentence about the student only when the student ticks it', () => {
    expect(beyanMetni(OZET, { ...DOLU, metin: true })).toContain('Metni ben yazdım. Çalışmanın');
    expect(beyanMetni(OZET, { ...DOLU, kaynak: true })).toContain('Kaynakları ben seçtim ve denetledim.');
    expect(beyanMetni(OZET, DOLU)).not.toContain(tr.beyan.onay.alindi);
    expect(beyanMetni(OZET, { ...DOLU, alindi: true })).toContain(`gönderildi. ${tr.beyan.onay.alindi}\n`);
  });

  it('is empty without use, and asks for sections only after a revision round', () => {
    expect(beyanMetni([], { ...DOLU, metin: true })).toBe('');
    const konu = kullanimOzeti([kayit('konu', '2026-12-01')]);
    expect(bolumSorulur(konu)).toBe(false);
    expect(beyanEksikleri(konu, { ...BOS_BEYAN, dogrulama: 'x' })).toEqual([]);
  });

  it('keeps the tools the student adds apart from what Kazu logged, and stands without Kazu', () => {
    const diger = 'DeepL, 3 Kasım 2026, özet çevirisi\n\n  Zotero eklentisi, Ekim 2026, kaynakça ';
    const satirlar = '- DeepL, 3 Kasım 2026, özet çevirisi\n- Zotero eklentisi, Ekim 2026, kaynakça\n';
    const m = beyanMetni(OZET, { ...DOLU, diger });
    expect(m).toContain(`${tr.beyan.satir.diger}\n${satirlar}`);
    expect(m.indexOf(tr.beyan.satir.adimlar)).toBeLessThan(m.indexOf(tr.beyan.satir.diger));
    const yalniz = beyanMetni([], { ...BOS_BEYAN, diger, alindi: true });
    expect(yalniz.startsWith(`${tr.beyan.satir.yalnizDiger}\n${satirlar}`)).toBe(true);
    expect(yalniz).not.toMatch(/Kazu|OpenRouter|iletildi/);
    expect(beyanEksikleri([], { ...BOS_BEYAN, diger })).toEqual(['dogrulama']);
  });

  it('a record with an unreadable day or model leaves a gap and does not break the page', () => {
    const k = kullanimOzeti([kayit('konu', '', ''), kayit('konu', '2026-12-04')]);
    expect(k).toMatchObject([{ sayi: 2, ilk: '2026-12-04', son: '2026-12-04' }]);
    expect(beyanMetni(k, DOLU)).toContain(`Model: ${tr.beyan.bos.model}, anthropic/claude-haiku-5.5.`);
    expect(beyanMetni(kullanimOzeti([kayit('konu', '')]), DOLU)).toContain(
      `Kullanım tarihi: ${tr.beyan.bos.tarih}.`,
    );
  });

  it('stored answers that are no text are read as empty', () => {
    expect(beyanTemizle({ diger: 3, dogrulama: null, metin: 'evet', bolumler: 'Yöntem' })).toEqual({
      ...BOS_BEYAN,
      bolumler: 'Yöntem',
    });
  });

  it('says how often a text went out and nothing came back', () => {
    const giden = (n: number): YzKaydi => ({
      ...kayit('bolum2', `2026-12-2${n}`),
      no: `g${n}`,
      durum: 'gonderildi',
    });
    const m = beyanMetni(
      kullanimOzeti([kayit('konu', '2026-12-01'), kayit('bolum2', '2026-12-20'), giden(1), giden(2)]),
      DOLU,
    );
    expect(m).toContain('yapay zekâdan yorum aldım');
    expect(m).toContain('Düzeltme, çıkarım ve kaynaklar: 3 kez, 20 Aralık 2026 ile 22 Aralık 2026 arasında.');
    expect(m).toMatch(
      /Bölüm: Yöntem, Bulgular\. Bu gönderimlerin 2 tanesinden kullanılabilir bir cevap alınmadı\./,
    );
    expect(m).toMatch(/araştırma sorusu: 1 kez.*Bölüm: araştırma sorusu\.\n/);
    expect(m).not.toMatch(/\{\w+\}/);
  });

  it('claims no comment and asks for no verification when every request went unanswered', () => {
    const k = kullanimOzeti([{ ...kayit('konu', '2026-12-01'), durum: 'gonderildi' }]);
    const m = beyanMetni(k, BOS_BEYAN);
    expect(m).toContain('OpenRouter');
    expect(m).not.toMatch(/yorum aldım|soru ve eleştiri iletildi|Doğrulama:/);
    expect(m).toMatch(/1 kez, 1 Aralık 2026\..*Kullanılabilir bir cevap alınmadı\./);
    expect(beyanEksikleri(k, BOS_BEYAN)).toEqual([]);
    expect(beyanMetni(k, { ...BOS_BEYAN, dogrulama: 'Yorum yok.' })).toContain('Doğrulama: Yorum yok.');
  });

  it('knows the step and purpose of every task, and the section of all but the revision rounds', () => {
    for (const g of Object.keys(GOREVLER) as YzKaydi['adim'][]) {
      expect(tr.beyan.adim[g]).toBeTruthy();
      expect(tr.beyan.amac[g]).toBeTruthy();
      expect(g in tr.beyan.bolum).toBe(!g.startsWith('bolum'));
    }
  });
});

it('offers the section names the desk still holds', () => {
  expect(okunanBolumler(undefined)).toBe('');
  expect(
    okunanBolumler({ iddia: {}, 'bolum1:Yöntem': {}, 'bolum2:Yöntem': {}, 'bolum2:Giriş: sorun': {} }),
  ).toBe('Yöntem, Giriş: sorun');
});

it('keeps the answers inside the journey', () => {
  const y = yeniYolculuk('yl', 5);
  expect(beyanBilgisi(y)).toEqual(BOS_BEYAN);
  const dolu = beyanYaz(beyanYaz(y, { dogrulama: 'Kaynaktan' }), { metin: true });
  expect(beyanBilgisi(dolu)).toEqual({ ...BOS_BEYAN, dogrulama: 'Kaynaktan', metin: true });
  expect(beyanYaz(dolu, { metin: false }).isler).toEqual({});
});
