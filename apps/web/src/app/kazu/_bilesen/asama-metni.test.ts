import tr from '@kazuist/i18n/tr/kazu.json';
import { describe, expect, it } from 'vitest';
import { alanYaz, veriKaynagiIsaretle, yeniYolculuk, YONTEM, YONTEMLER } from '../_cekirdek/yolculuk.ts';
import { metin } from './asama-metni.ts';

const M = tr.yol.yontem;
const yontemle = (m: string) => alanYaz(yeniYolculuk('yl', 2), YONTEM, m);

describe('texts that follow the method', () => {
  it('hint at what the proposal has to say for this method, under the same label', () => {
    const { yontem } = tr.yol.asama.oneri.alan;
    expect(metin('oneri', yontemle('')).alan?.yontem).toEqual(yontem);
    for (const m of YONTEMLER)
      expect(metin('oneri', yontemle(m)).alan?.yontem).toEqual({ etiket: yontem.etiket, ipucu: M.oneri[m] });
  });

  it('ask an experiment with people about people, not about a device', () => {
    const y = veriKaynagiIsaretle(yontemle('deney'), 'insan', true);
    expect(metin('oneri', y).alan?.yontem?.ipucu).toBe(M.oneri.nicel);
    const veri = metin('veri', y);
    expect(veri.alan?.cozum?.etiket).toBe(M.uygulama.veri.cozum);
    expect(veri.alan?.ulasilan?.etiket).toBe(M.uygulama.veri.ulasilan);
    // The instrument is approved: no invitation to try it out and change it.
    expect(veri.is['1']).toBe(tr.yol.veri.denemeIzinli);
    expect(metin('savunma', y).alan?.orneklem).toEqual({
      etiket: tr.yol.asama.savunma.alan.orneklem.etiket,
      ipucu: M.uygulama.savunma,
    });
    // A laboratory keeps its own.
    const lab = veriKaynagiIsaretle(yontemle('deney'), 'uretim', true);
    expect(metin('veri', lab).alan?.cozum?.etiket).toBe(M.veri.deney.cozum);
  });
});
