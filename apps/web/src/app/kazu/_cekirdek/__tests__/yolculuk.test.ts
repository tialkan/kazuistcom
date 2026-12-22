import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  asamalar,
  ayEkle,
  azamiYariyil,
  coz,
  DUZEYLER,
  duzeltmeSonGun,
  oneriSonGun,
  simdiki,
  sure,
  yeniYolculuk,
  type AsamaId,
} from '../yolculuk.ts';

const bul = (d: (typeof DUZEYLER)[number], id: AsamaId) => {
  const a = asamalar(d).find((x) => x.id === id);
  if (!a) throw new Error(`no stage ${id}`);
  return a;
};

describe('stages and limits (Lisansüstü Eğitim ve Öğretim Yönetmeliği, text of 23.12.2026)', () => {
  it('has the semester limits of articles 7, 8, 17, 18 and 19', () => {
    const y = (d: (typeof DUZEYLER)[number]) =>
      Object.fromEntries(asamalar(d).flatMap((a) => (a.yariyil ? [[a.id, a.yariyil]] : [])));
    expect(y('yl')).toEqual({ danisman: 1, konu: 2, dersler: 4, savunma: 6 });
    expect(y('dr')).toEqual({ danisman: 2, dersler: 4, yeterlik: 5, savunma: 12 });
    expect(y('drl')).toEqual({ danisman: 2, dersler: 6, yeterlik: 7, savunma: 14 });
  });

  it('asks a master’s student for no qualifying exam, proposal defence or monitoring', () => {
    const ids = asamalar('yl').map((a) => a.id);
    for (const x of ['yeterlik', 'oneri', 'izleme'] as const) expect(ids).not.toContain(x);
  });

  it('has text for every stage', () => {
    for (const d of DUZEYLER)
      for (const a of asamalar(d)) expect(Object.keys(tr.yol.asama[a.id].is).length).toBeGreaterThan(0);
  });
});

describe('where the student is', () => {
  it('starts with the advisor and moves on as stages are finished', () => {
    const y = yeniYolculuk('yl', 1);
    expect(simdiki(y)?.id).toBe('danisman');
    expect(simdiki({ ...y, tamam: { danisman: true } })?.id).toBe('konu');
  });

  it('does not stop at thesis monitoring, which runs beside the writing', () => {
    const tamam = { danisman: true, konu: true, dersler: true, yeterlik: true, oneri: true } as const;
    expect(simdiki({ ...yeniYolculuk('dr', 7), tamam })?.id).toBe('yazim');
  });

  it('is done when every stage is done', () => {
    const tamam = Object.fromEntries(asamalar('yl').map((a) => [a.id, true as const]));
    expect(simdiki({ ...yeniYolculuk('yl', 5), tamam })).toBeNull();
  });

  it('tells the remaining semesters, the last one and a passed limit', () => {
    const konu = bul('yl', 'konu');
    expect(sure(konu, yeniYolculuk('yl', 1))).toEqual({ tur: 'kalan', yariyil: 1 });
    expect(sure(konu, yeniYolculuk('yl', 2))).toEqual({ tur: 'bu' });
    expect(sure(konu, yeniYolculuk('yl', 3))).toEqual({ tur: 'gecti' });
    expect(sure(konu, { ...yeniYolculuk('yl', 3), tamam: { konu: true } })).toBeNull();
    expect(sure(bul('yl', 'teslim'), yeniYolculuk('yl', 3))).toBeNull();
  });
});

describe('dates', () => {
  it('adds calendar months and stays inside a shorter month', () => {
    expect(ayEkle('2026-01-15', 6)).toBe('2026-07-15');
    expect(ayEkle('2026-08-31', 6)).toBe('2027-02-28');
    expect(ayEkle('2026-11-30', 3)).toBe('2027-02-28');
    for (const x of ['', '2026-02-30', '15.01.2026']) expect(ayEkle(x, 6)).toBeNull();
  });

  it('gives six months to the proposal defence, and three or six for corrections', () => {
    expect(oneriSonGun({ ...yeniYolculuk('dr', 6), yeterlikTarihi: '2026-12-23' })).toBe('2027-06-23');
    const d = { duzeltmeTarihi: '2026-12-23' };
    expect(duzeltmeSonGun({ ...yeniYolculuk('yl', 5), ...d })).toBe('2027-03-23');
    expect(duzeltmeSonGun({ ...yeniYolculuk('drl', 12), ...d })).toBe('2027-06-23');
  });
});

describe('stored journey', () => {
  it('survives a round trip', () => {
    const y = {
      ...yeniYolculuk('dr', 3),
      alanlar: { 'konu.soru': 'Soru?' },
      isler: { 'konu.1': true as const },
    };
    expect(coz(JSON.stringify(y))).toEqual(y);
  });

  it('drops what it cannot use instead of breaking the page', () => {
    for (const x of [null, '', '{', '[]', '{"duzey":"lisans","yariyil":1}', '{"duzey":"yl","yariyil":0}'])
      expect(coz(x)).toBeNull();
    const y = coz('{"duzey":"yl","yariyil":2,"tamam":{"konu":"evet"},"alanlar":{"a":1,"b":"x"}}');
    expect(y).toEqual({ ...yeniYolculuk('yl', 2), alanlar: { b: 'x' } });
  });

  it('knows the longest programme', () => {
    expect(DUZEYLER.map(azamiYariyil)).toEqual([6, 12, 14]);
  });
});
