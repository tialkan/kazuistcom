/**
 * Draft of the AI use declaration (ADR-0041 item 7). It carries what the forms ask for: tool, model, dates, step,
 * purpose, section, how the output was verified, and responsibility. What Kazuist cannot know stays a visible gap or
 * an unticked sentence, so the student never signs a claim the product made up.
 */
import tr from '@kazuist/i18n/tr/kazu.json';
import type { KullanimSatiri } from './yz-kayit.ts';

const B = tr.beyan;
const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
const gun = (iso: string) =>
  iso
    ? new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso))
    : B.bos.tarih;

/** What the student adds to the usage log. */
export interface BeyanBilgisi {
  dogrulama: string;
  /** Names of the sections read by Kazu; the usage log holds no text of the thesis, so it has none. */
  bolumler: string;
  /** Other tools, one a line: tool, date and purpose. The student's own words, kept apart from Kazu's record. */
  diger: string;
  metin: boolean;
  kaynak: boolean;
  /** "Questions and criticism came back": the filter cannot vouch for it, so only the student can say it. */
  alindi: boolean;
}
export const BOS_BEYAN: BeyanBilgisi = {
  dogrulama: '',
  bolumler: '',
  diger: '',
  metin: false,
  kaynak: false,
  alindi: false,
};
/** The answers as stored, maybe by a backup file from elsewhere: anything that is not text or a tick becomes empty. */
export function beyanTemizle(b: Partial<Record<keyof BeyanBilgisi, unknown>>): BeyanBilgisi {
  const s = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    dogrulama: s(b.dogrulama),
    bolumler: s(b.bolumler),
    diger: s(b.diger),
    metin: b.metin === true,
    kaynak: b.kaynak === true,
    alindi: b.alindi === true,
  };
}
const digerAraclar = (b: BeyanBilgisi) =>
  b.diger
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

const bolumlu = (k: Pick<KullanimSatiri, 'adim'>) => !(k.adim in B.bolum);
/** Only the revision rounds read a section of the draft. */
export const bolumSorulur = (k: readonly KullanimSatiri[]) => k.some(bolumlu);

/** False when every text went out and nothing came back: there is no comment to have verified. */
export const cevapAlindi = (k: readonly KullanimSatiri[]) => k.some((x) => (x.cevapsiz ?? 0) < x.sayi);

export type BeyanEksigi = keyof typeof B.eksik;
export const beyanEksikleri = (k: readonly KullanimSatiri[], b: BeyanBilgisi): BeyanEksigi[] => [
  ...(b.dogrulama.trim() || !(cevapAlindi(k) || digerAraclar(b).length) ? [] : (['dogrulama'] as const)),
  ...(bolumSorulur(k) && !b.bolumler.trim() ? (['bolumler'] as const) : []),
];

/** What Kazu logged: the tool, the dates, and a line for every step. */
function kazuSatirlari(k: readonly KullanimSatiri[], b: BeyanBilgisi): string[] {
  const gunler = k
    .flatMap((x) => [x.ilk, x.son])
    .filter(Boolean)
    .sort();
  const ilk = gunler[0] ?? '';
  const son = gunler.at(-1) ?? '';
  const S = B.satir;
  const cevapsiz = (x: KullanimSatiri) =>
    !x.cevapsiz ? '' : ` ${x.cevapsiz < x.sayi ? doldur(S.cevapsiz, { n: x.cevapsiz }) : S.hepsiCevapsiz}`;
  return [
    cevapAlindi(k) ? [B.giris, ...(b.alindi ? [B.onay.alindi] : [])].join(' ') : B.girisCevapsiz,
    S.arac,
    doldur(ilk === son ? S.tarihTek : S.tarih, { ilk: gun(ilk), son: gun(son) }),
    S.adimlar,
    ...k.map(
      (x) =>
        doldur(x.ilk === x.son ? S.adimTek : S.adim, {
          adim: B.adim[x.adim],
          sayi: x.sayi,
          ilk: gun(x.ilk),
          son: gun(x.son),
          model: x.modeller.map((m) => m || B.bos.model).join(', '),
          amac: B.amac[x.adim],
          bolum: bolumlu(x) ? b.bolumler.trim() || B.bos.bolumler : B.bolum[x.adim as keyof typeof B.bolum],
        }) + cevapsiz(x),
    ),
  ];
}

/** Empty when nothing was logged here and the student named no other tool. */
export function beyanMetni(k: readonly KullanimSatiri[], b: BeyanBilgisi): string {
  const diger = digerAraclar(b);
  if (!k.length && !diger.length) return '';
  const S = B.satir;
  return [
    ...(k.length ? kazuSatirlari(k, b) : []),
    ...(diger.length ? [k.length ? S.diger : S.yalnizDiger, ...diger.map((x) => `- ${x}`)] : []),
    ...(cevapAlindi(k) || diger.length || b.dogrulama.trim()
      ? [doldur(S.dogrulama, { dogrulama: b.dogrulama.trim() || B.bos.dogrulama })]
      : []),
    [...(b.metin ? [B.onay.metin] : []), ...(b.kaynak ? [B.onay.kaynak] : []), S.sorumluluk].join(' '),
  ].join('\n');
}

/** Section names in the desk's stored answers (`bolum2:Yöntem`), offered so the student need not remember them. */
export const okunanBolumler = (yorumlar: Record<string, unknown> | undefined): string =>
  [...new Set(Object.keys(yorumlar ?? {}).flatMap((k) => /^bolum\d:(.+)$/su.exec(k)?.[1] ?? []))].join(', ');
