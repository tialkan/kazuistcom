/**
 * Conditions in a sentence about a rule. Two readings with the same number can still differ in what they tell the
 * student, so the sentence shown is compared with both readings and with every quote it rests on.
 * acik.ts lists what is still open.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { TumAlan, Deger, Duzey, Universite } from '../../content/kurum/tipler.ts';
import { duz, sayiDeseni } from './alanlar.ts';

const kucuk = (s: string) => duz(s).toLocaleLowerCase('tr-TR').replaceAll('â', 'a');

const HER_YERDE: Record<string, RegExp> = {
  ortalama: /ortalama|g(?:a)?no(?!\p{L})/u,
  ilisik: /ilişi[ğk]/u,
  haric: /hariç|dışında(?! bir)|sayılmaz|dahil edilmez|katılmaz/u,
  // "Olmamak koşuluyla" only says that the number is a least one.
  sart: /(?<!olmamak )(?:şartıyla|koşuluyla|kaydıyla)/u,
  muaf: /muaf|uygulanmaz|aranmaz/u,
  uzatma: /uzat/u,
  izin: /etik kurul|kurum izni/u,
  basarisiz: /başarısız/u,
};
const YAYIN: Record<string, RegExp> = {
  'ilk-yazar': /(?:ilk|birinci|başlıca) (?:isim|yazar|ad)|ilk isim/u,
  danisman: /danışman/u,
  'tezle-ilgili':
    /tez(?:i|in|iniz|inizi|inizle|inizden|den|le|li)?(?: \p{L}+){0,2} (?:ilgili|ilişkili|üret|konu|kapsam)|tezden|tezinizden|tez konu|tez alan/u,
  adres: /adres|üniversite(?:nin|si|niz)?(?: \p{L}+)? ad/u,
  doi: /doi/u,
  dizin:
    /(?<!\p{L})(?:sc[iı]|ssc[iı]|a&?hc[iı]|esc[iı]|scopus|wos)|web of sc[iı]ence|tr.?dizin|ulakbim|indeks|endeks|q1/u,
  hakemli: /hakemli/u,
  kabul: /kabul/u,
};
export const DESENLER: Record<string, RegExp> = { ...HER_YERDE, ...YAYIN };

const SOZ: [number, RegExp][] = Array.from({ length: 30 }, (_, i) => [
  i + 1,
  new RegExp(sayiDeseni(i + 1), 'iu'),
]);
/** Averages ("2,50"), and in a reader's sentence also counts, as digits or as words. */
export function sayilar(s: string, sozle: boolean): string[] {
  const t = kucuk(s)
    // The scale is not a threshold: "3.00/4.00", "4,00 üzerinden 3,00", "4 üzerinden en az 3".
    .replace(/([1-4][.,]\d{1,2})\s*\/\s*4(?:[.,]0{1,2})?(?!\d)/gu, '$1')
    .replace(/4(?:[.,]0{1,2})? (?:tam puan )?üzerinden (?:en az )?([1-4])(?![\d.,])/gu, '$1,00')
    .replace(/(?<![\d.,])4[.,]00?(?!\d)/gu, ' ')
    .replace(/\d+\/\d+(?:-\p{L}+)?|\d{1,2}[./]\d{1,2}[./]\d{4}|\d{4}-\d{4}|\d{4}/gu, ' ');
  const ondalik = [...t.matchAll(/(?<![\d.,])([1-4])[.,](\d{1,2})(?!\d)/g)].map(
    (m) => `${m[1]},${(m[2] ?? '').padEnd(2, '0')}`,
  );
  const kalan = t.replace(/\d+[.,]\d+/g, ' ');
  // "Bir" is also the article, and a small number inside a longer one is not a number of its own.
  const tam = sozle ? SOZ.filter(([n, d]) => n > 1 && d.test(kalan)).map(([n]) => String(n)) : [];
  return [...new Set([...ondalik, ...tam])];
}

export function kosullar(alan: TumAlan, s: string): string[] {
  const t = kucuk(s);
  return Object.entries(alan === 'yayinSarti' ? DESENLER : HER_YERDE)
    .filter(([, d]) => d.test(t))
    .map(([ad]) => ad);
}

export interface Dayanak {
  kaynak: string;
  madde: string;
  alinti: string;
}
/** The sentence shown for one record, written after both readings. */
export interface Ozet {
  ozet: string;
  sonuc?: Deger['sonuc'];
  ortalama?: number;
  dayanaklar?: Dayanak[];
  /** Conditions of the rule that do not fit in the sentence, each a short phrase of its own. */
  kosullar?: string[];
  /** Condition or number that is in a reading or a quote but not in the sentence, and why. */
  gerekce?: Record<string, string>;
}
/** A source sentence about an average or a dismissal: the cells that carry it, or why none does. */
export interface Tarama {
  kaynak: string;
  ozu: string;
  bas: string;
  hucre?: string[];
  disi?: string;
}
export interface OzetDosyasi {
  /** Records only one reading has, by their key: where the student is told, or why not. */
  tek: Record<string, string>;
  kayitlar: Record<string, Ozet | string>;
  /** For a cell without a rule: what is certain all the same, e.g. a dismissal. Added to its reason. */
  ekler?: Record<string, { neden: string; dayanaklar: Dayanak[] }>;
  tarama: Tarama[];
  /** A quote stops before an alternative or an exception of the same paragraph: why the sentence is right without it. */
  kesik?: { alan: TumAlan; bas: string; neden: string }[];
}
export interface Aday {
  alan: TumAlan;
  duzey: Duzey;
  /** Every reading of this record: sentence, quote and audience. */
  okunan: { ozet: string; alinti: string; uygulanir?: string | null }[];
}

export const ortalamaYaz = (n: number) => n.toFixed(2).replace('.', ',');

/** Whom a rule is for: the years in it, and which side of them. */
const donem = (kime: string): string[] => [
  ...[...kime.matchAll(/(?<!\d)(?:19|20)\d\d(?!\d)/g)].map((m) => `kime-${m[0]}`),
  ...(/önce/u.test(kucuk(kime)) ? ['kime-once'] : []),
  ...(/sonra|itibaren/u.test(kucuk(kime)) ? ['kime-sonra'] : []),
];

/** What the readings and the quotes say and the sentence does not. */
export function eksikler(aday: Aday, o: Ozet, kime: string): string[] {
  const gosterilen = [o.ozet, ...(o.kosullar ?? []), kime].join(' ');
  const var_ = new Set([
    ...kosullar(aday.alan, gosterilen),
    ...sayilar(gosterilen, true),
    ...donem(gosterilen),
  ]);
  const istenen = new Set<string>();
  for (const k of aday.okunan) {
    for (const x of donem(k.uygulanir ?? '')) istenen.add(x);
    for (const x of [...kosullar(aday.alan, k.ozet), ...sayilar(k.ozet, true)]) istenen.add(x);
    for (const x of [...kosullar(aday.alan, k.alinti), ...sayilar(k.alinti, false)]) istenen.add(x);
  }
  for (const d of o.dayanaklar ?? [])
    for (const x of [...kosullar(aday.alan, d.alinti), ...sayilar(d.alinti, false)]) istenen.add(x);
  return [...istenen].filter((x) => !var_.has(x) && !((o.gerekce?.[x]?.trim().length ?? 0) >= 10)).sort();
}

const ozu = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 12);
export interface Cumle {
  ozu: string;
  cumle: string;
  ortalama: string[];
  ilisik: boolean;
}
/**
 * Pieces of a source that name an average with its number, or a dismissal. A list opened by "the student is dismissed
 * in these cases:" gives one piece per item, and a number keeps the word "average" of the sentence it stands in.
 */
export function onemliCumleler(metin: string): Cumle[] {
  const sonuc = new Map<string, Cumle>();
  let liste = false;
  for (const tam of duz(metin).split(/(?<=\.)\s+(?=[(\p{L}\d“"])/u)) {
    const ortalamali = /ortalama|gno(?!\p{L})|gano(?!\p{L})/u.test(kucuk(tam));
    for (const cumle of tam.split(/(?<=[;:])\s+|\s+(?=[a-zçğıöşü]\)\s)/u)) {
      if (/^(?:\(\d+\)|MADDE|\p{Lu}+ BÖLÜM|GEÇİCİ|\p{Lu}[^.]{0,80} MADDE \d)/u.test(cumle)) liste = false;
      const t = kucuk(cumle);
      const bulunan = ortalamali || /not/u.test(t) ? sayilar(cumle, false) : [];
      // A longer row of numbers is the table of letter grades.
      const ortalama = bulunan.length < 5 ? bulunan : [];
      const ilisik = liste || /ilişki\p{L}* kes|ilişi(?:ğ|k(?:ler\p{L}*)? k)|kay(?:dı|ıtları) silin/u.test(t);
      if (/ilişi[ğk][^:]*:$/u.test(t)) liste = true;
      if (ortalama.length > 0 || ilisik) sonuc.set(ozu(cumle), { ozu: ozu(cumle), cumle, ortalama, ilisik });
    }
  }
  return [...sonuc.values()];
}

/** Every such sentence has to be accounted for, and a cell named there has to carry what the sentence says. */
export function taramaHatalari(
  u: Universite,
  tarama: Tarama[],
  metin: (id: string) => string | null,
): string[] {
  const hatalar: string[] = [];
  for (const k of u.kaynaklar) {
    const m = metin(k.id);
    if (m === null) continue;
    const kayitlar = new Map(tarama.filter((t) => t.kaynak === k.id).map((t) => [t.ozu, t]));
    for (const c of onemliCumleler(m)) {
      const t = kayitlar.get(c.ozu);
      kayitlar.delete(c.ozu);
      const yer = `${k.id} "${c.cumle.slice(0, 90)}"`;
      if (!t || (!t.hucre?.length && (t.disi?.trim().length ?? 0) < 5)) {
        hatalar.push(`${yer}: not accounted for`);
        continue;
      }
      for (const h of t.hucre ?? []) {
        const [a, d] = h.split('.') as [TumAlan, Duzey];
        const hucre = u.alanlar[a]?.[d];
        if ((hucre?.durum === 'belirsiz' || hucre?.durum === 'okunmadi') && hucre.dayanaklar) {
          if (c.ilisik && !/ilişi[ğk]/u.test(hucre.neden))
            hatalar.push(`${yer}: ${h} does not mention the dismissal`);
          continue;
        }
        const degerler = hucre?.durum === 'var' ? hucre.degerler : [];
        if (
          c.ilisik &&
          !degerler.some((x) =>
            /ilişiğiniz (?:\p{L}+ )?kesil/u.test([x.ozet, ...(x.kosullar ?? [])].join(' ')),
          )
        )
          hatalar.push(`${yer}: ${h} does not say that the student is dismissed`);
        if (
          c.ortalama.length > 0 &&
          !degerler.some((x) => x.ortalama && c.ortalama.includes(ortalamaYaz(x.ortalama)))
        )
          hatalar.push(`${yer}: ${h} does not give the average ${c.ortalama.join(', ')}`);
      }
    }
    for (const t of kayitlar.values()) hatalar.push(`${k.id} "${t.bas}": no such sentence in the source`);
  }
  return hatalar;
}

/** Key of a record in ozetler/<id>.json; a second record with the same article gets " #2". */
export function anahtarlar(
  alan: TumAlan,
  duzey: Duzey,
  kayitlar: { kaynak: string; madde: string }[],
): string[] {
  const say = new Map<string, number>();
  return kayitlar.map((k) => {
    const a = `${alan}.${duzey} ${k.kaynak} ${k.madde}`.trim();
    const n = (say.get(a) ?? 0) + 1;
    say.set(a, n);
    return n === 1 ? a : `${a} #${n}`;
  });
}

/** Follows "=key", which says that the record reads like another one. */
export function ozetBul(d: OzetDosyasi, anahtar: string): Ozet | null {
  const o = d.kayitlar[anahtar];
  const hedef = typeof o === 'string' ? d.kayitlar[o.replace(/^=/, '')] : o;
  return hedef && typeof hedef !== 'string' ? hedef : null;
}

const yol = (s: string) => fileURLToPath(new URL(s, import.meta.url));
export const ozetDosyasi = (id: string): OzetDosyasi =>
  JSON.parse(readFileSync(yol(`./ozetler/${id}.json`), 'utf8')) as OzetDosyasi;

/** Whole numbers the student reads, as digits or words: not articles, not "the second defence", not parts of a longer one. */
export function okunanSayilar(s: string): number[] {
  let t = s
    .replace(/\d{1,2}\/\d{1,2}(?:-\p{L}+)?(?=[\s,;)]|$)|\d{1,2}[./]\d{1,2}[./]\d{4}|\d{4}-\d{4}|\dXX/gu, ' ')
    .replace(/\d+[.,]\d+/g, ' ')
    .replace(/ikinci (?=kez|savunma|sınav|danışman|bir )|ikincide|bu iki sınav/giu, ' ');
  const bulunan: number[] = [];
  for (let n = 300; n > 1; n--) {
    const d = new RegExp(sayiDeseni(n), 'giu');
    if (!d.test(t)) continue;
    bulunan.push(n);
    t = t.replace(d, ' ');
  }
  return bulunan;
}

/** What the added fields say has to be in the sentence and in a quote. That the quotes exist is checked in dogrula.ts. */
export function degerHatalari(v: Deger): string[] {
  const h: string[] = [];
  if (v.ozet.length > 220) h.push(`the sentence has ${v.ozet.length} characters, at most 220`);
  if ((v.kosullar?.length ?? 0) > 8) h.push('more than eight conditions');
  for (const k of v.kosullar ?? [])
    if (k.length > 160) h.push(`condition longer than 160: ${k.slice(0, 40)}`);
  const alintilar = [v.alinti, ...(v.dayanaklar ?? []).map((d) => d.alinti)];
  if (v.sonuc && !alintilar.some((a) => /ilişi[ğk]/iu.test(a)))
    h.push('no quote says that the student is dismissed');
  if (v.sonuc && !/ilişi[ğk]/u.test(v.ozet))
    h.push('the sentence does not say that the student is dismissed');
  if (!v.sonuc && /ilişiğiniz kesilir/u.test(v.ozet))
    h.push('the sentence speaks of dismissal but sonuc is not set');
  const alintidaki = alintilar.flatMap((a) => sayilar(a, false));
  if (v.ortalama && !alintidaki.includes(ortalamaYaz(v.ortalama))) h.push('the average is not in a quote');
  const ozetteki = sayilar([v.ozet, ...(v.kosullar ?? [])].join(' '), false);
  const cumledeki = sayilar(v.ozet, false);
  if (v.ortalama && !cumledeki.includes(ortalamaYaz(v.ortalama)))
    h.push('the average is not in the sentence');
  for (const n of ozetteki) if (!alintidaki.includes(n)) h.push(`${n} is in the sentence but in no quote`);
  const metinler = [...alintilar, v.uygulanir?.alinti ?? '', v.uygulanir?.kime ?? '']
    .join(' ')
    .replace(/dördü(?=\s)/gu, 'dört');
  for (const cumle of [v.ozet, ...(v.kosullar ?? [])])
    for (const n of okunanSayilar(cumle))
      if (!new RegExp(sayiDeseni(n), 'iu').test(duz(metinler))) h.push(`${n} is in no quote: ${cumle}`);
  return h;
}
