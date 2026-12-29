/**
 * Builds content/kurum/<id>.json from two independent readings. A record is written only when both readings have it
 * with the same number, code and audience; the rest goes to ayrismalar.json. Run: node eval/kurum/birlestir.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Alan, Deger, Duzey, Eksik, Hucre, Kaynak, Universite } from '../../content/kurum/tipler.ts';
import { ALAN_ADLARI, ALANLAR, DUZEYLER, yokla } from './alanlar.ts';

export interface Kayit {
  sayi: number | null;
  sayilar?: number[];
  kod?: string | null;
  birim?: string;
  ozet: string;
  kaynak: string;
  madde: string;
  alinti: string;
  uygulanir?: string | null;
  uygulanirAlinti?: string | null;
  uygulanirMadde?: string | null;
}
type Okuma = Record<Alan, Record<Duzey, Kayit[] | string>>;
export interface Ayrisma {
  universite: string;
  alan: Alan;
  duzey: Duzey;
  okuma: 'a' | 'b' | 'ikisi';
  ne: string;
}
type Kunye = Omit<Universite, 'surum' | 'okumaTarihi' | 'alanlar'>;
interface Karar {
  /** Take the sentence and the quote from the second reading. */
  ikinci?: string;
  /** Do not write a value although the readings agree. */
  hucre?: Exclude<Hucre, { durum: 'var' | 'metinde-yok' }>;
  eksikler?: Eksik[];
  ozetler?: Record<string, string>;
}

const yol = (s: string) => fileURLToPath(new URL(s, import.meta.url));
const oku = <T>(s: string) => JSON.parse(readFileSync(yol(s), 'utf8')) as T;

const alanBirimi = (a: Alan, k: Kayit) => (k.birim ?? ALANLAR[a].birim) as Deger['birim'];
const anahtar = (a: Alan, k: Kayit) =>
  JSON.stringify([
    // For a coded field a number is only the reader's count of publications, so it is not compared. The seminar is
    // required by several articles of one regulation; which one a reader quotes does not matter.
    ALANLAR[a].kodlar && !ALANLAR[a].birim
      ? a === 'seminer'
        ? null
        : k.madde
      : [k.sayi, k.sayilar ?? null, k.sayi === null ? null : alanBirimi(a, k)],
    k.kod ?? null,
    !!k.uygulanir,
    a === 'seminer' || (ALANLAR[a].birim && k.sayi !== null) ? null : k.kaynak,
  ]);

const ENSTITU_BIRIM: Record<string, string[]> = {
  'ankara-yonetmelik 19/4': ['Nükleer Bilimler Enstitüsü', 'Adli Bilimler Enstitüsü'],
};

function deger(a: Alan, d: Duzey, k: Kayit, kaynaklar: Kaynak[], ozet?: string): Deger {
  const kaynak = kaynaklar.find((x) => x.id === k.kaynak);
  if (!kaynak) throw new Error(`unknown source ${k.kaynak}`);
  const birimler = ENSTITU_BIRIM[`${k.kaynak} ${k.madde}`] ?? kaynak.birimler;
  const sayisal = ALANLAR[a].birim !== null && k.sayi !== null;
  const birim = sayisal ? alanBirimi(a, k) : null;
  const yalnizBirim = !!birimler && /^Sosyal Bilimler Enstitüsü öğrencileri/.test(k.uygulanir ?? '');
  return {
    katman: birimler ? 'enstitu' : 'universite',
    birimler,
    ozet: ozet ?? k.ozet,
    sayi: sayisal ? k.sayi : null,
    ...(sayisal && k.sayilar ? { sayilar: k.sayilar } : {}),
    birim,
    kod: k.kod ?? null,
    yok: sayisal && k.kod !== 'en-erken' ? yokla(a, d, k.sayi ?? 0, birim) : null,
    uygulanir:
      k.uygulanir && !yalnizBirim
        ? {
            kime: k.uygulanir,
            ...(k.uygulanirMadde ? { madde: k.uygulanirMadde } : {}),
            ...(k.uygulanirAlinti ? { alinti: k.uygulanirAlinti } : {}),
          }
        : null,
    kaynak: k.kaynak,
    madde: k.madde,
    alinti: k.alinti.replace(/\s+/g, ' ').trim(),
  };
}

export function birlestir(): { universiteler: Universite[]; ayrismalar: Ayrisma[] } {
  const kararlar = oku<Record<string, Record<string, Karar>>>('./kararlar.json');
  const ayrismalar: Ayrisma[] = [];
  const universiteler = oku<Kunye[]>('./kunye.json').map((u): Universite => {
    const [A, B] = (['a', 'b'] as const).map((o) => oku<Okuma>(`./okumalar/${o}-${u.id}.json`)) as [
      Okuma,
      Okuma,
    ];
    const hucre = (a: Alan, d: Duzey): Hucre => {
      const [x, y] = [A[a][d], B[a][d]];
      const karar = kararlar[u.id]?.[`${a}.${d}`] ?? kararlar[u.id]?.[a];
      const yaz = (okuma: Ayrisma['okuma'], ne: string) =>
        ayrismalar.push({ universite: u.id, alan: a, duzey: d, okuma, ne });
      if (karar?.hucre) {
        yaz('ikisi', karar.hucre.neden);
        return karar.hucre;
      }
      if (typeof x === 'string' && x === y && x === 'metinde-yok')
        return { durum: 'metinde-yok', bakilan: u.kaynaklar.map((k) => k.id) };
      if (typeof x === 'string' || typeof y === 'string')
        throw new Error(`${u.id} ${a}.${d}: the readings disagree; add a decision to kararlar.json`);
      const [esas, diger] = karar?.ikinci ? [y, x] : [x, y];
      const kalan = diger.map((k) => anahtar(a, k));
      const degerler: Deger[] = [];
      for (const k of esas) {
        const i = kalan.indexOf(anahtar(a, k));
        if (i < 0 && !karar?.ikinci) yaz('a', `${k.kaynak} ${k.madde}: ${k.ozet}`);
        else {
          if (i >= 0) kalan[i] = '';
          degerler.push(deger(a, d, k, u.kaynaklar, karar?.ozetler?.[k.madde]));
        }
      }
      if (karar?.ikinci) yaz('ikisi', karar.ikinci);
      else
        diger.forEach((k, i) => {
          if (kalan[i]) yaz('b', `${k.kaynak} ${k.madde}: ${k.ozet}`);
        });
      if (degerler.length === 0) throw new Error(`${u.id} ${a}.${d}: nothing in common; add a decision`);
      return { durum: 'var', degerler, ...(karar?.eksikler ? { eksikler: karar.eksikler } : {}) };
    };
    return {
      surum: 1,
      ...u,
      okumaTarihi: '2026-12-30',
      alanlar: Object.fromEntries(
        ALAN_ADLARI.map((a) => [a, Object.fromEntries(DUZEYLER.map((d) => [d, hucre(a, d)]))]),
      ) as Universite['alanlar'],
    };
  });
  return { universiteler, ayrismalar };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { universiteler, ayrismalar } = birlestir();
  const yaz = (s: string, v: unknown) => writeFileSync(yol(s), `${JSON.stringify(v, null, 2)}\n`);
  for (const u of universiteler) yaz(`../../content/kurum/${u.id}.json`, u);
  yaz('./ayrismalar.json', ayrismalar);
  console.log(`${universiteler.length} universities, ${ayrismalar.length} divergences.`);
}
