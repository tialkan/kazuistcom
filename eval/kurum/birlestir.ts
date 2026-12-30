/**
 * Builds content/kurum/<id>.json from two independent readings. A record is written only when both readings have it
 * with the same number, code and audience; the rest goes to ayrismalar.json. Run: node eval/kurum/birlestir.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Alan, Deger, Duzey, Eksik, Hucre, Kaynak, Universite } from '../../content/kurum/tipler.ts';
import { anahtarlar, eksikler, ozetBul, ozetDosyasi, type Ozet, type OzetDosyasi } from './kosullar.ts';
import { birlesenler, cokOncelikliBul, duzenDosyasi, duzenle } from './duzen.ts';
import { ALAN_ADLARI, ALANLAR, DUZEYLER, KIYASSIZ, yokla } from './alanlar.ts';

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
  /** Take every record of the first reading; the text says why the readings do not really disagree. */
  birinci?: string;
  /** Do not write a value although the readings agree. */
  hucre?: Exclude<Hucre, { durum: 'var' | 'metinde-yok' }>;
  eksikler?: Eksik[];
}

const yol = (s: string) => fileURLToPath(new URL(s, import.meta.url));
const oku = <T>(s: string) => JSON.parse(readFileSync(yol(s), 'utf8')) as T;

/** The repealed text that still binds some students; the same number there is a different record. */
const ESKI = /-eski-/;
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
    ESKI.test(k.kaynak),
    a === 'seminer' || (ALANLAR[a].birim && k.sayi !== null) ? null : k.kaynak,
  ]);

/** Both readers write this when the text leaves the matter to the Senate or the institute. */
const DEVIR = 'devredildi:';
/** Course counts that include the seminar and thesis preparation; the national seven does not. */
const SEMINER_DAHIL = [
  'dersSayisi.yl gazi-degisiklik-2020-09-29',
  'dersSayisi.dr gazi-degisiklik-2020-09-29',
];
const ENSTITU_BIRIM: Record<string, string[]> = {
  'ankara-yonetmelik 19/4': ['Nükleer Bilimler Enstitüsü', 'Adli Bilimler Enstitüsü'],
  'marmara-yonetmelik 29/1': ['Fen Bilimleri Enstitüsü', 'Sağlık Bilimleri Enstitüsü'],
  'marmara-yonetmelik 29/2': [
    'Sosyal Bilimler Enstitüsü',
    'Eğitim Bilimleri Enstitüsü',
    'Avrupa Araştırmaları Enstitüsü',
    'İslam Ekonomisi ve Finansı Enstitüsü',
    'Bankacılık ve Sigortacılık Enstitüsü',
    'Orta Doğu ve İslam Ülkeleri Araştırmaları Enstitüsü',
    'Türkiyat Araştırmaları Enstitüsü',
  ],
  'ege-yonetmelik 23/8': ['Eğitim Bilimleri Enstitüsü'],
  'ege-yonetmelik 23/9': ['Sosyal Bilimler Enstitüsü'],
  'ege-yonetmelik 23/10': ['Fen Bilimleri Enstitüsü'],
  'ege-yonetmelik 23/11': ['Sağlık Bilimleri Enstitüsü'],
};

function deger(a: Alan, d: Duzey, k: Kayit, kaynaklar: Kaynak[]): Deger {
  const kaynak = kaynaklar.find((x) => x.id === k.kaynak);
  if (!kaynak) throw new Error(`unknown source ${k.kaynak}`);
  const birimler = ENSTITU_BIRIM[`${k.kaynak} ${k.madde}`] ?? kaynak.birimler;
  const sayisal = ALANLAR[a].birim !== null && k.sayi !== null;
  const birim = sayisal ? alanBirimi(a, k) : null;
  const kod = SEMINER_DAHIL.includes(`${a}.${d} ${k.kaynak}`) ? 'seminer-dahil' : (k.kod ?? null);
  const yalnizBirim = !!birimler && /^Sosyal Bilimler Enstitüsü öğrencileri/.test(k.uygulanir ?? '');
  return {
    katman: birimler ? 'enstitu' : 'universite',
    birimler,
    ozet: k.ozet,
    sayi: sayisal ? k.sayi : null,
    ...(sayisal && k.sayilar ? { sayilar: k.sayilar } : {}),
    birim,
    kod,
    yok: sayisal && !KIYASSIZ.includes(kod) ? yokla(a, d, k.sayi ?? 0, birim) : null,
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

/** Adds the sentence written after both readings; returns the conditions it still leaves out. */
function ozetle(v: Deger, o: Ozet | null, a: Alan, d: Duzey, okunan: Kayit[]): { v: Deger; acik: string[] } {
  if (!o) return { v, acik: ['no sentence in ozetler'] };
  const { ozet, alinti, ...kalan } = v;
  const yeni: Deger = {
    ...kalan,
    ozet: o.ozet || ozet,
    ...(o.kosullar?.length ? { kosullar: o.kosullar } : {}),
    ...(o.sonuc ? { sonuc: o.sonuc } : {}),
    ...(o.ortalama ? { ortalama: o.ortalama } : {}),
    alinti,
    ...(o.dayanaklar?.length ? { dayanaklar: o.dayanaklar } : {}),
  };
  return { v: yeni, acik: eksikler({ alan: a, duzey: d, okunan }, o, v.uygulanir?.kime ?? '') };
}

/** `sirasiz` is the same before duzen.ts puts the conditions in order. `acik` lists the records whose sentence drops a condition of a reading or a quote; nothing is written while it is not empty. */
export function birlestir(
  secim?: string[],
  ozetler: (id: string) => OzetDosyasi = ozetDosyasi,
): { universiteler: Universite[]; sirasiz: Universite[]; ayrismalar: Ayrisma[]; acik: string[] } {
  const acik: string[] = [];
  const kararlar = oku<Record<string, Record<string, Karar>>>('./kararlar.json');
  const ayrismalar: Ayrisma[] = [];
  const sirasiz = oku<Kunye[]>('./kunye.json')
    .filter((u) => !secim || secim.includes(u.id))
    .map((u): Universite => {
      const cumleler = ozetler(u.id);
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
        if (typeof x === 'string' && typeof y === 'string' && [x, y].every((s) => s.startsWith(DEVIR)))
          return {
            durum: 'okunmadi',
            neden: `Metin bu konuyu başka bir karara bırakıyor: ${x.slice(DEVIR.length).trim()}. O karar okunmadı; enstitünüze sorun.`,
          };
        const secim = karar?.ikinci ? y : karar?.birinci ? x : null;
        if (secim === null && (typeof x === 'string' || typeof y === 'string'))
          throw new Error(`${u.id} ${a}.${d}: the readings disagree; add a decision to kararlar.json`);
        if (typeof secim === 'string') throw new Error(`${u.id} ${a}.${d}: the chosen reading has no record`);
        const esas = secim ?? (x as Kayit[]);
        const oteki = karar?.ikinci ? x : y;
        const diger = typeof oteki === 'string' ? [] : oteki;
        const gerekce = karar?.ikinci ?? karar?.birinci;
        const kalan = diger.map((k) => anahtar(a, k));
        const degerler: Deger[] = [];
        // A record without a partner is not shown; what it says must not disappear without a decision either.
        const tekBasina = (okuma: 'a' | 'b', k: Kayit) => {
          yaz(okuma, `${k.kaynak} ${k.madde}: ${k.ozet}`);
          const ad = `${okuma} ${a}.${d} ${k.kaynak} ${k.madde}`.trim();
          if ((cumleler.tek[ad]?.trim().length ?? 0) < 10) acik.push(`${u.id} | tek "${ad}": ${k.ozet}`);
        };
        const okunanlar: Kayit[][] = [];
        for (const k of esas) {
          const i = kalan.indexOf(anahtar(a, k));
          if (i < 0 && !gerekce) tekBasina('a', k);
          else {
            // Without a partner every record of the other reading on the same regulation is compared with it.
            const es = diger[i];
            okunanlar.push([k, ...(es ? [es] : diger.filter((x) => x.kaynak === k.kaynak))]);
            if (i >= 0) kalan[i] = '';
            degerler.push(deger(a, d, k, u.kaynaklar));
          }
        }
        if (gerekce) yaz('ikisi', gerekce);
        diger.forEach((k, i) => {
          if (kalan[i]) tekBasina(karar?.ikinci ? 'a' : 'b', k);
        });
        if (degerler.length === 0) throw new Error(`${u.id} ${a}.${d}: nothing in common; add a decision`);
        anahtarlar(a, d, degerler).forEach((anahtar, i) => {
          const v = degerler[i];
          if (!v) return;
          const s = ozetle(v, ozetBul(cumleler, anahtar), a, d, okunanlar[i] ?? []);
          degerler[i] = s.v;
          if (s.acik.length > 0) acik.push(`${u.id} | ${anahtar}: ${s.acik.join(', ')}`);
        });
        // The text in force for most students today comes first.
        degerler.sort((p, q) => Number(ESKI.test(q.kaynak)) - Number(ESKI.test(p.kaynak)));
        return { durum: 'var', degerler, ...(karar?.eksikler ? { eksikler: karar.eksikler } : {}) };
      };
      const ekle = (h: Hucre, ad: string): Hucre => {
        const ek = cumleler.ekler?.[ad];
        return ek && (h.durum === 'belirsiz' || h.durum === 'okunmadi')
          ? { ...h, neden: `${h.neden} ${ek.neden}`, dayanaklar: ek.dayanaklar }
          : h;
      };
      return {
        surum: 1,
        ...u,
        okumaTarihi: '2026-12-30',
        alanlar: Object.fromEntries(
          ALAN_ADLARI.map((a) => [
            a,
            Object.fromEntries(DUZEYLER.map((d) => [d, ekle(hucre(a, d), `${a}.${d}`)])),
          ]),
        ) as Universite['alanlar'],
      };
    });
  const birlesen = birlesenler();
  const universiteler = sirasiz.map((u) => {
    const s = duzenle(u, duzenDosyasi(u.id), birlesen[u.id] ?? []);
    acik.push(...s.hatalar);
    return s.u;
  });
  return { universiteler, sirasiz, ayrismalar, acik };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { universiteler, ayrismalar, acik } = birlestir();
  if (acik.length > 0) {
    console.error(`The sentence drops a condition:\n${acik.join('\n')}`);
    process.exit(1);
  }
  const yaz = (s: string, v: unknown) => writeFileSync(yol(s), `${JSON.stringify(v, null, 2)}\n`);
  for (const u of universiteler) yaz(`../../content/kurum/${u.id}.json`, u);
  yaz('./ayrismalar.json', ayrismalar);
  yaz(
    './duzen/cok-oncelikli.json',
    Object.fromEntries(
      universiteler
        .map((u) => [u.id, cokOncelikliBul(u, duzenDosyasi(u.id))] as const)
        .filter(([, l]) => l.length > 0),
    ),
  );
  console.log(`${universiteler.length} universities, ${ayrismalar.length} divergences.`);
}
