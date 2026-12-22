import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kayitci, type KayitDurumu } from '../kayitci.ts';

describe('autosave of the draft', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const kur = (sonuc = true) => {
    const yaz = vi.fn(() => sonuc);
    const durumlar: KayitDurumu[] = [];
    return { yaz, durumlar, k: kayitci(yaz, (d) => durumlar.push(d), 800) };
  };

  it('saves while the user types without a pause', () => {
    const { yaz, k } = kur();
    for (let t = 0; t < 4000; t += 100) {
      k.degisti();
      vi.advanceTimersByTime(100);
    }
    expect(yaz.mock.calls.length).toBeGreaterThanOrEqual(4);
  });

  it('says "saved" only when the write succeeded', () => {
    const iyi = kur();
    iyi.k.degisti();
    expect(iyi.durumlar).toEqual(['bekliyor']);
    vi.advanceTimersByTime(800);
    expect(iyi.durumlar).toEqual(['bekliyor', 'kaydedildi']);
    const dolu = kur(false);
    dolu.k.degisti();
    vi.advanceTimersByTime(800);
    expect(dolu.durumlar.at(-1)).toBe('kaydedilemedi');
  });

  it('leaving the page saves the last change once, and nothing when all is saved', () => {
    const { yaz, k } = kur();
    k.simdi();
    expect(yaz).not.toHaveBeenCalled();
    k.degisti();
    k.simdi();
    vi.advanceTimersByTime(5000);
    expect(yaz).toHaveBeenCalledTimes(1);
  });
});
