import { expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import { BOS_CALISMA } from '../_cekirdek/analiz.ts';
import { masaDurumu } from './masa-durumu.ts';
import type { Taslak } from './taslak.ts';

const taslak = (iddia: Partial<typeof BOS_CALISMA.iddia>, ek: Partial<Taslak> = {}): Taslak => ({
  tur: 'tez',
  baslik: 'Kira uyarlaması',
  govde: null,
  calisma: { ...BOS_CALISMA, iddia: { ...BOS_CALISMA.iddia, ...iddia } },
  ...ek,
});

it('counts the filled places of the claim card on a thesis, and says nothing about other work', () => {
  expect(masaDurumu(null)).toBeNull();
  expect(masaDurumu(taslak({ sorun: 'x' }, { tur: 'makale' as Taslak['tur'] }))).toBeNull();
  expect(masaDurumu(taslak({ sorun: 'x', cevap: '  ' }))?.iddia).toBe(1);
  expect(masaDurumu(taslak({ sorun: 'x', cevap: 'x', yakin: 'x', katki: 'x' }))?.iddia).toBe(4);
});

it('counts what the last check misses: the checks of the desk and the boxes the student ticks', () => {
  const bos = masaDurumu(taslak({}))?.eksik ?? 0;
  const el = Object.fromEntries(Object.keys(tr.panel.kontrol.el).map((k) => [k, true]));
  const isaretli = taslak({});
  isaretli.calisma = { ...BOS_CALISMA, isaret: el };
  expect(bos - (masaDurumu(isaretli)?.eksik ?? 0)).toBe(Object.keys(el).length);
  expect(masaDurumu(isaretli)?.eksik).toBeGreaterThan(0);
});
