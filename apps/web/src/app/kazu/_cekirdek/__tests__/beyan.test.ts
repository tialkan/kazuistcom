import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import { beyanEksikleri, beyanMetni, BOS_BEYAN, bolumSorulur, okunanBolumler } from '../beyan.ts';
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
    expect(beyanMetni(OZET, { ...DOLU, diger: 'DeepL, çeviri' })).toContain('öbür araçlar: DeepL, çeviri');
  });

  it('is empty without use, and asks for sections only after a revision round', () => {
    expect(beyanMetni([], DOLU)).toBe('');
    const konu = kullanimOzeti([kayit('konu', '2026-12-01')]);
    expect(bolumSorulur(konu)).toBe(false);
    expect(beyanEksikleri(konu, { ...BOS_BEYAN, dogrulama: 'x' })).toEqual([]);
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
