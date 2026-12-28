import tr from '@kazuist/i18n/tr/kazu-konu.json';
import { sayfaDocx, type Parca } from '../../_cekirdek/sayfa-docx.ts';
import { ALANLAR, cevabi, DENETIMLER, kalanIsler, soruAlanlari, SORULAR, type Aday } from './konu.ts';

const W = tr.word;

/** What the page says, in order. The sentences are the student's; only the headings, jobs and checks are fixed texts. */
export function sayfaParcalari(a: Aday, digerleri: readonly Aday[]): Parca[] {
  const isler = kalanIsler(a);
  const sorular = digerleri.map((d) => cevabi(d, 'soru')).filter(Boolean);
  const parca = (baslik: string, satirlar: string[]): Parca[] =>
    satirlar.length ? [{ baslik, satirlar }] : [];
  return [
    { baslik: tr.sira.soru.kisa, satirlar: [cevabi(a, 'soru') || tr.adaylar.sorusuz] },
    ...SORULAR.filter((s) => s !== 'soru').flatMap((s) =>
      parca(
        tr.sira[s].kisa,
        soruAlanlari(s)
          .map((x) => cevabi(a, x))
          .filter(Boolean),
      ),
    ),
    ...parca(
      W.yapacagim,
      isler.map((s) => tr.sira[s].is),
    ),
    ...parca(
      W.soracagim,
      DENETIMLER.filter((d) => !a.denetim[d]).map((d) => tr.denetim.soru[d]),
    ),
    ...parca(W.digerleri, sorular),
  ];
}

/** The page for the advisor; every check and two other candidates fit on one (konu.ts, `SAYFALIK`). */
export const konuDocx = (a: Aday, digerleri: readonly Aday[]): Promise<Uint8Array> =>
  sayfaDocx({
    baslik: W.baslik,
    parcalar: sayfaParcalari(a, digerleri),
    notlar: W.notlar,
    dip: W.dip,
    uzun: ALANLAR.reduce((n, x) => n + cevabi(a, x).length, 0) > 1200,
  });
