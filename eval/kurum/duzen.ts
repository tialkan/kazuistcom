/**
 * Order of the conditions a student reads. ozetler/<id>.json says what is written; this only says where it stands:
 * duzen/<id>.json gives each sentence its weight, and moves the duties of every semester to a cell of their own.
 * No sentence is reworded here. duzen/birlesen.json lists the ones left out because another says the same.
 */
import { readFileSync } from 'node:fs';
import type {
  TumAlan,
  Dayanak,
  Deger,
  Duzey,
  Hucre,
  Uygulanir,
  Universite,
} from '../../content/kurum/tipler.ts';
import { DUZEYLER, duz } from './alanlar.ts';

export const KONULAR = ['kayit', 'devam', 'not', 'sinav', 'tebligat'] as const;
export type Konu = (typeof KONULAR)[number];
/** a: missing it ends the enrolment or costs a right. b: a date, an application, a document. c: the rest. */
export type Sinif = 'a' | 'b' | 'c';
interface AlintiYeri {
  kaynak: string;
  madde: string;
  bas: string;
}
export interface Cumle {
  cumle: string;
  sinif: Sinif;
  /** The sentence is not clear alone: it stays right behind the first of these that the record has. */
  ardindan?: string[];
  /** Speaks of "this period" or "these courses" of `ozet`: stays right behind it, whatever its weight. */
  ozeteBagli?: true;
  /** A duty of every semester, whatever the stage: leaves its cell for herYariyil. */
  herYariyil?: {
    konu: Konu;
    alintilar: AlintiYeri[];
    /** Quotes the old cell still needs. */ ortak: AlintiYeri[];
  };
}
export interface Birlesen {
  cumle: string;
  alan: TumAlan;
  /** What says the same in that cell: other sentences, or the sentence above the conditions. */
  yerine: string[] | 'ozet';
  neden: string;
}
export type Birlesenler = Record<string, Birlesen[]>;
/**
 * Records with more than three conditions in front. `sayi` is how many stand there, `ilk` how many of them are of the
 * first weight; the others lean on one of those and cannot be parted from it.
 */
export interface CokOnde {
  kayit: string;
  sayi: number;
  ilk: number;
}
export type CokOncelikli = Record<string, CokOnde[]>;

/** A sentence whose wording is new or changed since the third audit (commit 2228691e); `eski` is empty for a new one. */
export interface Degisen {
  universite: string;
  alan: TumAlan;
  duzey: Duzey[];
  eski: string[];
  yeni: string;
  kimDuzeltti: string;
}

const oku = <T>(ad: string) =>
  JSON.parse(readFileSync(new URL(`./duzen/${ad}.json`, import.meta.url), 'utf8')) as T;
export const duzenDosyasi = (id: string) => oku<Cumle[]>(id);
export const birlesenler = () => oku<Birlesenler>('birlesen');
export const cokOncelikliler = () => oku<CokOncelikli>('cok-oncelikli');

/** A sentence that names a loss and still stands behind the first ones, with the reason. */
export interface Arkada {
  universite: string;
  cumle: string;
  neden: string;
}
export const arkadakiler = () => oku<Arkada[]>('arkada');
export const degisenler = () => oku<Degisen[]>('degisen');

/** A cell without a value explains itself in one text. */
export const nedenCumleleri = (s: string): string[] => s.split(/(?<=\.)\s+(?=\p{Lu})/u);
const DURUMSUZ = (h: Hucre): h is Extract<Hucre, { neden: string }> =>
  h.durum === 'belirsiz' || h.durum === 'okunmadi';

const ayni = (q: Dayanak, y: AlintiYeri) =>
  q.kaynak === y.kaynak && q.madde === y.madde && duz(q.alinti).startsWith(duz(y.bas));
const tekil = (ds: Dayanak[]) => [
  ...new Map(ds.map((d) => [`${d.kaynak}|${d.madde}|${d.alinti}`, d])).values(),
];

const ILISIK = /[iİ]lişiğiniz (?:\p{L}+ )?kesil|[kK]aydınız silinir/u;

/** Sentences in the order of their weight, and how many from the start are of the first. */
function sirala(
  cumleler: string[],
  bul: (s: string) => Cumle | undefined,
  ozet?: string,
): { liste: string[]; onde: number } {
  const zincir = new Map<string, string[]>(cumleler.map((c) => [c, [c]]));
  const kok = new Map<string, string>(cumleler.map((c) => [c, c]));
  for (const c of cumleler) {
    const once = bul(c)?.ardindan?.find((x) => cumleler.includes(x) && x !== c);
    if (!once) continue;
    const [hedef, eski] = [kok.get(once) ?? once, kok.get(c) ?? c];
    if (hedef === eski) continue;
    const tasinan = zincir.get(eski) ?? [];
    zincir.get(hedef)?.push(...tasinan);
    for (const x of tasinan) kok.set(x, hedef);
    zincir.delete(eski);
  }
  const s = (c: string) => bul(c)?.sinif ?? 'c';
  const gruplar = [...zincir.values()].map((g) => ({
    g,
    // Leans on the sentence above: either marked so, or that one is what it has to follow.
    ozetle: g.some((c) => bul(c)?.ozeteBagli ?? (ozet && bul(c)?.ardindan?.includes(ozet))) ? 0 : 1,
    sinif: g.map(s).sort()[0] ?? 'c',
    // Among the first ones, those that name the end of the enrolment lead.
    ilisik: g.some((c) => s(c) === 'a' && ILISIK.test(c)) ? 0 : 1,
    // A group that ends with something lighter closes the first part, so that fewer sentences stand in front.
    acik: s(g.at(-1) ?? '') === 'a' ? 0 : 1,
  }));
  gruplar.sort(
    (x, y) =>
      x.ozetle - y.ozetle ||
      x.sinif.localeCompare(y.sinif) ||
      (x.sinif === 'a' ? x.ilisik - y.ilisik || x.acik - y.acik : 0),
  );
  const liste = gruplar.flatMap((x) => x.g);
  return { liste, onde: liste.findLastIndex((c) => s(c) === 'a') + 1 };
}

interface Tasinan {
  cumle: Cumle;
  alintilar: Dayanak[];
  kimin: Pick<Deger, 'katman' | 'birimler'> & { uygulanir: Uygulanir | null };
}

function herYariyil(
  tasinan: Tasinan[],
  birlesen: Birlesen[],
  bul: (s: string) => Cumle | undefined,
): Deger[] {
  const eskiMi = (t: Tasinan) => t.alintilar.some((q) => q.kaynak.includes('-eski-'));
  const kume = (t: Tasinan) => JSON.stringify([t.kimin, eskiMi(t)]);
  // Said to everybody somewhere: not said again to some of them.
  const herkese = new Set(
    tasinan.filter((t) => !t.kimin.uygulanir && !t.kimin.birimler).map((t) => t.cumle.cumle),
  );
  const kumeler = new Map<string, Tasinan[]>();
  for (const t of tasinan) {
    if ((t.kimin.uygulanir ?? t.kimin.birimler) && herkese.has(t.cumle.cumle)) continue;
    kumeler.set(kume(t), [...(kumeler.get(kume(t)) ?? []), t]);
  }
  return [...kumeler.values()].flatMap((hepsi) => {
    const kalkan = (t: Tasinan) =>
      birlesen.find(
        (b) =>
          b.alan === 'herYariyil' &&
          b.cumle === t.cumle.cumle &&
          b.yerine !== 'ozet' &&
          b.yerine.some((y) => hepsi.some((x) => x.cumle.cumle === y)),
      );
    const alintisi = new Map<string, Dayanak[]>();
    for (const t of hepsi) {
      const b = kalkan(t);
      const hedef =
        b && b.yerine !== 'ozet' ? b.yerine.find((y) => hepsi.some((x) => x.cumle.cumle === y)) : undefined;
      const c = hedef ?? t.cumle.cumle;
      alintisi.set(c, [...(alintisi.get(c) ?? []), ...t.alintilar]);
    }
    const konular = KONULAR.map((k) => [...alintisi.keys()].filter((c) => bul(c)?.herYariyil?.konu === k));
    // A subject without a quote cannot stand as a record; its sentences join the first one.
    const dayanaksiz = konular.filter((l) => !l.some((c) => alintisi.get(c)?.length)).flat();
    return konular
      .filter((l) => l.some((c) => alintisi.get(c)?.length))
      .map((l, i): Deger => {
        const { liste } = sirala([...l, ...(i === 0 ? dayanaksiz : [])], bul);
        const ozet = liste.find((c) => alintisi.get(c)?.length) ?? '';
        const kosullar = sirala(
          liste.filter((c) => c !== ozet),
          bul,
          ozet,
        );
        const [asil, ...diger] = tekil([ozet, ...kosullar.liste].flatMap((c) => alintisi.get(c) ?? []));
        if (!asil) throw new Error(`no quote for "${ozet}"`);
        const kimin = hepsi[0]?.kimin ?? { katman: 'universite', birimler: null, uygulanir: null };
        return {
          katman: kimin.katman,
          birimler: kimin.birimler,
          ozet,
          ...(kosullar.liste.length ? { kosullar: kosullar.liste, oncelikli: kosullar.onde } : {}),
          ...(ILISIK.test(ozet) ? { sonuc: 'ilisik-kesilir' as const } : {}),
          sayi: null,
          birim: null,
          kod: null,
          yok: null,
          uygulanir: kimin.uygulanir,
          kaynak: asil.kaynak,
          madde: asil.madde,
          alinti: asil.alinti,
          ...(diger.length ? { dayanaklar: diger } : {}),
        };
      });
  });
}

/** `hatalar` names every sentence without a place and every entry that matches nothing. */
export function duzenle(
  u: Universite,
  duzen: Cumle[],
  birlesen: Birlesen[],
): { u: Universite; hatalar: string[] } {
  const hatalar = new Set<string>();
  const bilinen = new Map(duzen.map((c) => [c.cumle, c]));
  const bul = (s: string) => bilinen.get(s);
  const gorulen = new Set<string>();
  const kullanilan = new Set<Birlesen>();
  const alanlar = structuredClone(u.alanlar);
  const yariyil = {} as Record<Duzey, Hucre>;
  for (const d of DUZEYLER) {
    const tasinan: Tasinan[] = [];
    const ayir = (yer: string, cumleler: string[], alintilar: Dayanak[], kimin: Tasinan['kimin']) => {
      const giden = new Set<Dayanak>();
      const kalan = cumleler.filter((s) => {
        const c = bul(s);
        gorulen.add(s);
        if (!c) hatalar.add(`${yer}: no weight for "${s}"`);
        if (!c?.herYariyil) return true;
        const kendi = alintilar.filter((q) => c.herYariyil?.alintilar.some((y) => ayni(q, y)));
        if (kendi.length === 0 && c.herYariyil.alintilar.length > 0)
          hatalar.add(`${yer}: no quote of "${s}"`);
        for (const q of kendi) if (!c.herYariyil.ortak.some((y) => ayni(q, y))) giden.add(q);
        tasinan.push({ cumle: c, alintilar: kendi, kimin });
        return false;
      });
      return { kalan, giden };
    };
    for (const [a, x] of Object.entries(alanlar) as [TumAlan, Record<Duzey, Hucre>][]) {
      const h = x[d];
      const yer = `${u.id} ${a}.${d}`;
      if (DURUMSUZ(h)) {
        const { kalan, giden } = ayir(yer, nedenCumleleri(h.neden), h.dayanaklar ?? [], {
          katman: 'universite',
          birimler: null,
          uygulanir: null,
        });
        h.neden = kalan.join(' ');
        const ds = h.dayanaklar?.filter((q) => !giden.has(q));
        if (ds?.length) h.dayanaklar = ds;
        else delete h.dayanaklar;
      }
      if (h.durum !== 'var') continue;
      h.degerler = h.degerler.map((v) => {
        const { dayanaklar, kosullar, alinti, ...on } = v;
        const asil = { kaynak: v.kaynak, madde: v.madde, alinti };
        const { kalan, giden } = ayir(yer, kosullar ?? [], [asil, ...(dayanaklar ?? [])], {
          katman: v.katman,
          birimler: v.birimler,
          uygulanir: v.uygulanir,
        });
        const tek = kalan.filter((c) => {
          const b = birlesen.find(
            (y) =>
              y.alan === a &&
              y.cumle === c &&
              (y.yerine === 'ozet' || y.yerine.some((z) => z !== c && kalan.includes(z))),
          );
          if (b) kullanilan.add(b);
          return !b;
        });
        const { liste, onde } = sirala(tek, bul, v.ozet);
        const ds = dayanaklar?.filter((q) => !giden.has(q));
        const { ozet, ...son } = on;
        return {
          katman: son.katman,
          birimler: son.birimler,
          ozet,
          ...(liste.length ? { kosullar: liste, oncelikli: onde } : {}),
          ...son,
          alinti,
          ...(ds?.length ? { dayanaklar: ds } : {}),
        };
      });
    }
    for (const b of birlesen)
      if (b.alan === 'herYariyil' && tasinan.some((t) => t.cumle.cumle === b.cumle)) kullanilan.add(b);
    const degerler = herYariyil(tasinan, birlesen, bul);
    yariyil[d] = degerler.length
      ? { durum: 'var', degerler }
      : { durum: 'metinde-yok', bakilan: u.kaynaklar.map((k) => k.id) };
  }
  for (const c of duzen) if (!gorulen.has(c.cumle)) hatalar.add(`${u.id}: no such sentence: "${c.cumle}"`);
  for (const b of birlesen) if (!kullanilan.has(b)) hatalar.add(`${u.id}: nothing left out: "${b.cumle}"`);
  return { u: { ...u, alanlar: { ...alanlar, herYariyil: yariyil } }, hatalar: [...hatalar] };
}

/** Every sentence of a university at a level, the ones above the conditions and the explanations included. */
export const cumleler = (u: Universite, d: Duzey): Set<string> =>
  new Set(Object.values(u.alanlar).flatMap((x) => hucreCumleleri(x[d])));
export function hucreCumleleri(h: Hucre): string[] {
  if (h.durum === 'var') return h.degerler.flatMap((v) => [v.ozet, ...(v.kosullar ?? [])]);
  return DURUMSUZ(h) ? nedenCumleleri(h.neden) : [];
}

/** Records with more than three conditions in front. */
export const cokOncelikliBul = (u: Universite, duzen: Cumle[]): CokOnde[] => {
  const ilkler = new Set(duzen.flatMap((c) => (c.sinif === 'a' ? [c.cumle] : [])));
  return (Object.entries(u.alanlar) as [TumAlan, Record<Duzey, Hucre>][]).flatMap(([a, x]) =>
    DUZEYLER.flatMap((d) => {
      const h = x[d];
      return h.durum === 'var'
        ? h.degerler
            .filter((v) => (v.oncelikli ?? 0) > 3)
            .map((v) => ({
              kayit: `${a}.${d} ${v.kaynak} ${v.madde}`,
              sayi: v.oncelikli ?? 0,
              ilk: (v.kosullar ?? []).slice(0, v.oncelikli).filter((c) => ilkler.has(c)).length,
            }))
        : [];
    }),
  );
};

/** The enrolment ends, a right or a period is lost, an exam is closed, a mark falls, a course of the jury has to be passed: such a condition stands in front. */
const KAYIP = [
  /[iİ]lişiğiniz (?:\p{L}+ )?kesil|[kK]ayd(?:ınız|ı) silin|dersleriniz silinir/u,
  /haklarından (?:da )?yararlanama|haklarınızı kullanama|hakkınızı (?:kaybe|yitir)|yeni hak verilmez|kaybedersiniz/u,
  /sınav\p{L}* (?:da )?(?:giremez|alınmaz)|savunamaz|geçersiz sayılır|iptal edilir|kaydınız yenilenmez/u,
  /(?:FF|U|N \(girmedi\)|harf) (?:olur|olarak işlenir|notuna (?:dönüşür|çevrilir))|sıfır sayılır|tümünden sorumlu|devamsız kalırsanız/u,
  /(?:yaptırmazsanız|bu sırada|sağlamadan) .*sürenizden sayılır/u,
  /iş günü içinde mazeretinizi|[Mm]azeret belgenizi/u,
  /^Sınavı geçseniz.* (?:başarmak|geçmek) zorundasınız/u,
];
export function agirlikHatalari(id: string, u: Universite, arkada: Arkada[]): string[] {
  const h = new Set<string>();
  const nedenli = new Set(
    arkada.filter((a) => a.universite === id && a.neden.length > 20).map((a) => a.cumle),
  );
  const gorulen = new Set<string>();
  for (const [a, x] of Object.entries(u.alanlar))
    for (const hucre of Object.values(x))
      for (const v of hucre.durum === 'var' ? hucre.degerler : [])
        for (const c of (v.kosullar ?? []).slice(v.oncelikli ?? 0)) {
          if (!KAYIP.some((k) => k.test(c))) continue;
          gorulen.add(c);
          if (!nedenli.has(c)) h.add(`${id} ${a}: a loss stands behind: ${c}`);
        }
  for (const c of nedenli) if (!gorulen.has(c)) h.add(`${id}: listed and not behind: ${c}`);
  return [...h];
}
