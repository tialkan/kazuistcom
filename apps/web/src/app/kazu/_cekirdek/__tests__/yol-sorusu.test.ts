import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  alanYaz,
  asamalar,
  DUZEYLER,
  geriDon,
  isSirasi,
  izinCevapla,
  konusuzYaz,
  SAVUNMA_KARARLARI,
  savunmaKarariYaz,
  VERI_KAYNAKLARI,
  veriKaynagiIsaretle,
  YONTEM,
  yayinaDayali,
  yeniYolculuk,
  YONTEMLER,
  yontemi,
  coz,
  type AsamaId,
  type Yolculuk,
} from '../yolculuk.ts';
import {
  acikEkranlar,
  cevaplandi,
  danismanaSorulacak,
  danismanaSor,
  ekrandakiIsler,
  ekranKaydet,
  EN_COK_SORU,
  gorunenAlanlar,
  gonderilir,
  gorusmeSirasi,
  siradakiEkran,
  sorular,
  YALNIZ_CIHAZDA,
} from '../yol-sorusu.ts';

/** The jobs and the fields the texts hold for this student. */
function metni(id: AsamaId, y: Yolculuk): { is: object; alan?: object } {
  if (id === 'oneri' && y.duzey === 'yl') return { ...tr.yol.asamaYl.oneri, alan: tr.yol.asama.oneri.alan };
  if (id === 'veri' && yayinaDayali(y)) return tr.yol.asamaYayin.veri;
  return tr.yol.asama[id];
}
const hepsi: Yolculuk[] = DUZEYLER.flatMap((d) =>
  [null, ...VERI_KAYNAKLARI].flatMap((v) =>
    ['', ...YONTEMLER].map((m) => {
      const y = alanYaz(yeniYolculuk(d, 4), YONTEM, m);
      return v ? veriKaynagiIsaretle(y, v, true) : y;
    }),
  ),
).concat(
  DUZEYLER.map((d) => konusuzYaz(yeniYolculuk(d, 4), false)),
  // Every decision of the jury has questions of its own.
  DUZEYLER.flatMap((d) => SAVUNMA_KARARLARI.map((k) => savunmaKarariYaz(yeniYolculuk(d, 4), k))),
);
const ekran = (id: AsamaId, ad: string, y: Yolculuk) => {
  const e = sorular(id, y).find((x) => x.id === ad);
  if (!e) throw new Error(`${id}/${ad}`);
  return e;
};

describe('one question on a screen', () => {
  it('has at most five for every stage, programme, source and method', () => {
    expect(EN_COK_SORU).toBe(5);
    for (const y of hepsi)
      for (const a of asamalar(y.duzey)) {
        const l = sorular(a.id, y);
        expect(l.length, a.id).toBeGreaterThan(0);
        expect(l.length, a.id).toBeLessThanOrEqual(EN_COK_SORU);
        expect(new Set(l.map((e) => e.id)).size).toBe(l.length);
      }
  });

  it('asks every job and every field of the stage exactly once', () => {
    for (const y of hepsi)
      for (const a of asamalar(y.duzey)) {
        const m = metni(a.id, y);
        const l = sorular(a.id, y);
        const izinsiz = a.id === 'izinler' && !l.some((e) => e.id === 'onay');
        const isler = l.flatMap((e) => [...Object.keys(e.yazinca), ...e.elle]);
        const alanlar = l.flatMap((e) => [...e.alanlar, ...e.istege]);
        if (izinsiz) {
          expect(alanlar).toEqual([]);
          continue;
        }
        expect([...isler].sort(), a.id).toEqual(isSirasi(a.id, Object.keys(m.is), y).sort());
        expect([...alanlar].sort(), a.id).toEqual(gorunenAlanlar(a.id, Object.keys(m.alan ?? {}), y).sort());
        // What a job is finished by stands on its own screen.
        for (const e of l) for (const k of Object.values(e.yazinca).flat()) expect(e.alanlar).toContain(k);
      }
  });

  it('has a text for every question', () => {
    const M: Record<string, Record<string, { soru: string; neden: string }>> = tr.yol.soru.ekran;
    const gorulen = new Set<string>();
    for (const y of hepsi)
      for (const a of asamalar(y.duzey))
        for (const e of sorular(a.id, y)) {
          const t = M[e.metin]?.[e.id];
          expect(t?.soru, `${e.metin}/${e.id}`).toMatch(/\?$/);
          expect(t?.neden, `${e.metin}/${e.id}`).toMatch(/^[^\n]{10,120}\.$/);
          gorulen.add(`${e.metin}/${e.id}`);
        }
    // And no text nobody can reach.
    expect(
      Object.entries(M)
        .flatMap(([a, x]) => Object.keys(x).map((e) => `${a}/${e}`))
        .sort(),
    ).toEqual([...gorulen].sort());
  });

  it('leaves room to write where a job says to write', () => {
    const yaz = /(?<!\p{L})(?:yazın|yazılı tutun|yazıp)(?!\p{L})/u;
    const yersiz: string[] = [];
    let sayi = 0;
    for (const y of hepsi)
      for (const a of asamalar(y.duzey))
        for (const e of sorular(a.id, y))
          for (const n of [...Object.keys(e.yazinca), ...e.elle]) {
            const s = (metni(a.id, y).is as Record<string, string>)[n] ?? '';
            if (!yaz.test(s)) continue;
            sayi++;
            if (!e.alanlar.length && !e.git) yersiz.push(`${a.id}.${n}`);
          }
    expect(sayi).toBeGreaterThan(10);
    // A date of the institute, with an input of its own on that screen (YolSorusu.tsx).
    expect([...new Set(yersiz)].sort()).toEqual(['oneri.y1']);
  });
});

describe('the next question', () => {
  const y0 = yeniYolculuk('yl', 1);

  it('goes on after an answer, and saving ticks the job that was written', () => {
    expect(siradakiEkran('konu', y0).id).toBe('gozlem');
    const y1 = alanYaz(y0, 'konu.gozlem', 'Bir çelişki.');
    const y2 = ekranKaydet(y1, 'konu', ekran('konu', 'gozlem', y1));
    expect(y2.isler).toEqual({ 'konu.1': true });
    expect(siradakiEkran('konu', y2).id).toBe('soru');
  });

  it('ticks nothing for an empty answer and takes no tick away', () => {
    const e = ekran('konu', 'gozlem', y0);
    expect(ekranKaydet(alanYaz(y0, 'konu.gozlem', '  '), 'konu', e).isler).toEqual({});
    const eski = { ...y0, isler: { 'konu.1': true as const } };
    expect(ekranKaydet(eski, 'konu', e).isler).toEqual({ 'konu.1': true });
    expect(cevaplandi('konu', e, eski)).toBe(true);
  });

  it('answers the last question about permissions with the mark that all came, date or not', () => {
    const y = alanYaz(
      alanYaz(veriKaynagiIsaretle(y0, 'insan', true), 'izinler.onayTarihi', '2026-12-01'),
      'izinler.onaySayisi',
      'E-1',
    );
    const e = ekran('izinler', 'onay', y);
    // The date finishes the job of writing it down, not the question.
    expect(ekranKaydet(y, 'izinler', e).isler).toEqual({ 'izinler.5': true });
    expect(cevaplandi('izinler', e, y)).toBe(false);
    expect(cevaplandi('izinler', e, izinCevapla(veriKaynagiIsaretle(y0, 'insan', true), true))).toBe(true);
    // An approval is there: nobody is sent back to finish the instrument.
    expect(cevaplandi('izinler', ekran('izinler', 'kim', y), alanYaz(y, 'izinler.kim', 'Öğretmenler'))).toBe(
      true,
    );
  });

  it('asks for the plan, the storage and the consent before the first use of an approved instrument', () => {
    const sira = (v: 'insan' | 'kapali' | 'uretim' | 'acik') =>
      sorular('veri', veriKaynagiIsaretle(y0, v, true)).map((e) => e.id);
    for (const v of ['insan', 'kapali'] as const)
      expect(sira(v)).toEqual(['cozum', 'saklama', 'deneme', 'ulasilan', 'sapma']);
    for (const v of ['uretim', 'acik'] as const)
      expect(sira(v)).toEqual(['deneme', 'cozum', 'saklama', 'ulasilan', 'sapma']);
  });

  it('shows on the screen the text of a job that is done by writing', () => {
    const goster = (id: AsamaId, ad: string, y: Yolculuk) => ekrandakiIsler(id, ekran(id, ad, y));
    const insan = veriKaynagiIsaretle(y0, 'insan', true);
    expect(goster('izinler', 'kurul', insan)).toEqual(['2']);
    expect(goster('izinler', 'onay', insan)).toEqual(['5']);
    for (const [ad, n] of [
      ['deneme', '1'],
      ['cozum', '2'],
      ['saklama', '3'],
    ] as const)
      expect(goster('veri', ad, insan)).toEqual([n]);
    expect(goster('veri', 'olcut', veriKaynagiIsaretle(y0, 'yayin', true))).toEqual(['y1']);
    // Said by the question and the field already.
    expect(goster('konu', 'soru', y0)).toEqual([]);
  });

  it('leads to the meeting when every open question of the stage is for the advisor', () => {
    let y = y0;
    expect(gorusmeSirasi('konu', y)).toBe(false);
    for (const e of sorular('konu', y0)) y = danismanaSor(y, 'konu', e.id, true);
    expect(gorusmeSirasi('konu', y)).toBe(true);
    expect(gorusmeSirasi('konu', danismanaSor(y, 'konu', 'soru', false))).toBe(false);
    const biten = alanYaz(y, 'konu.gozlem', 'x');
    expect(gorusmeSirasi('konu', ekranKaydet(biten, 'konu', ekran('konu', 'gozlem', biten)))).toBe(true);
  });

  it('leaves a question for the advisor open, passes it and keeps it on the list', () => {
    const e = ekran('konu', 'gozlem', y0);
    const y = danismanaSor(y0, 'konu', e.id, true);
    expect(cevaplandi('konu', e, y)).toBe(false);
    expect(siradakiEkran('konu', y).id).toBe('soru');
    expect(acikEkranlar('konu', y).map((x) => x.id)).toContain('gozlem');
    expect(danismanaSorulacak(y).map((s) => [s.asama, s.ekran.id])).toEqual([['konu', 'gozlem']]);
    // It is no job of the stage, and an older page keeps it like any other mark.
    expect(coz(JSON.stringify(y))).toEqual(y);
    const cevapli = ekranKaydet(alanYaz(y, 'konu.gozlem', 'Cevap.'), 'konu', e);
    expect(danismanaSorulacak(cevapli)).toEqual([]);
    expect(danismanaSorulacak(danismanaSor(y, 'konu', e.id, false))).toEqual([]);
  });

  it('comes back to a question for the advisor when nothing else is left', () => {
    let y = danismanaSor(y0, 'danisman', 'gorusme', true);
    y = {
      ...alanYaz(y, 'danisman.ilgi', 'x'),
      isler: { ...y.isler, 'danisman.2': true, 'danisman.4': true },
    };
    expect(siradakiEkran('danisman', y).id).toBe('gorusme');
    const bitti = { ...y, isler: { ...y.isler, 'danisman.3': true as const } };
    expect(acikEkranlar('danisman', bitti)).toEqual([]);
    expect(siradakiEkran('danisman', bitti).id).toBe('tercih');
  });

  it('survives a decision that opens stages again', () => {
    const y = savunmaKarariYaz(
      {
        ...y0,
        tamam: { teslim: true, savunma: true },
        isler: { 'sor.savunma.itiraz': true, 'savunma.1': true },
      },
      'duzeltme',
    );
    expect(geriDon(y, 'sonrasi', true).isler).toEqual({ 'sor.savunma.itiraz': true });
  });
});

describe('questions about the method', () => {
  const yontemle = (m: string) => alanYaz(yeniYolculuk('yl', 2), YONTEM, m);
  const alanlari = (y: Yolculuk) => sorular('oneri', y).flatMap((e) => e.alanlar);

  it('asks for the instrument in numbers, for the approach in interpretation, for both in mixed methods', () => {
    for (const [m, arac, yaklasim] of [
      ['nicel', true, false],
      ['nitel', false, true],
      ['karma', true, true],
      ['deney', false, false],
      ['metin', false, false],
      ['derleme', false, false],
      ['', false, false],
    ] as const) {
      expect(alanlari(yontemle(m)).includes('arac'), m).toBe(arac);
      expect(alanlari(yontemle(m)).includes('yaklasim'), m).toBe(yaklasim);
    }
  });

  it('asks for the instrument in an experiment with people too', () => {
    const y = veriKaynagiIsaretle(yontemle('deney'), 'insan', true);
    expect(alanlari(y)).toContain('arac');
    expect(sorular('oneri', y).length).toBeLessThanOrEqual(EN_COK_SORU);
  });

  it('keeps an answer in sight after the method has changed', () => {
    const y = alanYaz(alanYaz(yontemle('nicel'), 'oneri.arac', 'Ölçek.'), YONTEM, 'nitel');
    expect(alanlari(y)).toEqual(expect.arrayContaining(['arac', 'yaklasim']));
    expect(sorular('oneri', y).length).toBeLessThanOrEqual(EN_COK_SORU);
  });

  it('lets a student of published texts count or combine results; an old answer for people changes nothing', () => {
    const yayin = (m: string) => yontemi(veriKaynagiIsaretle(yontemle(m), 'yayin', true));
    expect(yayin('')).toBe('metin');
    expect(yayin('nicel')).toBe('metin');
    expect(yayin('derleme')).toBe('derleme');
    expect(yontemi(yontemle('derleme'))).toBe('derleme');
  });

  it('chooses no test and gives no number', () => {
    const metin = JSON.stringify([
      tr.yol.yontem,
      tr.yol.asama.konu.alan.alt,
      tr.yol.asama.oneri.alan.arac,
      tr.yol.asama.oneri.alan.yaklasim,
      tr.yol.soru,
      tr.yol.esleme,
      tr.yol.asama.veri.alan.bulgu,
    ]);
    expect(metin).not.toMatch(
      /t testi|anova|ki-kare|regresyon|en az \d+ (?:kişi|katılımcı|görüşme)|p\s*[<=]/iu,
    );
  });
});

describe('fields that stay on the device', () => {
  it('are the new ones, and every other field goes as before', () => {
    expect([...YALNIZ_CIHAZDA]).toEqual([
      'konu.alt',
      'konu.dayanak',
      'oneri.arac',
      'oneri.yaklasim',
      'oneri.esleme',
      'veri.bulgu',
      'veri.yorum',
    ]);
    const giden = (id: 'konu' | 'oneri') =>
      Object.keys(tr.yol.asama[id].alan).filter((k) => gonderilir(id, k));
    expect(giden('konu')).toEqual(['gozlem', 'soru', 'yakin', 'fark', 'kaynak', 'sinir']);
    expect(giden('oneri')).toEqual(['amac', 'onem', 'yontem', 'plan', 'risk']);
  });
});
