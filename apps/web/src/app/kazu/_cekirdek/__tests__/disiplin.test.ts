import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import { disiplinCoz, DISIPLINLER, hukukDisi } from '../disiplin.ts';
import { GOREVLER, sistemMetni, SISTEM, type GorevId } from '../istem.ts';
import { hazirla, KARAKTER_SINIRI, sistemi } from '../yorum.ts';

const GOREV = Object.keys(GOREVLER) as GorevId[];
const HUKUK = /karar|kanun|mahkeme|mevzuat|içtihat|yasa/iu;

describe('field of study (docs/uzmanlik/tez-danismani.md, criterion 8)', () => {
  it('has a name and at least three questions for each of the six fields', () => {
    expect(Object.keys(tr.disiplin.sorular).sort()).toEqual([...DISIPLINLER].sort());
    expect(DISIPLINLER).toHaveLength(6);
    for (const d of DISIPLINLER) {
      expect(tr.disiplin.ad[d]).toBeTruthy();
      const s = Object.values(tr.disiplin.sorular[d]);
      expect(s.length).toBeGreaterThanOrEqual(3);
      for (const x of s) expect(x).toContain('?');
    }
  });

  it('asks nobody outside law about a judgment or a statute', () => {
    for (const d of DISIPLINLER.filter(hukukDisi))
      expect(Object.values(tr.disiplin.sorular[d]).join(' '), d).not.toMatch(HUKUK);
    for (const x of [tr.panel.rakip, tr.panel.alansiz, tr.panel.hukukDisi, tr.kural.sorularRakip])
      expect(JSON.stringify({ ...x, sakli: '' })).not.toMatch(HUKUK);
  });

  it('knows only the fixed list', () => {
    for (const x of [undefined, null, '', 'Hukuk', 3, {}]) expect(disiplinCoz(x)).toBeNull();
    expect(hukukDisi(null)).toBe(false);
    expect(hukukDisi('hukuk')).toBe(false);
  });
});

describe('variants of the instruction', () => {
  it('changes nothing when level and field are unknown, so the measured prompt stays the same', () => {
    for (const g of GOREV) {
      expect(sistemMetni(g)).toBe(`${SISTEM}\n\nBu adım:\n${GOREVLER[g]}`);
      expect(sistemMetni(g, false, {})).toBe(sistemMetni(g));
    }
  });

  it('holds a master’s thesis to a smaller contribution and gives no verdict on a doctoral one', () => {
    expect(sistemMetni('konu', false, { duzey: 'yl' })).toContain('Bilime yenilik getirmesini isteme');
    expect(sistemMetni('konu', false, { duzey: 'dr' })).toContain('hüküm verme');
    expect(sistemMetni('oneri', false, { duzey: 'yl' })).toContain('komite önünde savunulmaz');
    expect(sistemMetni('oneri', false, { duzey: 'dr' })).not.toContain('savunulmaz');
    expect(sistemMetni('yeterlik', false, { duzey: 'dr' })).toBe(sistemMetni('yeterlik'));
  });

  it('asks for a rival explanation outside law and never offers one', () => {
    const s = sistemMetni('vaka', false, { hukukDisi: true });
    expect(s).toContain('Rakip açıklamayı sen üretme');
    expect(s).not.toContain(GOREVLER.vaka);
    for (const g of GOREV)
      for (const duzey of ['yl', 'dr'] as const)
        expect((sistemMetni(g, true, { duzey, hukukDisi: true }).length + KARAKTER_SINIRI) / 3).toBeLessThan(
          6_000,
        );
  });

  it('does not bring up "yes or no" at all: the model repeated it to the student either way', () => {
    for (const g of GOREV) expect(sistemMetni(g, true)).not.toMatch(/evet|hayır/iu);
  });

  it('says that a filled footnote needs no filling', () => {
    expect(sistemMetni('bolum2', true)).toContain('doldurulmasını isteme');
  });

  it('goes along with the request it was prepared for', async () => {
    const alan = [
      { ad: 'itiraz', etiket: 'İtiraz', metin: 'Örneklem küçük olduğu için sonuç rastlantı olabilir.' },
    ];
    const h = await hazirla('vaka', alan, 'Tez', { hukukDisi: true });
    expect(sistemi(h)).toBe(sistemMetni('vaka', false, { hukukDisi: true }));
    expect(await hazirla('vaka', alan, 'Tez')).not.toHaveProperty('dal');
  });
});
