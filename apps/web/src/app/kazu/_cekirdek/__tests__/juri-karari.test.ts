import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import { sorular, acikEkranlar } from '../yol-sorusu.ts';
import {
  alanYaz,
  ciltBekler,
  gecenSoruldu,
  gecenSorulduYaz,
  SAVUNMA_TARIHI,
  savunmaTarihi,
  yenidenSavundu,
  asamaBitti,
  asamaIsaretle,
  asamalar,
  coz,
  DUZEYLER,
  duzeltmeyeBasla,
  geriDon,
  isIsaretle,
  isIsaretli,
  juriDurumu,
  kur,
  ONAMLAR,
  savunmaKarariYaz,
  simdiki,
  sureSoruldu,
  sureSorulduYaz,
  type Duzey,
  type SavunmaKarari,
  type Yolculuk,
} from '../yolculuk.ts';

/** Defended, whatever the program; the last stage was ticked by an older version of the page. */
const savundu = (d: Duzey): Yolculuk =>
  kur(
    null,
    d,
    4,
    asamalar(d).map((a) => a.id),
  );
const ekranlar = (y: Yolculuk) => sorular('sonrasi', y).map((s) => s.id);

describe.each(DUZEYLER)('the decision of the jury, %s', (d) => {
  it.each([
    [null, 'yok', ['karar'], false],
    ['kabul', 'kabul', ['karar', 'cilt', 'makale'], true],
    ['duzeltme', 'duzeltme', ['karar', 'duzeltme'], false],
    ['ret', 'ret', ['karar'], false],
  ] as const)('%s: its own questions, and only acceptance ends the way', (k, durum, sorulan, biter) => {
    const y = savunmaKarariYaz(savundu(d), k as SavunmaKarari | null);
    expect(juriDurumu(y)).toBe(durum);
    expect(ekranlar(y)).toEqual(sorulan);
    expect(asamaBitti(y, 'sonrasi')).toBe(biter);
    expect(simdiki(y)?.id ?? null).toBe(biter ? null : 'sonrasi');
    const acik = asamaIsaretle(y, 'sonrasi', false);
    expect(!!asamaIsaretle(acik, 'sonrasi', true).tamam.sonrasi).toBe(biter);
  });

  it('a correction opens the submission and the defence, and the second defence is asked about anew', () => {
    const d1 = { ...savunmaKarariYaz(savundu(d), 'duzeltme'), duzeltmeTarihi: '2026-12-20' };
    expect(acikEkranlar('sonrasi', d1)[0]?.id).toBe('karar');
    let y = duzeltmeyeBasla(d1);
    expect(simdiki(y)?.id).toBe('teslim');
    expect(juriDurumu(y)).toBe('duzeltme');
    expect(acikEkranlar('sonrasi', y).map((s) => s.id)).toEqual(['duzeltme']);
    expect(duzeltmeyeBasla(y)).toBe(y);
    y = asamaIsaretle(asamaIsaretle(y, 'teslim', true), 'savunma', true);
    expect(juriDurumu(y)).toBe('yeniden');
    expect(simdiki(y)?.id).toBe('sonrasi');
    expect(ekranlar(y)).toEqual(['karar']);
    // The date of the first decision is kept, and a second decision that is taken back is waited for again.
    const kabul = savunmaKarariYaz(y, 'kabul');
    expect(juriDurumu(kabul)).toBe('kabul');
    expect(juriDurumu(savunmaKarariYaz(kabul, null))).toBe('yeniden');
    expect(simdiki(asamaIsaretle(kabul, 'sonrasi', true))).toBeNull();
    expect(juriDurumu(savunmaKarariYaz(y, 'ret'))).toBe('ret');
    // An older page reads and keeps all of it.
    expect(coz(JSON.stringify(y))).toEqual(y);
  });

  it('"I defended it again" waits for the second decision, whatever state the record is in', () => {
    const karar = savunmaKarariYaz(savundu(d), 'duzeltme');
    const acilmis = duzeltmeyeBasla({ ...karar, duzeltmeTarihi: '2026-12-20' });
    for (const y of [
      karar,
      acilmis,
      geriDon(karar, 'sonrasi', false),
      { ...savundu(d), duzeltmeTarihi: '2026-11-02' },
    ]) {
      const s = yenidenSavundu(y);
      expect(juriDurumu(s)).toBe('yeniden');
      expect(simdiki(s)?.id).toBe('sonrasi');
    }
  });

  it('the day of the defence belongs to the acceptance and goes with it', () => {
    const y = alanYaz(savunmaKarariYaz(savundu(d), 'kabul'), SAVUNMA_TARIHI, '2027-01-15');
    expect(savunmaTarihi(savunmaKarariYaz(y, 'kabul'))).toBe('2027-01-15');
    for (const k of ['ret', 'duzeltme', null] as const)
      expect(savunmaTarihi(savunmaKarariYaz(y, k))).toBe('');
    const acik = asamaIsaretle(y, 'sonrasi', false);
    expect(ciltBekler(acik)).toBe(true);
    expect(ciltBekler(isIsaretle(acik, 'sonrasi', '2', true))).toBe(false);
    expect(ciltBekler(y)).toBe(false);
  });

  it('a last day that is behind is asked about once, and another day anew', () => {
    const y = gecenSorulduYaz(savundu(d), 'teslim', '2027-02-15');
    expect(gecenSoruldu(y, 'teslim', '2027-02-15')).toBe(true);
    expect(gecenSoruldu(y, 'teslim', '2027-02-16')).toBe(false);
    expect(gecenSoruldu(y, 'duzeltme', '2027-02-15')).toBe(false);
  });

  it('a thesis that was defended again already needs no stage opened', () => {
    const y = savunmaKarariYaz(savundu(d), 'duzeltme');
    expect(juriDurumu(geriDon(y, 'sonrasi', false))).toBe('yeniden');
  });

  it('a record of an earlier version: a date alone is a correction, and one opened again already is not opened twice', () => {
    const yalnizTarih = { ...savundu(d), duzeltmeTarihi: '2026-11-02' };
    expect(juriDurumu(yalnizTarih)).toBe('duzeltme');
    expect(asamaBitti(yalnizTarih, 'sonrasi')).toBe(false);
    expect(simdiki(duzeltmeyeBasla(yalnizTarih))?.id).toBe('teslim');
    // The button of that version opened the stages and wrote this same mark.
    const acilmis = geriDon(yalnizTarih, 'sonrasi', true);
    expect(duzeltmeyeBasla(acilmis)).toBe(acilmis);
    expect(simdiki(acilmis)?.id).toBe('teslim');
    const yeniden = asamaIsaretle(asamaIsaretle(acilmis, 'teslim', true), 'savunma', true);
    expect(juriDurumu(yeniden)).toBe('yeniden');
    expect(duzeltmeyeBasla(yeniden).tamam).toEqual(yeniden.tamam);
  });

  it('a decision written before the defence was ticked asks for the second one all the same', () => {
    const y = savunmaKarariYaz(kur(null, d, 4, []), 'duzeltme');
    const basladi = duzeltmeyeBasla(y);
    expect(juriDurumu(basladi)).toBe('duzeltme');
    expect(juriDurumu(asamaIsaretle(basladi, 'savunma', true))).toBe('yeniden');
  });
});

describe('the words after a rejection', () => {
  it('claim no period and no certainty about an appeal', () => {
    const { ret } = tr.yol.juri;
    expect(JSON.stringify(ret)).not.toMatch(/\d+ (?:gün|ay)|altmış|otuz/i);
    expect(ret.itirazNe).toMatch(/anlamına gelmez.*enstitünüze sorun/);
    expect(JSON.stringify(ret)).not.toMatch(/cilt/i);
    // Waiting for the institute can cost the right, so the words say so and do not send the student there alone.
    expect(ret.itirazNe).toMatch(/hakkınızı kaybedebilirsiniz.*durduracağına güvenmeyin/);
    expect(ret.once).toMatch(/cevabını beklemeyin.*avukata ya da baroya danışın/);
    expect(ret.kartNe).toMatch(/bekletmeyin.*hakkınızı kaybedebilirsiniz/);
    expect(tr.yol.sureIs.sonuc).toMatch(/İlişik kesme kararı.*hakkınızı kaybedebilirsiniz/);
  });
});

describe('the consent in three boxes', () => {
  const eski = { ...kur(null, 'yl', 3, []), isler: { 'izinler.onam': true as const } };
  it('reads the one old mark as all three, and takes it apart when one is emptied', () => {
    for (const n of ONAMLAR) expect(isIsaretli(eski, 'izinler', n)).toBe(true);
    const y = isIsaretle(eski, 'izinler', 'onamVeli', false);
    expect(ONAMLAR.map((n) => isIsaretli(y, 'izinler', n))).toEqual([true, false, true]);
    expect(ONAMLAR.every((n) => isIsaretli(isIsaretle(y, 'izinler', 'onamVeli', true), 'izinler', n))).toBe(
      true,
    );
  });
});

it('the question about the duration is put away for this semester only', () => {
  const y = sureSorulduYaz(kur(null, 'yl', 6, []));
  expect(sureSoruldu(y)).toBe(true);
  expect(sureSoruldu({ ...y, yariyil: 7 })).toBe(false);
});
