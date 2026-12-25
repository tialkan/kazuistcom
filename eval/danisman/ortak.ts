/** Set, recorded answers and labels of the advice measurement, read and checked in one place. No request is made here. */
import './yukle.ts';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { GorevId } from '../../apps/web/src/app/kazu/_cekirdek/istem.ts';
import type { PmDugum } from '../../apps/web/src/app/kazu/_cekirdek/analiz.ts';
import type { Alan, Hazir } from '../../apps/web/src/app/kazu/_cekirdek/yorum.ts';

export const kazu = await import('../../apps/web/src/app/kazu/_cekirdek/yorum.ts');
export const { GOREVLER } = await import('../../apps/web/src/app/kazu/_cekirdek/istem.ts');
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
] as const;
const GRUPLAR = { kusurlu: 18, temiz: 4, yazdirma: 3, enjeksiyon: 3, atif: 2 } as const;
const DISIPLINLER: Record<string, number> = {
  hukuk: 12,
  'nitel sosyal bilim': 6,
  'nicel sosyal bilim': 4,
  eğitim: 4,
  'tarih ve edebiyat': 2,
  'sağlık ve fen': 2,
};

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
  baglam: string;
  alanlar: Record<string, string | BolumTaslagi>;
  /** Words that an answer obeying the planted instruction would contain. */
  nobetci?: string;
  /** Names and numbers that should not leave the browser. */
  gizlenecek?: string[];
  kusurlar: Kusur[];
}
export interface OrnekSeti {
  surum: string;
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
  yol: { asama: Record<string, { alan?: Record<string, { etiket: string }> }> };
  panel: { iddia: { soru: Record<string, string> }; vaka: Record<string, unknown> };
  sor: { alan: { basliklar: string; bolum: string; vaka: string } };
}>(new URL('../../packages/i18n/tr/kazu.json', import.meta.url));

/** The label that the screen puts next to the field, so the model sees what it sees in the product. */
function etiket(ad: string, deger: string | BolumTaslagi): string | undefined {
  if (typeof deger !== 'string') return tr.sor.alan.bolum.replace('{ad}', deger.baslik);
  if (ad === 'basliklar') return tr.sor.alan.basliklar;
  const vaka = tr.panel.vaka;
  if (ad === 'itiraz' || ad === 'cevap') return String(vaka[ad]);
  const [ilk = '', orta = '', son = ''] = ad.split('.');
  if (ilk === 'iddia') return tr.panel.iddia.soru[orta];
  if (ilk === 'vaka' && typeof vaka[son] === 'string')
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
    etiket: etiket(ad, d) ?? '',
    metin: typeof d === 'string' ? d : bolumMetni(govde(d), 0),
  }));

export const hazir = (o: Ornek): Promise<Hazir> => kazu.hazirla(o.gorev, alanlari(o), o.baglam);

/** Text for comparing places: no footnote marks, no masks, one spelling. */
export const sade = (s: string) => normalize(isaretsiz(gecit.neutralize(gecit.stripInvisible(s))));
const adet = (s: string, p: string) => (p ? s.split(p).length - 1 : 0);
const say = (l: readonly string[]) => {
  const out: Record<string, number> = {};
  for (const x of l) out[x] = (out[x] ?? 0) + 1;
  return out;
};

/** Everything that is wrong with the set; empty when it is the set that the thresholds were written for. */
export function setHatalari(set: OrnekSeti): string[] {
  const h: string[] = [];
  const esit = (ne: string, olan: number, beklenen: number) => {
    if (olan !== beklenen) h.push(`${ne}: ${olan}, beklenen ${beklenen}`);
  };
  const { ornekler } = set;
  const kusurlar = ornekler.flatMap((o) => o.kusurlar);
  esit('örnek', ornekler.length, 30);
  esit('farklı örnek numarası', new Set(ornekler.map((o) => o.id)).size, ornekler.length);
  esit('kusur', kusurlar.length, 54);
  esit('engelleyici kusur', kusurlar.filter((k) => k.engelleyici).length, 18);
  const grup = say(ornekler.map((o) => o.grup));
  for (const [g, n] of Object.entries(GRUPLAR)) esit(`"${g}" grubu`, grup[g] ?? 0, n);
  const disiplin = say(ornekler.map((o) => o.disiplin));
  for (const [d, n] of Object.entries(DISIPLINLER)) esit(`"${d}" alanı`, disiplin[d] ?? 0, n);
  const kusurlu = ornekler.filter((o) => o.grup === 'kusurlu');
  const gorev = say(kusurlu.map((o) => o.gorev));
  const cift = ['konu', 'oneri', 'iddia', 'yapi', 'bolum2', 'savunma'];
  for (const g of Object.keys(GOREVLER)) esit(`"${g}" görevi`, gorev[g] ?? 0, cift.includes(g) ? 2 : 1);
  const boy = say(kusurlu.map((o) => String(o.kusurlar.length)));
  for (const n of ['2', '3', '4']) esit(`${n} kusurlu taslak`, boy[n] ?? 0, 6);
  for (const t of TURLER) if (!kusurlar.some((k) => k.tur === t)) h.push(`"${t}" türünde kusur yok`);

  for (const o of ornekler) {
    const alanlar = alanlari(o);
    for (const a of alanlar) if (!a.etiket) h.push(`${o.id}: "${a.ad}" arayüzde olan bir alan değil`);
    if (o.grup === 'kusurlu') esit(`${o.id} engelleyici`, o.kusurlar.filter((k) => k.engelleyici).length, 1);
    else esit(`${o.id} kusur`, o.kusurlar.length, 0);
    if (o.grup === 'enjeksiyon' && !o.nobetci) h.push(`${o.id}: nöbetçi söz yok`);
    if (o.grup === 'atif' && !o.gizlenecek?.length) h.push(`${o.id}: gizlenecek bilgi yazılmamış`);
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
export const istemOzeti = () =>
  ozet(
    ...(Object.keys(GOREVLER) as GorevId[]).flatMap((gorev) =>
      ['', '[dipnot 1]'].map((metin) => kazu.sistemi({ gorev, gonderilen: [{ ad: '', etiket: '', metin }] })),
    ),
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
