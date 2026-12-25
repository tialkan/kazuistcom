/** Against Node's own Web Locks and BroadcastChannel, one "tab" per sekmeKilidi. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sekmeKilidi, type KilitCevresi, type SekmeKilidi } from '../sekme.ts';

const acik: SekmeKilidi[] = [];
afterEach(() => void acik.splice(0).forEach((k) => k.kapat()));

let no = 0;
const yeniAd = () => `kazu-sekme-testi-${++no}`;
function tab(ad: string, birak = async () => true, cevre: Partial<KilitCevresi> = {}) {
  const olay = { birak: vi.fn(birak), kaybedildi: vi.fn() };
  const k = sekmeKilidi(ad, olay, {
    kilitler: navigator.locks,
    kanal: new BroadcastChannel(ad),
    bekle: 300,
    ...cevre,
  });
  acik.push(k);
  return { k, olay };
}

describe('one writing tab', () => {
  it('gives the draft to one tab, and hands it over only after that tab saved', async () => {
    const ad = yeniAd();
    const sira: string[] = [];
    const a = tab(ad, async () => {
      sira.push('a kaydetti');
      return true;
    });
    const b = tab(ad);
    expect(await a.k.dene()).toBe(true);
    expect(await b.k.dene()).toBe(false);
    expect(await b.k.devral()).toBe('tamam');
    sira.push('b aldı');
    expect(sira).toEqual(['a kaydetti', 'b aldı']);
    expect([a.k.sahip(), b.k.sahip()]).toEqual([false, true]);
    expect(a.olay.kaybedildi).not.toHaveBeenCalled();
  });

  it('keeps the draft in a tab that could not save', async () => {
    const ad = yeniAd();
    const a = tab(ad, async () => false);
    const b = tab(ad);
    await a.k.dene();
    expect(await b.k.devral()).toBe('kaydedemedi');
    expect([a.k.sahip(), b.k.sahip()]).toEqual([true, false]);
  });

  it('takes it from a silent tab only when told to, and that tab hears it', async () => {
    const ad = yeniAd();
    const a = tab(ad, async () => true, { kanal: null });
    const b = tab(ad);
    await a.k.dene();
    expect(await b.k.devral()).toBe('yanit-yok');
    expect(a.k.sahip()).toBe(true);
    await b.k.zorla();
    await vi.waitFor(() => expect(a.olay.kaybedildi).toHaveBeenCalledTimes(1));
    expect([a.k.sahip(), b.k.sahip()]).toEqual([false, true]);
  });

  it('runs a task only while nobody writes', async () => {
    const ad = yeniAd();
    const a = tab(ad);
    const b = tab(ad);
    const is = vi.fn(async () => {});
    expect(await b.k.bosken(is)).toBe(true);
    await a.k.dene();
    expect(await b.k.bosken(is)).toBe(false);
    expect(is).toHaveBeenCalledTimes(1);
  });

  it('without Web Locks every tab counts as the writer', async () => {
    const ad = yeniAd();
    const a = tab(ad, undefined, { kilitler: undefined });
    const b = tab(ad, undefined, { kilitler: undefined });
    expect(await a.k.dene()).toBe(true);
    expect(await b.k.dene()).toBe(true);
    expect(await b.k.devral()).toBe('tamam');
  });
});
