import { expect, it } from 'vitest';
import { YOL_ANAHTARI } from '../kazu/_bilesen/yol-anahtari.ts';
import { ESKI_ANAHTAR, VT_ADI } from '../kazu/_editor/depo.ts';
import { KUYRUK_ANAHTARI } from '../kazu/_editor/taslak-kaydi.ts';
import { KONU_ANAHTARI } from '../kazu/konu/_cekirdek/konu.ts';
import { girisler, KONU, TASLAKLAR, VT, YOL } from './kayitli.ts';

it('looks for the records under the names /kazu writes them', () => {
  expect(YOL).toBe(YOL_ANAHTARI);
  expect([...TASLAKLAR]).toEqual([ESKI_ANAHTAR, KUYRUK_ANAHTARI]);
  expect(VT).toBe(VT_ADI);
  expect(KONU).toBe(KONU_ANAHTARI);
});

it('leads back to the journey, then to the draft, then to the candidates for a topic', () => {
  for (const [yol, taslak, konu, ilk, ikinci] of [
    [false, false, false, '/kazu/yol yol', '/kazu basla'],
    [false, false, true, '/kazu/konu devam', '/kazu/yol yol'],
    [false, true, false, '/kazu#devam devam', '/kazu/yol yol'],
    [false, true, true, '/kazu#devam devam', '/kazu/yol yol'],
    [true, false, false, '/kazu/yol devam', '/kazu basla'],
    [true, false, true, '/kazu/yol devam', '/kazu basla'],
    [true, true, false, '/kazu/yol devam', '/kazu basla'],
    [true, true, true, '/kazu/yol devam', '/kazu basla'],
  ] as const)
    expect(girisler({ yol, taslak, konu }).map((g) => `${g.href} ${g.yazi}`)).toEqual([ilk, ikinci]);
});
