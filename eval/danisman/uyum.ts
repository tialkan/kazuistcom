/**
 * İki okurun (ya da yargıcın ve ortak kararın) uyumu: yüzde uyum, Cohen kappa, Krippendorff alfa (sınıflı veri).
 *
 *   node eval/danisman/uyum.ts eval/danisman/etiket/A-<koşu>.json eval/danisman/etiket/B-<koşu>.json
 *
 * Eşikler esikler.json'dadır. Eksik etiket ya da hesaplanamayan kappa "ölçülmedi" yazılır ve geçmez.
 */
import { esikler, OLCUTLER, oku, type Etiketler } from './ortak.ts';

export type Deger = number | boolean;
type Cift = readonly [Deger, Deger];

export const yuzdeUyum = (c: readonly Cift[]): number | null =>
  c.length ? c.filter(([a, b]) => a === b).length / c.length : null;

/** Null when both readers used one and the same value everywhere: chance agreement is 1 and kappa is 0/0. */
export function kappa(c: readonly Cift[]): number | null {
  const po = yuzdeUyum(c);
  if (po === null) return null;
  const degerler = new Set(c.flat());
  let pe = 0;
  for (const d of degerler)
    pe += (c.filter(([a]) => a === d).length / c.length) * (c.filter(([, b]) => b === d).length / c.length);
  return pe === 1 ? null : (po - pe) / (1 - pe);
}

/** Nominal alpha over units with any number of readers; a missing label is null. Null when there is no variation. */
export function alfa(birimler: readonly (readonly (Deger | null)[])[]): number | null {
  const n: Map<Deger, number> = new Map();
  let toplam = 0;
  let gozlenen = 0;
  for (const b of birimler) {
    const v = b.filter((x): x is Deger => x !== null);
    if (v.length < 2) continue;
    toplam += v.length;
    for (const x of v) {
      n.set(x, (n.get(x) ?? 0) + 1);
      gozlenen += v.filter((y) => y !== x).length / (v.length - 1);
    }
  }
  let beklenen = 0;
  for (const [a, x] of n) for (const [b, y] of n) if (a !== b) beklenen += x * y;
  return beklenen ? 1 - (toplam - 1) * (gozlenen / beklenen) : null;
}

export interface Satir {
  olcut: string;
  n: number;
  eksik: number;
  yuzde: number | null;
  kappa: number | null;
  alfa: number | null;
  durum: 'geçti' | 'geçmedi' | 'ölçülmedi';
}

/** One row per dimension. Every comment that either file knows counts; one missing label leaves the row unmeasured. */
export function karsilastir(a: Etiketler, b: Etiketler): Satir[] {
  if (a.yanit !== b.yanit) throw new Error('İki dosya aynı koşunun etiketi değil.');
  const no = (y: { ornek: string; kosu: number; yorum: number }) => `${y.ornek}/${y.kosu}/${y.yorum}`;
  const bir = new Map(a.yorumlar.map((y) => [no(y), y]));
  const iki = new Map(b.yorumlar.map((y) => [no(y), y]));
  const hepsi = [...new Set([...bir.keys(), ...iki.keys()])];
  return ([...OLCUTLER, 'disBilgi', 'kusur'] as const).map((olcut) => {
    const birimler = hepsi.map((k) => [bir.get(k)?.[olcut] ?? null, iki.get(k)?.[olcut] ?? null] as const);
    const tam = birimler.filter((x): x is Cift => x[0] !== null && x[1] !== null);
    const eksik = birimler.length - tam.length;
    const y = yuzdeUyum(tam);
    const k = kappa(tam);
    const durum =
      eksik || y === null || k === null
        ? 'ölçülmedi'
        : y >= esikler.uyum.yuzde && k >= esikler.uyum.kappa
          ? 'geçti'
          : 'geçmedi';
    return { olcut, n: tam.length, eksik, yuzde: y, kappa: k, alfa: alfa(birimler), durum };
  });
}

if (import.meta.main) {
  const [a, b] = process.argv.slice(2);
  if (!a || !b) {
    console.error('Kullanım: node eval/danisman/uyum.ts <birinci etiket dosyası> <ikinci etiket dosyası>');
    process.exit(2);
  }
  const satirlar = karsilastir(oku<Etiketler>(a), oku<Etiketler>(b));
  const s = (x: number | null) => (x === null ? 'hesaplanamadı' : x.toFixed(3));
  console.log(`Eşik: yüzde uyum ≥ ${esikler.uyum.yuzde}, kappa ≥ ${esikler.uyum.kappa}\n`);
  console.log(
    '| Ölçüt | Çift | Eksik | Yüzde uyum | Kappa | Alfa (yardımcı) | Durum |\n|---|---|---|---|---|---|---|',
  );
  for (const x of satirlar)
    console.log(
      `| ${x.olcut} | ${x.n} | ${x.eksik} | ${s(x.yuzde)} | ${s(x.kappa)} | ${s(x.alfa)} | ${x.durum} |`,
    );
  process.exit(satirlar.every((x) => x.durum === 'geçti') ? 0 : 1);
}
