/**
 * The stages of the journey as screens with one question each. A screen groups jobs and fields that exist already
 * (kazu.json, yol.asama), so what was written before the screens existed is found on one of them; yol-sorusu.test.ts holds
 * that for every programme, source and method. Pure functions, no browser.
 */
import { eslemeBosu } from './esleme.ts';
import {
  gorunenAsamalar,
  insanlaDeney,
  isAcik,
  IZIN_HEPSI,
  izinBekliyor,
  izinEksik,
  izinGerekir,
  juriDurumu,
  duzeltmeBasladi,
  konuBelli,
  ONAMLAR,
  veriKaynaklari,
  yayinaDayali,
  yontemi,
  type AsamaId,
  type Yolculuk,
  type Yontem,
} from './yolculuk.ts';

export const EN_COK_SORU = 5;

export interface Soru {
  id: string;
  /** The group of its text in `yol.soru.ekran`: the stage, or the stage as a student of published texts sees it. */
  metin: string;
  /** Fields of the stage on this screen. */
  alanlar: readonly string[];
  /** Fields that may stay empty; they stand closed. */
  istege: readonly string[];
  /** Jobs that are done by writing, with the fields that have to be filled. */
  yazinca: Readonly<Record<string, readonly string[]>>;
  /** Jobs done elsewhere, which the student ticks. */
  elle: readonly string[];
  /** Where the job is done, when it is not here. */
  git?: 'masa' | 'duzeltme';
}
type Tanim = Partial<Omit<Soru, 'id' | 'metin'>>;

const bos = { alanlar: [], istege: [], yazinca: {}, elle: [] };
const kume = (metin: string, t: Record<string, Tanim>): Soru[] =>
  Object.entries(t).map(([id, x]) => ({ ...bos, ...x, id, metin }));

/** The two questions about the method; which of them is asked depends on the method. */
const YONTEM_ALANI: Record<string, readonly Yontem[]> = {
  arac: ['nicel', 'karma'],
  yaklasim: ['nitel', 'karma'],
};
const yazili = (y: Yolculuk, id: AsamaId, k: string) => !!(y.alanlar[`${id}.${k}`] ?? '').trim();
/** The fields this student sees. One that was filled stays, whatever the method is now. */
export function gorunenAlanlar(id: AsamaId, alanlar: readonly string[], y: Yolculuk): string[] {
  // Asked of a student with a topic; one without has no summary to write.
  if (id === 'danisman') return alanlar.filter((k) => k !== 'ozet' || konuBelli(y) || yazili(y, id, k));
  if (id === 'sonrasi') return juriDurumu(y) === 'kabul' ? [...alanlar] : [];
  if (id !== 'oneri') return [...alanlar];
  const m = yontemi(y);
  return alanlar.filter((k) => {
    const kime = YONTEM_ALANI[k];
    return !kime || (m !== null && kime.includes(m)) || (k === 'arac' && insanlaDeney(y)) || yazili(y, id, k);
  });
}

/**
 * Never given to "Kazu'ya sor", and the page says so beside each. The instruction for the topic calls more than one
 * question a flaw, and none of the instructions was measured with these fields (eval/danisman).
 */
export const YALNIZ_CIHAZDA: ReadonlySet<string> = new Set([
  'konu.alt',
  'konu.dayanak',
  'oneri.arac',
  'oneri.yaklasim',
  'oneri.esleme',
  'veri.bulgu',
  'veri.yorum',
]);
export const gonderilir = (id: AsamaId, k: string): boolean =>
  !YALNIZ_CIHAZDA.has(`${id}.${k.split('.')[0] ?? k}`);

/**
 * With a permission the first use of the approved instrument is real data: the plan, the storage and the consent come
 * before it. Without one a small trial comes first, and the plan rests on it.
 */
function veriSorulari(y: Yolculuk): Soru[] {
  const deneme = { deneme: { alanlar: ['deneme'], yazinca: { '1': ['deneme'] } } };
  const cozum = { cozum: { alanlar: ['cozum'], yazinca: { '2': ['cozum'] } } };
  const saklama = {
    saklama: {
      alanlar: ['saklama'],
      yazinca: { '3': ['saklama'] },
      elle: veriKaynaklari(y).includes('insan') ? ['onam'] : [],
    },
  };
  return kume('veri', {
    ...(izinGerekir(y) ? { ...cozum, ...saklama, ...deneme } : { ...deneme, ...cozum, ...saklama }),
    ulasilan: { alanlar: ['ulasilan'], istege: ['bulgu', 'yorum'], elle: ['4'] },
    sapma: { alanlar: ['sapma'], yazinca: { '5': ['sapma'] } },
  });
}

/** The questions of a stage, in order; at most `EN_COK_SORU`. */
export function sorular(id: AsamaId, y: Yolculuk): Soru[] {
  const yl = y.duzey === 'yl';
  switch (id) {
    case 'danisman':
      return kume(id, {
        ...(konuBelli(y)
          ? { ozet: { alanlar: ['ozet'], istege: ['ilgi'], yazinca: { '1': ['ozet'] } } }
          : { ilgi: { alanlar: ['ilgi'], yazinca: { '1': ['ilgi'] } } }),
        hocalar: { elle: ['2'] },
        gorusme: { elle: ['3'] },
        tercih: { elle: ['4'] },
      });
    case 'konu': {
      const gozlem = { gozlem: { alanlar: ['gozlem'], yazinca: { '1': ['gozlem'] } } };
      const soru = { soru: { alanlar: ['soru'], istege: ['alt'], yazinca: { '2': ['soru'] } } };
      return kume(id, {
        ...(konuBelli(y) ? { ...soru, ...gozlem } : { ...gozlem, ...soru }),
        yakin: { alanlar: ['yakin', 'fark'], yazinca: { '3': ['yakin'], '4': ['fark'] } },
        kaynak: { alanlar: ['kaynak', 'sinir'], yazinca: { '5': ['sinir'] } },
        onay: { elle: ['6'] },
      });
    }
    case 'dersler':
      return kume(id, {
        odev: { elle: ['1'] },
        not: { elle: ['2'] },
        yontem: { elle: ['3'] },
        kredi: { elle: ['4'] },
      });
    case 'yeterlik':
      return kume(id, {
        hazirlik: { elle: ['1', '2'] },
        cevap: { alanlar: ['soru', 'cevap'], elle: ['3'] },
        emin: { alanlar: ['emin'] },
        hazir: { elle: ['4', '5'] },
      });
    case 'oneri': {
      const ek = gorunenAlanlar(id, Object.keys(YONTEM_ALANI), y);
      return kume(id, {
        amac: { alanlar: ['amac', 'onem'] },
        yontem: { alanlar: ['yontem'] },
        ...(ek.length ? { [ek.length > 1 ? 'karma' : (ek[0] ?? '')]: { alanlar: ek } } : {}),
        plan: { alanlar: ['plan', 'risk'] },
        ver: { elle: yl ? ['y1', 'y2', 'y3', 'y4', 'y5'] : ['1', '2', '3', '4', '5', '6'] },
      });
    }
    case 'izinler': {
      if (!izinGerekir(y))
        return kume(id, {
          kaynak: {},
          // Published texts finish the stage with that one mark.
          ...(veriKaynaklari(y).length && !yayinaDayali(y) ? { sor: { elle: [IZIN_SORULDU] } } : {}),
        });
      return kume(id, {
        kaynak: {},
        kim: { alanlar: ['kim'], yazinca: { '1': ['kim'] }, elle: ['arac'] },
        kurul: {
          alanlar: ['kurul'],
          yazinca: { '2': ['kurul'] },
          elle: veriKaynaklari(y).includes('insan') ? ONAMLAR : [],
        },
        basvuru: { alanlar: ['basvuru', 'b'], yazinca: { '3': ['basvuru'], '4': ['b'] } },
        onay: {
          alanlar: ['onayTarihi', 'onaySayisi'],
          yazinca: { '5': ['onayTarihi', 'onaySayisi'] },
          elle: [IZIN_HEPSI],
        },
      });
    }
    case 'veri':
      if (yayinaDayali(y))
        return kume('veriYayin', {
          olcut: { alanlar: ['olcut'], yazinca: { y1: ['olcut'] } },
          cozum: { alanlar: ['cozum'], yazinca: { y2: ['cozum'] } },
          ulasilan: { alanlar: ['ulasilan'], istege: ['bulgu', 'yorum'], yazinca: { y3: ['ulasilan'] } },
        });
      return veriSorulari(y);
    case 'izleme':
      return kume(id, {
        yapilan: { alanlar: ['yapilan'] },
        sapma: { alanlar: ['sapma'] },
        gelecek: { alanlar: ['gelecek'] },
        ver: { elle: ['1', '2', '3', '4'], git: 'duzeltme' },
      });
    case 'yazim':
      return kume(id, {
        iddia: { elle: ['1'], git: 'masa' },
        taslak: { elle: ['2', '3'], git: 'masa' },
        danisman: { elle: ['4'], git: 'duzeltme' },
        son: { elle: ['5'], git: 'masa' },
      });
    case 'teslim':
      return kume(id, {
        kontrol: { elle: ['1'], git: 'masa' },
        bicim: { elle: ['2'] },
        kaynakca: { elle: ['3'] },
        beyan: { elle: ['4'] },
        sunum: { elle: ['5'] },
      });
    case 'savunma':
      return kume(id, {
        katki: { alanlar: ['katki', 'neden'] },
        yontem: { alanlar: ['yontem', 'orneklem'] },
        itiraz: { alanlar: ['itiraz', 'karsi'] },
        sonra: { alanlar: ['yeniden', 'sonra'] },
        prova: { elle: ['1', '2', '3', '4'] },
      });
    case 'sonrasi': {
      // What is left to do follows from the decision; without one, and after a rejection, it is the only question.
      const j = juriDurumu(y);
      return kume(id, {
        karar: {},
        ...(j === 'duzeltme' ? { duzeltme: { elle: ['1'], git: 'duzeltme' } } : {}),
        ...(j === 'kabul'
          ? { cilt: { elle: ['2'] }, makale: { alanlar: ['makale'], yazinca: { '3': ['makale'] } } }
          : {}),
      });
    }
  }
}
/**
 * Jobs done by writing whose text says no more than the question and the field on the same screen; the text of every other
 * one stands over its field.
 */
const AYNI_SOZ: ReadonlySet<string> = new Set([
  'danisman.1',
  'konu.1',
  'konu.2',
  'konu.5',
  'izinler.1',
  'izinler.3',
  'izinler.4',
  'veri.5',
  'sonrasi.3',
]);
export const ekrandakiIsler = (id: AsamaId, s: Soru): string[] =>
  Object.keys(s.yazinca).filter((n) => !AYNI_SOZ.has(`${id}.${n}`));

/** Not a job of the texts: the answer of a student whose source needs no certain permission. */
export const IZIN_SORULDU = 'sor';

/** Everything the screen asks for is written or ticked. A job ticked before the screens existed counts without a text. */
export function cevaplandi(id: AsamaId, s: Soru, y: Yolculuk): boolean {
  if (id === 'izinler' && s.id === 'kaynak') return veriKaynaklari(y).length > 0;
  if (id === 'sonrasi' && s.id === 'karar') {
    const j = juriDurumu(y);
    return j === 'kabul' || j === 'ret' || (j === 'duzeltme' && duzeltmeBasladi(y));
  }
  // A student who cannot find the date goes on; the map reminds of it.
  if (id === 'izinler' && s.id === 'onay') return !izinEksik(y);
  if (id === 'oneri' && s.id === 'yontem' && eslemeBosu(y)) return false;
  const dolu = (k: string) => yazili(y, id, k);
  const yazilan = Object.entries(s.yazinca);
  const ortulu = new Set(yazilan.flatMap(([, k]) => k));
  return (
    s.elle.every((n) => !isAcik(id, n, y)) &&
    yazilan.every(([n, k]) => y.isler[`${id}.${n}`] || k.every(dolu)) &&
    s.alanlar.every((k) => ortulu.has(k) || dolu(k))
  );
}
/** The prefix is no stage, so a decision that opens stages again (`geriDon`) leaves the list for the advisor alone. */
const sorAnahtari = (id: AsamaId, soru: string) => `sor.${id}.${soru}`;
const isaretle = (y: Yolculuk, k: string, acik: boolean): Yolculuk => {
  const kalan = Object.entries(y.isler).filter(([n]) => n !== k);
  return { ...y, isler: Object.fromEntries(acik ? [...kalan, [k, true as const]] : kalan) };
};
/** "I will ask my advisor": the question stays open and goes on the list. */
export const danismanaSor = (y: Yolculuk, id: AsamaId, soru: string, acik: boolean): Yolculuk =>
  isaretle(y, sorAnahtari(id, soru), acik);
const sorulacak = (y: Yolculuk, id: AsamaId, s: Soru) => !!y.isler[sorAnahtari(id, s.id)];
/** What the student wants to ask, in the order of the stages. An answered question leaves the list by itself. */
export const danismanaSorulacak = (y: Yolculuk): { asama: AsamaId; ekran: Soru }[] =>
  gorunenAsamalar(y).flatMap((a) =>
    sorular(a.id, y)
      .filter((s) => sorulacak(y, a.id, s) && !cevaplandi(a.id, s, y))
      .map((ekran) => ({ asama: a.id, ekran })),
  );

/** "Save": every key was stored as it was typed, so this only ticks what the answer finished. */
export function ekranKaydet(y: Yolculuk, id: AsamaId, s: Soru): Yolculuk {
  const biten = Object.entries(s.yazinca).filter(
    ([n, k]) => !y.isler[`${id}.${n}`] && k.every((x) => yazili(y, id, x)),
  );
  const yeni = biten.reduce((o, [n]) => isaretle(o, `${id}.${n}`, true), y);
  return sorulacak(yeni, id, s) && cevaplandi(id, s, yeni) ? danismanaSor(yeni, id, s.id, false) : yeni;
}

/**
 * Whose word a question waits for; everything else the student can do alone. Only where the text of the job names that
 * person or board. It says who is needed and changes nothing about what may be answered or sent.
 */
export type Kim = 'siz' | 'hoca' | 'danisman' | 'enstitu' | 'ikisi' | 'atama' | 'komite' | 'kurul' | 'juri';
const KIM: Readonly<Record<string, Exclude<Kim, 'siz'>>> = {
  'danisman/gorusme': 'hoca',
  'danisman/tercih': 'atama',
  'konu/onay': 'ikisi',
  'dersler/kredi': 'enstitu',
  'oneri/ver': 'komite',
  'izinler/sor': 'ikisi',
  'izinler/kurul': 'enstitu',
  'izinler/onay': 'kurul',
  'veri/ulasilan': 'danisman',
  'izleme/ver': 'komite',
  'yazim/danisman': 'danisman',
  'teslim/sunum': 'danisman',
  'sonrasi/karar': 'juri',
};
export function kimGerekir(id: AsamaId, s: Soru, y: Yolculuk): Kim {
  if (id === 'oneri' && s.id === 'ver' && y.duzey === 'yl') return 'ikisi';
  if (id === 'veri' && yayinaDayali(y)) return 'siz';
  return KIM[`${id}/${s.id}`] ?? 'siz';
}

/** While the permission is on its way the plan of the analysis can be written: it has to stand before the data does. */
export function beklerkenPlan(y: Yolculuk): Soru | null {
  if (!izinBekliyor(y) || y.tamam.veri) return null;
  return acikEkranlar('veri', y).find((s) => s.id === 'cozum') ?? null;
}

/** Work of the end is no way to fill the time before an answer comes. */
const BEKLERKEN_DISI: ReadonlySet<AsamaId> = new Set(['izleme', 'teslim', 'savunma', 'sonrasi']);
/**
 * An open question the student can answer alone while another one waits: in this stage first, then in the next ones.
 * Nothing about data while a permission is missing.
 */
export function beklerkenYap(
  y: Yolculuk,
  id: AsamaId,
  bekleyen: string,
): { asama: AsamaId; ekran: Soru } | null {
  const liste = gorunenAsamalar(y).map((a) => a.id);
  const sonra = liste.slice(liste.indexOf(id) + 1);
  for (const asama of [id, ...sonra]) {
    if (asama !== id && (y.tamam[asama] || BEKLERKEN_DISI.has(asama))) continue;
    if (asama === 'veri' && izinEksik(y)) continue;
    const ekran = acikEkranlar(asama, y).find(
      (s) =>
        !(asama === id && s.id === bekleyen) && !sorulacak(y, asama, s) && kimGerekir(asama, s, y) === 'siz',
    );
    if (ekran) return { asama, ekran };
  }
  return null;
}

export const acikEkranlar = (id: AsamaId, y: Yolculuk): Soru[] =>
  sorular(id, y).filter((s) => !cevaplandi(id, s, y));
/** Every open question of the stage is one for the advisor: the next job is the meeting. */
export function gorusmeSirasi(id: AsamaId, y: Yolculuk): boolean {
  const acik = acikEkranlar(id, y);
  return acik.length > 0 && acik.every((s) => sorulacak(y, id, s));
}
/** The question to go on with: one for the advisor comes after the others, and a finished stage ends at its last. */
export function siradakiEkran(id: AsamaId, y: Yolculuk): Soru {
  const acik = acikEkranlar(id, y);
  const s = acik.find((x) => !sorulacak(y, id, x)) ?? acik[0] ?? sorular(id, y).at(-1);
  if (!s) throw new Error(`no question in ${id}`);
  return s;
}
