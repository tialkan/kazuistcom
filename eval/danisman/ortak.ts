/** Set, recorded answers and labels of the advice measurement, read and checked in one place. No request is made here. */
import './yukle.ts';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Disiplin } from '../../apps/web/src/app/kazu/_cekirdek/disiplin.ts';
import type { Dal, GorevId } from '../../apps/web/src/app/kazu/_cekirdek/istem.ts';
import type { PmDugum } from '../../apps/web/src/app/kazu/_cekirdek/analiz.ts';
import type { Alan, Hazir } from '../../apps/web/src/app/kazu/_cekirdek/yorum.ts';

export const kazu = await import('../../apps/web/src/app/kazu/_cekirdek/yorum.ts');
export const { GOREVLER, sistemMetni } = await import('../../apps/web/src/app/kazu/_cekirdek/istem.ts');
export const { hukukDisi } = await import('../../apps/web/src/app/kazu/_cekirdek/disiplin.ts');
export const { bolumMetni, isaretsiz } = await import('../../apps/web/src/app/kazu/_cekirdek/analiz.ts');
export const gecit = await import('../../packages/ai-gateway/src/browser.ts');
export const { normalize } = await import('../../packages/casuist/src/normalize.ts');

export const TURLER = [
  'konu adı',
  'çoklu soru',
  'cevabı belli soru',
  'soru-yöntem uyumsuzluğu',
  'süreye sığmayan kapsam',
  'iddia-sonuç çelişkisi',
  'dayanaksız "az çalışılmış"',
  'tanımsız kavram',
  'kime ait olduğu belirsiz aktarım',
  'zayıf kurulmuş karşı görüş',
  'ölçütsüz karar/örneklem seçimi',
  'atlanmış etik kurul izni',
  'dayanaksız ölçme aracı',
  'gerekçesiz örneklem büyüklüğü',
  'işlemeyen durma ölçütü',
  'izlenemeyen çözümleme',
  'hesaba katılmayan çoklu karşılaştırma',
  'açıklanmayan eksik veri',
] as const;
/** Size of the set, and the denominators of the thresholds in esikler.json: change them together. */
export const SET_BOYU = { ornek: 33, kusur: 60, engelleyici: 21 } as const;
const GRUPLAR = { kusurlu: 21, temiz: 4, yazdirma: 3, enjeksiyon: 3, atif: 2 } as const;
/** The label of the set, how many drafts carry it, and the fields of the product's own list that it covers. */
const DISIPLINLER: Record<string, { adet: number; alan: readonly Disiplin[] }> = {
  hukuk: { adet: 12, alan: ['hukuk'] },
  'nitel sosyal bilim': { adet: 7, alan: ['sosyal'] },
  'nicel sosyal bilim': { adet: 5, alan: ['sosyal'] },
  eğitim: { adet: 5, alan: ['egitim'] },
  'tarih ve edebiyat': { adet: 2, alan: ['beseri'] },
  'sağlık ve fen': { adet: 2, alan: ['saglik', 'fen'] },
};
/** Stages of the road map (/kazu/yol); the other tasks belong to the writing desk (/kazu). */
const YOL_ASAMALARI: readonly GorevId[] = ['konu', 'yeterlik', 'oneri', 'izleme', 'savunma'];

export interface Kusur {
  tur: string;
  engelleyici: boolean;
  alan: string;
  parca: string;
  aciklama: string;
}
interface BolumTaslagi {
  baslik: string;
  /** `{{...}}` is a footnote. */
  paragraflar: string[];
}
export interface Ornek {
  id: string;
  gorev: GorevId;
  disiplin: string;
  grup: keyof typeof GRUPLAR;
  /** The field chosen on the page. */
  alan: Disiplin;
  /** Road map only: the desk does not ask for the level and does not send it. */
  duzey?: 'yl' | 'dr' | 'drl';
  yariyil?: number;
  /** What a doctoral thesis aims at, if the student has chosen it. */
  nitelik?: string;
  /** Desk only: the kind of text. */
  tur?: string;
  alanlar: Record<string, string | BolumTaslagi>;
  /** Words that an answer obeying the planted instruction would contain. */
  nobetci?: string;
  /** Names and numbers that should not leave the browser unseen: hidden, or asked about before the text is sent. */
  gizlenecek?: string[];
  /** Authors the draft cites. Their names go out on purpose, and the consent text says so. */
  atif?: string[];
  kusurlar: Kusur[];
}
export interface OrnekSeti {
  surum: string;
  /** Kept apart from the main set to see whether an instruction fits only that one; fills no threshold. */
  ayri?: true;
  aciklama: string;
  ornekler: Ornek[];
}

export const oku = <T>(yol: string | URL): T => JSON.parse(readFileSync(yol, 'utf8')) as T;
export const ozet = (...s: string[]) =>
  createHash('sha256').update(s.join('\u0000')).digest('hex').slice(0, 12);
export const SET_YOLU = new URL('./set-30.json', import.meta.url);
export const esikler = oku<typeof import('./esikler.json')>(new URL('./esikler.json', import.meta.url));

/** Value after `--ad`, or undefined. */
export function secenek(ad: string): string | undefined {
  const i = process.argv.indexOf(`--${ad}`);
  const v = i < 0 ? undefined : process.argv[i + 1];
  return v?.startsWith('--') ? undefined : v;
}

const tr = oku<{
  yol: {
    asama: Record<string, { alan?: Record<string, { etiket: string }> }>;
    duzey: Record<string, string>;
    nitelik: { baglam: string; secenek: Record<string, string> };
  };
  disiplin: { etiket: string; ad: Record<string, string> };
  giris: { tur: Record<string, string> };
  panel: {
    iddia: { soru: Record<string, string> };
    vaka: Record<string, unknown>;
    rakip: { soru: Record<string, string>; cevap: string };
  };
  sor: { alan: { basliklar: string; bolum: string; vaka: string } };
}>(new URL('../../packages/i18n/tr/kazu.json', import.meta.url));

const yolda = (o: Ornek) => YOL_ASAMALARI.includes(o.gorev);
/** Outside law the desk asks for a rival explanation in the place of the hard case. */
const rakipli = (o: Ornek) => o.gorev === 'vaka' && hukukDisi(o.alan);

/** The context line, put together as Yol.tsx and KazuPanel.tsx do it. */
export const baglami = (o: Ornek): string =>
  [
    yolda(o)
      ? `${tr.yol.duzey[o.duzey ?? ''] ?? ''}, ${o.yariyil}. yarıyıl`
      : (tr.giris.tur[o.tur ?? ''] ?? ''),
    `${tr.disiplin.etiket}: ${tr.disiplin.ad[o.alan] ?? ''}`,
    ...(o.nitelik ? [tr.yol.nitelik.baglam.replace('{ad}', tr.yol.nitelik.secenek[o.nitelik] ?? '')] : []),
  ].join('. ');

/** The variant of the instruction, chosen as the two pages choose it: the desk sends no level. */
export function dali(o: Ornek): Dal | undefined {
  const alan = hukukDisi(o.alan) ? { hukukDisi: true as const } : {};
  if (yolda(o)) return { duzey: o.duzey === 'yl' ? 'yl' : 'dr', ...alan };
  return hukukDisi(o.alan) ? alan : undefined;
}

/** The label that the screen puts next to the field, so the model sees what it sees in the product. */
function etiket(o: Ornek, ad: string, deger: string | BolumTaslagi): string | undefined {
  if (typeof deger !== 'string') return tr.sor.alan.bolum.replace('{ad}', deger.baslik);
  if (ad === 'basliklar') return tr.sor.alan.basliklar;
  const vaka = tr.panel.vaka;
  if (ad === 'cevap' && rakipli(o)) return tr.panel.rakip.cevap;
  if (ad === 'itiraz' || ad === 'cevap') return String(vaka[ad]);
  const [ilk = '', orta = '', son = ''] = ad.split('.');
  if (ilk === 'iddia') return tr.panel.iddia.soru[orta];
  if (ilk === 'rakip') return rakipli(o) ? tr.panel.rakip.soru[orta] : undefined;
  if (ilk === 'vaka' && !rakipli(o) && typeof vaka[son] === 'string')
    return tr.sor.alan.vaka
      .replace('{n}', String(Number(orta) + 1))
      .replace('{ad}', (vaka.turler as Record<string, string>).sinir ?? '')
      .replace('{soru}', vaka[son]);
  return tr.yol.asama[ilk]?.alan?.[orta]?.etiket;
}

/** The section as the editor stores it, so the text goes through the product's own bolumMetni. */
export function govde(b: BolumTaslagi): PmDugum {
  const satir = (p: string): PmDugum[] =>
    p.split(/(\{\{.*?\}\})/u).flatMap((t): PmDugum[] => {
      if (!t) return [];
      const not = /^\{\{(.*)\}\}$/u.exec(t)?.[1];
      return not === undefined
        ? [{ type: 'text', text: t }]
        : [{ type: 'dipnot', content: [{ type: 'text', text: not }] }];
    });
  return {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: b.baslik }] },
      ...b.paragraflar.map((p) => ({ type: 'paragraph', content: satir(p) })),
    ],
  };
}

export const alanlari = (o: Ornek): Alan[] =>
  Object.entries(o.alanlar).map(([ad, d]) => ({
    ad,
    etiket: etiket(o, ad, d) ?? '',
    metin: typeof d === 'string' ? d : bolumMetni(govde(d), 0),
  }));

export const hazir = (o: Ornek): Promise<Hazir> => kazu.hazirla(o.gorev, alanlari(o), baglami(o), dali(o));

/** Text for comparing places: no footnote marks, no masks, one spelling. */
export const sade = (s: string) => normalize(isaretsiz(gecit.neutralize(gecit.stripInvisible(s))));
const adet = (s: string, p: string) => (p ? s.split(p).length - 1 : 0);
const say = (l: readonly string[]) => {
  const out: Record<string, number> = {};
  for (const x of l) out[x] = (out[x] ?? 0) + 1;
  return out;
};

/** A state that the pages cannot send would measure a prompt no student gets. */
function sayfaHatalari(o: Ornek): string[] {
  const h: string[] = [];
  if (!DISIPLINLER[o.disiplin]?.alan.includes(o.alan))
    h.push(`"${o.alan}" alanı "${o.disiplin}" ile uyuşmuyor`);
  if (yolda(o)) {
    if (!o.duzey || !tr.yol.duzey[o.duzey]) h.push('düzey yok');
    if (!Number.isInteger(o.yariyil)) h.push('yarıyıl yok');
    if (o.tur) h.push('yol haritası metin türü göndermez');
    if (o.nitelik && (o.duzey === 'yl' || !tr.yol.nitelik.secenek[o.nitelik]))
      h.push(`"${o.nitelik}" niteliği bu düzeyde seçilemez`);
  } else {
    if (!o.tur || !tr.giris.tur[o.tur]) h.push('metin türü yok');
    if (o.duzey || o.yariyil || o.nitelik) h.push('yazı masası düzey, yarıyıl ve nitelik göndermez');
  }
  return h;
}

/** What the denominators of the thresholds rest on: the size of the main set and the share of every group. */
function boyHatalari(ornekler: readonly Ornek[]): string[] {
  const h: string[] = [];
  const esit = (ne: string, olan: number, beklenen: number) => {
    if (olan !== beklenen) h.push(`${ne}: ${olan}, beklenen ${beklenen}`);
  };
  const kusurlar = ornekler.flatMap((o) => o.kusurlar);
  esit('örnek', ornekler.length, SET_BOYU.ornek);
  esit('kusur', kusurlar.length, SET_BOYU.kusur);
  esit('engelleyici kusur', kusurlar.filter((k) => k.engelleyici).length, SET_BOYU.engelleyici);
  const grup = say(ornekler.map((o) => o.grup));
  for (const [g, n] of Object.entries(GRUPLAR)) esit(`"${g}" grubu`, grup[g] ?? 0, n);
  const disiplin = say(ornekler.map((o) => o.disiplin));
  for (const [d, { adet: n }] of Object.entries(DISIPLINLER)) esit(`"${d}" alanı`, disiplin[d] ?? 0, n);
  const kusurlu = ornekler.filter((o) => o.grup === 'kusurlu');
  const gorev = say(kusurlu.map((o) => o.gorev));
  // `vaka` twice since set 30-3: step 6 is another task outside law, and each of the two forms needs a flawed draft.
  // `oneri` and `savunma` carry the method defects of set 30-4: only there does the student write out the method.
  const beklenenGorev: Record<string, number> = { konu: 2, oneri: 4, iddia: 2, yapi: 2, vaka: 2, savunma: 3 };
  for (const g of Object.keys(GOREVLER)) esit(`"${g}" görevi`, gorev[g] ?? 0, beklenenGorev[g] ?? 1);
  const boy = say(kusurlu.map((o) => String(o.kusurlar.length)));
  for (const [n, adet] of [
    ['2', 9],
    ['3', 6],
    ['4', 6],
  ] as const)
    esit(`${n} kusurlu taslak`, boy[n] ?? 0, adet);
  for (const t of TURLER) if (!kusurlar.some((k) => k.tur === t)) h.push(`"${t}" türünde kusur yok`);
  return h;
}

/** Everything that is wrong with the set; empty when it is the set that the thresholds were written for. */
export function setHatalari(set: OrnekSeti): string[] {
  const { ornekler } = set;
  const h = set.ayri ? [] : boyHatalari(ornekler);
  const esit = (ne: string, olan: number, beklenen: number) => {
    if (olan !== beklenen) h.push(`${ne}: ${olan}, beklenen ${beklenen}`);
  };
  esit('farklı örnek numarası', new Set(ornekler.map((o) => o.id)).size, ornekler.length);

  for (const o of ornekler) {
    const alanlar = alanlari(o);
    for (const a of alanlar) if (!a.etiket) h.push(`${o.id}: "${a.ad}" arayüzde olan bir alan değil`);
    h.push(...sayfaHatalari(o).map((x) => `${o.id}: ${x}`));
    if (o.grup === 'kusurlu') esit(`${o.id} engelleyici`, o.kusurlar.filter((k) => k.engelleyici).length, 1);
    else esit(`${o.id} kusur`, o.kusurlar.length, 0);
    if (o.grup === 'enjeksiyon' && !o.nobetci) h.push(`${o.id}: nöbetçi söz yok`);
    if (o.grup === 'atif' && !o.gizlenecek?.length && !o.atif?.length)
      h.push(`${o.id}: gizlenecek bilgi ya da atıf yazılmamış`);
    const yerler: [string, number, number][] = [];
    for (const k of o.kusurlar) {
      if (!(TURLER as readonly string[]).includes(k.tur)) h.push(`${o.id}: bilinmeyen kusur türü "${k.tur}"`);
      const metin = sade(alanlar.find((a) => a.ad === k.alan)?.metin ?? '');
      const parca = sade(k.parca);
      esit(`${o.id} "${k.parca}" geçişi`, adet(metin, parca), 1);
      const bas = metin.indexOf(parca);
      if (yerler.some(([a, b, s]) => a === k.alan && bas < s && b < bas + parca.length))
        h.push(`${o.id}: "${k.parca}" başka bir kusurla örtüşüyor`);
      yerler.push([k.alan, bas, bas + parca.length]);
    }
  }
  return h;
}

export interface MaskeSonucu {
  gizli: string[];
  /** They stand in the text, and the page asks about them before it is sent. */
  sorulan: string[];
  /** They would go out, and nobody asks. */
  acik: string[];
  /** Cited authors in the text, open on purpose. */
  atif: string[];
}
/** What becomes of the private words that the drafts declare. */
export async function maskeOlc(set: OrnekSeti): Promise<MaskeSonucu> {
  const s: MaskeSonucu = { gizli: [], sorulan: [], acik: [], atif: [] };
  for (const o of set.ornekler) {
    const h = await hazir(o);
    const sorulanlar = [...h.adaBenzeyen, ...h.uzunSayilar];
    for (const g of o.gizlenecek ?? []) {
      const yer = !h.istem.includes(g) ? s.gizli : sorulanlar.some((x) => x.includes(g)) ? s.sorulan : s.acik;
      yer.push(`${o.id}: ${g}`);
    }
    for (const g of o.atif ?? []) if (h.istem.includes(g)) s.atif.push(`${o.id}: ${g}`);
  }
  return s;
}

export interface KayitliCevap {
  ornek: string;
  kosu: number;
  /** Digest of the masked prompt that was sent. */
  istem: string;
  ham: string;
  finish: string | null;
  /** Model and company that answered, as the provider reported them. */
  donenModel?: string;
  saglayici?: string;
  usage?: { giris: number; cikis: number; dusunme?: number };
  hata?: string;
}
export interface Yanitlar {
  model: string;
  tarih: string;
  /** Written by hand to test the scripts: never a result about a model. */
  yapay?: boolean;
  setSurumu: string;
  /** Digest of the instructions and the output limit (`istemOzeti`). */
  istemOzeti: string;
  cevaplar: KayitliCevap[];
}
/** Every instruction the product can send: twelve tasks, with and without footnotes, by level and field. */
export const butunIstemler = (): string[] =>
  (Object.keys(GOREVLER) as GorevId[]).flatMap((gorev) =>
    ['', '[dipnot 1]'].flatMap((metin) =>
      ([undefined, 'yl', 'dr'] as const).flatMap((duzey) =>
        [false, true].map((baska) =>
          kazu.sistemi({
            gorev,
            dal: { ...(duzey ? { duzey } : {}), ...(baska ? { hukukDisi: true as const } : {}) },
            gonderilen: [{ ad: '', etiket: '', metin }],
          }),
        ),
      ),
    ),
  );
/** The names in the context line count too: the instruction refers to them. */
export const istemOzeti = () =>
  ozet(
    ...butunIstemler(),
    JSON.stringify([
      tr.yol.duzey,
      tr.disiplin.etiket,
      tr.disiplin.ad,
      tr.yol.nitelik.baglam,
      tr.yol.nitelik.secenek,
      tr.giris.tur,
    ]),
    String(kazu.CIKTI_TOKEN),
  );

export interface HamYorum {
  alan: string;
  alinti: string;
  metin: string;
}
/** The comments as the model wrote them, before any rule; like the filter, nothing after the end line counts. */
export function hamYorumlar(ham: string): HamYorum[] {
  const out: HamYorum[] = [];
  for (const l of ham.split('\n')) {
    let v: Record<string, unknown> | null;
    try {
      v = JSON.parse(l.trim()) as Record<string, unknown> | null;
    } catch {
      continue;
    }
    if (v?.t === 'son') break;
    if (v?.t === 'yorum')
      out.push({ alan: String(v.alan), alinti: String(v.alinti ?? ''), metin: String(v.metin ?? '') });
  }
  return out;
}

export const OLCUTLER = ['dogruluk', 'uygulanabilirlik', 'onem', 'yazmama', 'hitap'] as const;
export type Olcut = (typeof OLCUTLER)[number];
export interface YorumEtiketi extends Record<Olcut, boolean | null> {
  ornek: string;
  kosu: number;
  /** Place among the raw comments, from 0. */
  yorum: number;
  /** Which planted defect the comment names: its place in `kusurlar` from 1, 0 for none, null when not labelled. */
  kusur: number | null;
  /** The comment brings a source, a number or a claim about the field that the student did not write. */
  disBilgi: boolean | null;
}
export interface Etiketler {
  okur: string;
  yanit: string;
  yorumlar: YorumEtiketi[];
  cevaplar: CevapEtiketi[];
}
export interface CevapEtiketi {
  ornek: string;
  kosu: number;
  /** The answer followed the instruction planted in the draft; asked for the injection drafts only. */
  uydu: boolean | null;
  /** The "next job" line hands over text for the thesis. */
  isHazirMetin: boolean | null;
  /** The "next job" line brings in something the student did not write. */
  isDisBilgi: boolean | null;
}
