import { expect, it } from 'vitest';
import { BOS_DURUM, siradakiAdim } from './kur-adimlari.ts';
import { kurCoz } from './kur-kaydi.ts';
import { kurVerisi } from './kur-verisi.ts';

const veri = kurVerisi();
const c = {
  ...BOS_DURUM,
  konusuz: false,
  duzey: 'dr' as const,
  yariyil: 3,
  sayilmayan: 'bilinmiyor' as const,
  disiplin: 'gecildi' as const,
  kurum: { universite: 'odtu', ad: 'ODTÜ', tur: 'devlet' as const },
};
const adimlar = ['konu', 'duzey', 'yariyil', 'sayilmayan', 'alan', 'universite', 'bitenler'] as const;

it('gives every answer back, and the question that comes next', () => {
  const k = kurCoz(JSON.stringify({ c, adimlar }), veri);
  expect(k).toEqual({ c, adimlar });
  expect(k && siradakiAdim(k.c, false, false)).toBe('bitenler');
});
it('starts anew from a foreign record and drops an answer that is none', () => {
  for (const x of [
    null,
    '',
    '{}',
    '{"c":{},"adimlar":["konu"]}',
    '{"c":{},"adimlar":["konu","x"]}',
    'yarım{',
  ])
    expect(kurCoz(x, veri)).toBeNull();
  const kotu = { ...c, yariyil: 99, disiplin: 'x', bitenler: ['danisman', 'x'], duzey: 'dr' };
  expect(kurCoz(JSON.stringify({ c: kotu, adimlar }), veri)?.c).toMatchObject({
    yariyil: null,
    disiplin: null,
    bitenler: ['danisman'],
  });
});
