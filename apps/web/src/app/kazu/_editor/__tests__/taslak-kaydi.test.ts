import { describe, expect, it, vi } from 'vitest';
import { ayriSakla, ESKI_ANAHTAR, yerelDeposu, type Depo } from '../depo.ts';
import { KUYRUK_ANAHTARI, taslakKaydi } from '../taslak-kaydi.ts';

const bellek = () => {
  const m = new Map<string, string>();
  const k = {
    m,
    dolu: false,
    getItem: (a: string) => m.get(a) ?? null,
    setItem: (a: string, v: string) => {
      if (k.dolu) throw new Error('QuotaExceededError');
      m.set(a, v);
    },
    removeItem: (a: string) => void m.delete(a),
  };
  return k;
};
/** IndexedDB stand-in: the same compare-and-write, apart from localStorage. */
function veritabani(degisik: (d: Depo) => Partial<Depo> = () => ({})) {
  const kutu = bellek();
  const d: Depo = { ...yerelDeposu(kutu), tur: 'idb' };
  return { kutu, depo: { ...d, ...degisik(d) } as Depo };
}
const sayfa = (depo: Depo, kutu = bellek(), eskiKaldi = vi.fn()) => ({
  kutu,
  eskiKaldi,
  t: taslakKaydi(async () => depo, kutu, eskiKaldi),
});

describe('draft store', () => {
  it('says saved only once the store has the text', async () => {
    const { depo } = veritabani();
    const a = sayfa(depo);
    await a.t.benimse();
    const soz = a.t.yaz({ metin: 'bir' });
    expect(a.t.bekliyor()).toBe(true);
    expect(await soz).toBe(true);
    expect(a.t.bekliyor()).toBe(false);
    expect((await depo.oku())?.veri).toContain('bir');
  });

  it('a page that fell behind writes nothing, keeps its own text and says so once', async () => {
    const { depo } = veritabani();
    const a = sayfa(depo);
    const b = sayfa(depo);
    await a.t.benimse();
    await a.t.yaz({ metin: 'ortak' });
    await b.t.benimse();
    await b.t.yaz({ metin: 'B yazdı' });
    expect(await a.t.yaz({ metin: 'A yazdı' })).toBe(false);
    expect(await a.t.yaz({ metin: 'A yine yazdı' })).toBe(false);
    expect(a.eskiKaldi).toHaveBeenCalledTimes(1);
    expect((await depo.oku())?.veri).toContain('B yazdı');
    expect((await a.t.ayrilanlar()).map((x) => [x.neden, x.veri.includes('A yazdı')])).toEqual([
      ['baska-sekme', true],
    ]);
  });

  it('journeys kept without IndexedDB stay journeys, beside the drafts and never among them', async () => {
    const depo = yerelDeposu(bellek());
    const a = sayfa(depo);
    expect(await a.t.ayir('{"baslik":"Taslak"}', 'degistirildi')).toBe(true);
    expect(await a.t.ayir('{"duzey":"yl"}', 'degistirildi', 'yolculuk')).toBe(true);
    expect(await ayriSakla(depo, '{"yarım', 'okunamadi', 'yolculuk')).toBe(true);
    // Kept once, however often it is asked for.
    expect(await ayriSakla(depo, '{"yarım', 'okunamadi', 'yolculuk')).toBe(true);
    expect((await a.t.ayrilanlar()).map((x) => x.veri)).toEqual(['{"baslik":"Taslak"}']);
    expect((await depo.ayrilanlar()).map((x) => [x.tur, x.neden])).toEqual([
      [undefined, 'degistirildi'],
      ['yolculuk', 'degistirildi'],
      ['yolculuk', 'okunamadi'],
    ]);
  });

  it('the copy of a closing page comes back, and is dropped once stored', async () => {
    let asili = false;
    const { depo } = veritabani((d) => ({
      yaz: (k, t) => (asili ? new Promise(() => {}) : d.yaz(k, t)),
    }));
    const a = sayfa(depo);
    await a.t.benimse();
    await a.t.yaz({ metin: 'once' });
    asili = true;
    void a.t.yaz({ metin: 'kapanırken' });
    a.t.acilKaydet();
    asili = false;
    const b = sayfa(depo, a.kutu);
    expect(await b.t.benimse()).toEqual({ metin: 'kapanırken' });
    expect(a.kutu.getItem(KUYRUK_ANAHTARI)).toBeNull();
    expect((await depo.oku())?.veri).toContain('kapanırken');
  });

  it('a closing page copy older than what another page stored is kept beside it, not over it', async () => {
    const { depo } = veritabani();
    const kutu = bellek();
    const a = sayfa(depo);
    await a.t.benimse();
    await a.t.yaz({ metin: 'yeni' });
    kutu.setItem(
      KUYRUK_ANAHTARI,
      JSON.stringify({ sira: 9, yazan: 'baska', veri: '{"metin":"yarım"}', taban: null }),
    );
    const b = sayfa(depo, kutu);
    expect(await b.t.benimse()).toEqual({ metin: 'yeni' });
    expect((await b.t.ayrilanlar()).map((x) => x.neden)).toEqual(['yarim-kayit']);
  });

  it('a full store: not saved, the old record stays and the new text waits beside it', async () => {
    let dolu = false;
    const { depo } = veritabani((d) => ({
      yaz: (k, t) => (dolu ? Promise.resolve('dolu' as const) : d.yaz(k, t)),
    }));
    const a = sayfa(depo);
    await a.t.benimse();
    await a.t.yaz({ metin: 'once' });
    dolu = true;
    expect(await a.t.yaz({ metin: 'sığmayan' })).toBe(false);
    expect(a.t.bekliyor()).toBe(true);
    expect((await depo.oku())?.veri).toContain('once');
    expect(a.kutu.getItem(KUYRUK_ANAHTARI)).toContain('sığmayan');
  });

  it('moves the old localStorage draft only after reading it back', async () => {
    const eski = JSON.stringify({ tur: 'tez', metin: 'eski yer' });
    const kayip = veritabani(() => ({ yaz: async () => 'tamam' as const })); // says yes, stores nothing
    const a = sayfa(kayip.depo);
    a.kutu.setItem(ESKI_ANAHTAR, eski);
    expect(await a.t.benimse()).toEqual({ tur: 'tez', metin: 'eski yer' });
    expect(a.kutu.getItem(ESKI_ANAHTAR)).toBe(eski);

    const saglam = veritabani();
    const b = sayfa(saglam.depo);
    b.kutu.setItem(ESKI_ANAHTAR, eski);
    await b.t.benimse();
    expect(b.kutu.getItem(ESKI_ANAHTAR)).toBeNull();
    expect((await saglam.depo.oku())?.veri).toBe(eski);
  });

  it('keeps the old entry when the side copy of it cannot be read back', async () => {
    const eski = JSON.stringify({ metin: 'eski sürümün yazdığı' });
    const { depo } = veritabani(() => ({ ayir: async () => true })); // says yes, stores nothing
    const a = sayfa(depo);
    await a.t.benimse();
    await a.t.yaz({ metin: 'şimdiki' });
    a.kutu.setItem(ESKI_ANAHTAR, eski);
    const b = sayfa(depo, a.kutu);
    await b.t.benimse();
    expect(b.kutu.getItem(ESKI_ANAHTAR)).toBe(eski);
  });

  it('keeps the account version in the same record as its text', async () => {
    const { depo } = veritabani();
    const a = sayfa(depo);
    await a.t.benimse();
    const bag = { id: 'b1', surum: 3, imza: 'x' };
    await a.t.yaz({ metin: 'bir' }, bag);
    const b = sayfa(depo);
    expect(await b.t.benimse()).toEqual({ metin: 'bir' });
    expect(b.t.bag).toEqual(bag);
    b.t.yeni();
    await b.t.yaz({ metin: 'başka taslak' });
    expect((await depo.oku())?.veri).not.toContain('b1');
  });

  it('a page that gave up the draft writes nothing more', async () => {
    const { depo } = veritabani();
    const a = sayfa(depo);
    await a.t.benimse();
    await a.t.yaz({ metin: 'son' });
    a.t.izinVer(false);
    expect(await a.t.yaz({ metin: 'geç kalan' })).toBe(false);
    a.t.acilKaydet();
    expect((await depo.oku())?.veri).toContain('son');
    expect(a.kutu.getItem(KUYRUK_ANAHTARI)).toBeNull();
  });
});
