import { describe, expect, it } from 'vitest';
import {
  adimlar,
  BOS_DURUM,
  buDonem,
  siradakiAdim,
  sorulabilir,
  yariyilSay,
  type KurDurumu,
} from './kur-adimlari.ts';
import { kurVerisi } from './kur-verisi.ts';
import { universiteBul } from './kurum.ts';

const c = (p: Partial<KurDurumu>): KurDurumu => ({ ...BOS_DURUM, ...p });

describe('order of the setup questions', () => {
  it('asks a new student about the topic first and has no answer ready', () => {
    expect(
      Object.values(BOS_DURUM).every((v) => !v || (typeof v === 'object' && !Object.keys(v).length)),
    ).toBe(true);
    expect(siradakiAdim(BOS_DURUM, false, false)).toBe('konu');
  });
  it('asks about uncounted semesters only from the second one on', () => {
    expect(adimlar(c({ yariyil: 1 }), false)).toEqual([
      'konu',
      'duzey',
      'yariyil',
      'alan',
      'bitenler',
      'ozet',
    ]);
    expect(adimlar(c({ yariyil: 5 }), false)).toContain('sayilmayan');
  });
  it('leaves the university out until its data are here, and its institute until it is chosen', () => {
    expect(kurVerisi().kurum).toBeNull();
    expect(adimlar(c({}), false)).not.toContain('universite');
    expect(adimlar(c({}), true)).toContain('universite');
    expect(adimlar(c({}), true)).not.toContain('enstitu');
    expect(adimlar(c({ kurum: { universite: 'X' } }), true)).toEqual(
      expect.arrayContaining(['enstitu', 'anabilimDali']),
    );
  });
  it('a university that was passed by is not asked again', () => {
    const dolu = c({
      konusuz: false,
      duzey: 'yl',
      yariyil: 1,
      disiplin: 'gecildi',
      bitenlerSoruldu: true,
    });
    expect(siradakiAdim(dolu, true, false)).toBe('universite');
    expect(siradakiAdim({ ...dolu, kurumGecildi: ['universite'] }, true, false)).toBe('ozet');
  });
  it('a stored journey is asked only what it cannot do without', () => {
    const eski = c({ duzey: 'dr', yariyil: 3, sayilmayan: 0 });
    expect(siradakiAdim(eski, true, true)).toBe('bitenler');
    expect(siradakiAdim({ ...eski, bitenlerSoruldu: true }, true, true)).toBe('ozet');
  });
  it('asks a student without a topic nothing that needs one', () => {
    expect(['danisman', 'dersler', 'yeterlik'].every((x) => sorulabilir(x as 'dersler', true))).toBe(true);
    expect(
      ['konu', 'oneri', 'izleme', 'yazim', 'teslim', 'savunma'].some((x) => sorulabilir(x as 'konu', true)),
    ).toBe(false);
    expect(sorulabilir('konu', false)).toBe(true);
  });
});

describe('counting the semesters', () => {
  const gun = (s: string) => new Date(`${s}T12:00:00`);
  it('knows the term of a day', () => {
    expect(buDonem(gun('2026-12-30'))).toEqual({ yil: 2026, donem: 'guz' });
    expect(buDonem(gun('2027-01-15'))).toEqual({ yil: 2026, donem: 'guz' });
    expect(buDonem(gun('2027-02-15'))).toEqual({ yil: 2026, donem: 'bahar' });
    expect(buDonem(gun('2027-08-31'))).toEqual({ yil: 2026, donem: 'bahar' });
    expect(buDonem(gun('2027-09-01'))).toEqual({ yil: 2027, donem: 'guz' });
  });
  it('counts the first term as one', () => {
    const b = gun('2026-12-30');
    expect(yariyilSay({ yil: 2026, donem: 'guz' }, b, 15)).toBe(1);
    expect(yariyilSay({ yil: 2024, donem: 'guz' }, b, 15)).toBe(5);
    expect(yariyilSay({ yil: 2024, donem: 'bahar' }, b, 15)).toBe(4);
  });
  it('gives nothing for a term that has not begun or lies too far back', () => {
    const b = gun('2026-12-30');
    expect(yariyilSay({ yil: 2026, donem: 'bahar' }, b, 15)).toBeNull();
    expect(yariyilSay({ yil: 2010, donem: 'guz' }, b, 15)).toBeNull();
  });
});

it('finds a university in any case of letters, the Turkish ones too', () => {
  const v = { universiteler: [{ ad: 'İSTANBUL TEKNİK ÜNİVERSİTESİ', kural: 'itu' }], enstituler: {} };
  expect(universiteBul(v, ' istanbul teknik  üniversitesi ')?.kural).toBe('itu');
  expect(universiteBul(v, 'İstanbul')).toBeNull();
});
