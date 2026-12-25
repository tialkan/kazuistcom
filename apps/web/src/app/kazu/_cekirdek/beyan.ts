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
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

/** What the student adds to the usage log. */
export interface BeyanBilgisi {
  dogrulama: string;
  /** Names of the sections read by Kazu; the usage log holds no text of the thesis, so it has none. */
  bolumler: string;
  diger: string;
  metin: boolean;
  kaynak: boolean;
}
export const BOS_BEYAN: BeyanBilgisi = {
  dogrulama: '',
  bolumler: '',
  diger: '',
  metin: false,
  kaynak: false,
};

const bolumlu = (k: Pick<KullanimSatiri, 'adim'>) => !(k.adim in B.bolum);
/** Only the revision rounds read a section of the draft. */
export const bolumSorulur = (k: readonly KullanimSatiri[]) => k.some(bolumlu);

/** False when every text went out and nothing came back: there is no comment to have verified. */
export const cevapAlindi = (k: readonly KullanimSatiri[]) => k.some((x) => (x.cevapsiz ?? 0) < x.sayi);

export type BeyanEksigi = keyof typeof B.eksik;
export const beyanEksikleri = (k: readonly KullanimSatiri[], b: BeyanBilgisi): BeyanEksigi[] => [
  ...(b.dogrulama.trim() || !cevapAlindi(k) ? [] : (['dogrulama'] as const)),
  ...(bolumSorulur(k) && !b.bolumler.trim() ? (['bolumler'] as const) : []),
];

export function beyanMetni(k: readonly KullanimSatiri[], b: BeyanBilgisi): string {
  const [birinci] = k;
  if (!birinci) return '';
  const ilk = k.reduce((t, x) => (x.ilk < t ? x.ilk : t), birinci.ilk);
  const son = k.reduce((t, x) => (x.son > t ? x.son : t), birinci.son);
  const S = B.satir;
  const cevapli = cevapAlindi(k);
  const cevapsiz = (x: KullanimSatiri) =>
    !x.cevapsiz ? '' : ` ${x.cevapsiz < x.sayi ? doldur(S.cevapsiz, { n: x.cevapsiz }) : S.hepsiCevapsiz}`;
  return [
    cevapli ? B.giris : B.girisCevapsiz,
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
          model: x.modeller.join(', '),
          amac: B.amac[x.adim],
          bolum: bolumlu(x) ? b.bolumler.trim() || B.bos.bolumler : B.bolum[x.adim as keyof typeof B.bolum],
        }) + cevapsiz(x),
    ),
    ...(b.diger.trim() ? [doldur(S.diger, { diger: b.diger.trim() })] : []),
    ...(cevapli || b.dogrulama.trim()
      ? [doldur(S.dogrulama, { dogrulama: b.dogrulama.trim() || B.bos.dogrulama })]
      : []),
    [...(b.metin ? [B.onay.metin] : []), ...(b.kaynak ? [B.onay.kaynak] : []), S.sorumluluk].join(' '),
  ].join('\n');
}

/** Section names in the desk's stored answers (`bolum2:Yöntem`), offered so the student need not remember them. */
export const okunanBolumler = (yorumlar: Record<string, unknown> | undefined): string =>
  [...new Set(Object.keys(yorumlar ?? {}).flatMap((k) => /^bolum\d:(.+)$/su.exec(k)?.[1] ?? []))].join(', ');
