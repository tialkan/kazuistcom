import { describe, expect, it } from 'vitest';
import { enstituler, KURALLAR, LISTE } from '../../../../../../../content/kurum/index.ts';
import type { Universite } from '../../../../../../../content/kurum/tipler.ts';
import { GITMEYEN, ikiyeAyir, type PaketDegeri } from '../kurum-paketi.ts';

const { paket, sozler } = ikiyeAyir(LISTE, KURALLAR, enstituler);
const siz = (o: object, alanlar: readonly string[]) =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !alanlar.includes(k)));

/** Puts a cell together again from both pieces. */
const birlestir = (h: object): object => {
  if ('degerler' in h)
    return {
      ...h,
      degerler: (h.degerler as PaketDegeri[]).map(({ soz, dayanakSayisi, ...d }) => {
        expect(sozler[soz]?.dayanaklar?.length ?? 0).toBe(dayanakSayisi ?? 0);
        return { ...d, ...sozler[soz] };
      }),
    };
  const { soz } = h as { soz?: number };
  const kalan = siz(h, ['soz', 'bakilan']);
  return soz === undefined ? kalan : { ...kalan, ...sozler[soz] };
};
/** A cell of the data without what is left out on purpose. */
const beklenen = (h: Record<string, unknown>) => ({
  ...siz(h, GITMEYEN.hucre),
  ...(h.degerler
    ? {
        degerler: (h.degerler as { uygulanir: object | null }[]).map((d) => ({
          ...d,
          uygulanir: d.uygulanir && siz(d.uygulanir, GITMEYEN.uygulanir),
        })),
      }
    : {}),
});

describe('the two pieces of the rules', () => {
  it('hold every university of the data, and together every cell of it', () => {
    expect(Object.keys(paket.KURALLAR)).toEqual(Object.keys(KURALLAR));
    for (const [id, u] of Object.entries(KURALLAR)) {
      const p = paket.KURALLAR[id];
      if (!p) throw new Error(id);
      const { kaynaklar, alanlar, enstituler: e, ...bas } = p;
      expect(bas).toEqual(siz(u, ['kaynaklar', 'alanlar']));
      expect(kaynaklar).toEqual(u.kaynaklar.map((k) => siz(k, GITMEYEN.kaynak)));
      expect(e).toEqual(enstituler(u));
      expect(Object.keys(alanlar)).toEqual(Object.keys(u.alanlar));
      for (const [a, l] of Object.entries(u.alanlar))
        for (const [d, h] of Object.entries(l)) {
          const paketteki = (p.alanlar as Record<string, Record<string, object>>)[a]?.[d] ?? {};
          expect(birlestir(paketteki), `${id} ${a} ${d}`).toEqual(
            beklenen(h as unknown as Record<string, unknown>),
          );
        }
    }
  });
  it('part the quotations from the sentences', () => {
    const cumleler = JSON.stringify(paket);
    expect(cumleler).not.toContain('"alinti"');
    expect(cumleler).not.toContain('metinSha256');
    expect(cumleler.length).toBeLessThan(JSON.stringify(KURALLAR).length / 2);
  });
  it('let a field through that the data get later', () => {
    const [id, u] = Object.entries(KURALLAR)[0] ?? [];
    if (!id || !u) throw new Error('no data');
    const deger = { ozet: 'Kaydınızı yenileyin.', oncelikli: 2, alinti: 'Söz.', kaynak: 'k', madde: '1' };
    const h = { durum: 'var', degerler: [deger] };
    const yeni = { ...u, alanlar: { herYariyil: { yl: h, dr: h, drl: h } } } as unknown as Universite;
    const r = ikiyeAyir(LISTE, { [id]: yeni }, enstituler);
    const c = r.paket.KURALLAR[id]?.alanlar.herYariyil?.dr;
    expect(c).toMatchObject({ degerler: [{ ozet: deger.ozet, oncelikli: 2, soz: 1 }] });
    expect(r.sozler).toHaveLength(3);
  });
  it('name the sources of a cell without a value, for when the quotations do not come', () => {
    const hucreler = Object.values(paket.KURALLAR).flatMap((u) =>
      Object.values(u.alanlar).flatMap((l) => Object.values(l).map((h) => ({ u, h }))),
    );
    const sozlu = hucreler.filter(({ h }) => h.durum !== 'var' && 'soz' in h);
    expect(sozlu.length).toBeGreaterThan(0);
    for (const { u, h } of sozlu)
      expect(u.kaynaklar.some((k) => 'bakilan' in h && h.bakilan?.includes(k.id))).toBe(true);
  });
});
