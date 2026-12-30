import { enstituler, KURALLAR, LISTE } from '../../../../../../content/kurum/index.ts';
import { ikiyeAyir } from '../_cekirdek/kurum-paketi.ts';
import tr from '@kazuist/i18n/tr/kazu.json';
import { describe, expect, it } from 'vitest';
import {
  alanYaz,
  asamalar,
  veriKaynagiIsaretle,
  yeniYolculuk,
  YONTEM,
  YONTEMLER,
} from '../_cekirdek/yolculuk.ts';
import type { KurumBilgisi, Universite } from '../_cekirdek/kurum-kurallari.ts';
import { metin, sonGun, sonGunMetni, sureMetni } from './asama-metni.ts';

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

describe('limits at the university of the student', () => {
  const bilgi = (alan: string, sayi: number | null, birim: string, uygulanir: object | null = null) => {
    const deger = { katman: 'universite', birimler: null, sayi, birim, kod: null, uygulanir, madde: '30/2' };
    const alanlar = new Proxy(
      {},
      {
        get: (_, a) => ({ yl: a === alan ? { durum: 'var', degerler: [deger] } : { durum: 'metinde-yok' } }),
      },
    );
    return { tur: 'devlet', enstitu: null, u: { alanlar } as Universite } satisfies KurumBilgisi;
  };
  const y = { ...yeniYolculuk('yl', 5), durumSoruldu: true as const };
  const savunma = asamalar('yl').find((a) => a.id === 'savunma');
  if (!savunma) throw new Error('no defence');

  it('warn of a shorter duration of the university, with its article and as an estimate', () => {
    expect(sureMetni(savunma, y, null)).toMatchObject({ gecti: false });
    const kisa = sureMetni(savunma, y, bilgi('azamiSure', 4, 'yariyil'));
    expect(kisa?.gecti).toBe(true);
    expect(kisa?.metin).toContain('m. 30/2');
    expect(sureMetni(savunma, y, bilgi('azamiSure', 5, 'yariyil'))?.metin).toContain('doğrulayın');
  });
  it('say that the national number is the national one where the university writes something else', () => {
    const m = sureMetni(savunma, y, bilgi('azamiSure', 4, 'yariyil', { kime: 'A' }));
    expect(m?.gecti).toBe(false);
    expect(m?.metin).toContain(tr.yol.kurum.sure.metin);
  });
  it('are not calculated where the national regulation does not hold by itself', () => {
    const k = { tur: 'kktc', u: null, enstitu: null } as const;
    expect(sureMetni(savunma, y, k)).toBeNull();
    expect(sonGunMetni('duzeltme', '2026-12-23', 'yl', k)).toBe(tr.yol.kurum.tarih.yok);
  });
  it('for the bound copies the shorter limit is the last day, and the other one says why', () => {
    const { paket } = ikiyeAyir(LISTE, KURALLAR, enstituler);
    const gercek = (id: string): KurumBilgisi => ({
      tur: 'devlet',
      enstitu: null,
      u: paket.KURALLAR[id] ?? null,
    });
    const son = (d: 'yl' | 'dr', k: KurumBilgisi | null, bas = '2027-01-15') =>
      sonGun('savunmaSonrasi', bas, d, k, new Date('2027-01-20T12:00:00'));
    expect(son('yl', null)).toMatchObject({ tarih: '2027-02-15', gecti: false });
    expect(son('yl', null)?.metin).toMatch(/15 Şubat 2027.*m\. 10\/1.*tahminidir/);
    expect(son('dr', null)?.metin).toContain('m. 23/2');
    // Thirty days against one month: in a month of 31 days the days are shorter, in February the month is.
    const otuz = son('dr', gercek('erciyes'));
    expect(otuz?.tarih).toBe('2027-02-14');
    expect(otuz?.metin).toMatch(/14 Şubat 2027.*15 Şubat 2027.*m\. 23\/2.*üniversitenizin süresi daha kısa/);
    const ay = son('dr', gercek('erciyes'), '2027-02-10');
    expect(ay?.tarih).toBe('2027-03-10');
    expect(ay?.metin).toMatch(/10 Mart 2027.*m\. 23\/2.*12 Mart 2027.*ulusal yönetmeliğin süresi daha kısa/);
    expect(son('dr', gercek('erciyes'), '2027-04-10')?.metin).not.toContain('daha kısa');
    // A longer time of the university does not move the day.
    expect(son('yl', bilgi('savunmaSonrasi', 2, 'ay'))?.tarih).toBe('2027-02-15');
    // Without a number of its own the national one stands, and is said to be that.
    for (const id of ['gazi', 'kocaeli'])
      expect(son('yl', gercek(id)), id).toMatchObject({
        tarih: '2027-02-15',
        metin: expect.stringContaining(tr.yol.kurum.sure.metin) as string,
      });
    // Two regulations with the same number at Hacettepe and at Dokuz Eylül: one day.
    for (const id of ['hacettepe', 'deu']) expect(son('yl', gercek(id))?.tarih, id).toBe('2027-02-15');
    expect(son('yl', { tur: 'kktc', u: null, enstitu: null })).toEqual({
      tarih: null,
      gecti: false,
      metin: tr.yol.kurum.tarih.yok,
    });
    // A month counted from the last day of a long one ends with the short one.
    expect(son('yl', null, '2027-01-31')?.tarih).toBe('2027-02-28');
    expect(son('dr', gercek('erciyes'), '2027-01-31')?.tarih).toBe('2027-02-28');
    // The last day does not ask which text is the student's: within a university all texts name one number.
    for (const [id, u] of Object.entries(paket.KURALLAR))
      for (const d of ['yl', 'dr', 'drl'] as const) {
        const h = u.alanlar.savunmaSonrasi?.[d];
        const sayilar =
          h?.durum === 'var' ? h.degerler.flatMap((x) => (x.sayi ? [`${x.sayi} ${x.birim}`] : [])) : [];
        expect(new Set(sayilar).size, `${id} ${d}`).toBeLessThan(2);
      }
    const gecen = sonGun('savunmaSonrasi', '2027-01-15', 'yl', null, new Date('2027-02-16T12:00:00'));
    expect(gecen?.gecti).toBe(true);
    expect(gecen?.metin).toContain(tr.yol.kurum.tarih.teslimGecmis);
    expect(gecen?.metin).not.toContain(tr.yol.kurum.gecmis);
  });
  it('are given as estimated days', () => {
    const gun = (alan: 'duzeltme' | 'tezOnerisi', d: 'yl' | 'dr' | 'drl', k: KurumBilgisi | null = null) =>
      sonGunMetni(alan, '2026-12-23', d, k);
    expect(gun('duzeltme', 'yl')).toMatch(/23 Mart 2027.*tahminidir/);
    expect(gun('duzeltme', 'drl')).toContain('23 Haziran 2027');
    expect(gun('tezOnerisi', 'dr')).toContain('23 Haziran 2027');
    expect(gun('duzeltme', 'yl', bilgi('duzeltme', 2, 'ay'))).toMatch(/23 Şubat 2027.*30\/2/);
    expect(sonGunMetni('duzeltme', '', 'yl', null)).toBeNull();
    // A day that is behind is said, on the next day and not before.
    const bugun = (g: string) => sonGunMetni('duzeltme', '2026-12-23', 'yl', null, new Date(`${g}T12:00:00`));
    expect(bugun('2027-03-23')).not.toContain(tr.yol.kurum.gecmis);
    expect(bugun('2027-03-24')).toContain(tr.yol.kurum.gecmis);
  });
});
