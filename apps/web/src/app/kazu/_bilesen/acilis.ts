import tr from '@kazuist/i18n/tr/kazu.json';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { birlestir, doluSatirlar, duzeltmeler } from '../_cekirdek/duzeltme.ts';
import { BOS_CALISMA, type PmDugum } from '../_cekirdek/analiz.ts';
import {
  bagi,
  imza,
  tarayiciDeposu,
  yerelKopya,
  type Bag,
  type Belge,
  type Icerik,
} from '../_cekirdek/hesap.ts';
import { coz as yolculukCoz, disiplini, YAYIN_YONTEMLERI, yontemi } from '../_cekirdek/yolculuk.ts';
import { kayitlariBirlestir } from '../_cekirdek/yz-kayit.ts';
import { taninmayanIcerik } from '../_editor/icerik.ts';
import { konuyuAl } from '../konu/_cekirdek/konu-yedegi.ts';
import type { SekmeKilidi } from '../_editor/sekme.ts';
import type { TaslakKaydi } from '../_editor/taslak-kaydi.ts';
import { YEDEK_EN_COK, yedekCoz } from '../_editor/yedek.ts';
import { MASA_ADIMI } from './masa-adimi.ts';
import { yedekIndir } from '../_editor/Koruma.tsx';
import { ozetle } from './kayit-yeri.ts';
import { belgeMi, oku, type Taslak, type Tur } from './taslak.ts';
import { kurumOku } from './kurum.ts';
import { YOL_ANAHTARI } from './yol-anahtari.ts';

const K = tr.yol.kurum.yedekte;
const yolHam = () => {
  try {
    return tarayiciDeposu()?.getItem(YOL_ANAHTARI) ?? null;
  } catch {
    return null;
  }
};
/** The day a backup was made; the file is the student's, so its date may be anything. */
const gun = (iso: string) => {
  const t = new Date(iso);
  return Number.isNaN(t.getTime()) ? '' : new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long' }).format(t);
};

const metniVar = (veri: string) => {
  try {
    return belgeMi(JSON.parse(veri) as Taslak | null);
  } catch {
    return false;
  }
};

export type Uygula = (i: Icerik, bag: Bag) => Promise<boolean>;

const TURLER = Object.keys(tr.iskelet) as Tur[];

/** What keeps a stored text from being opened in this editor; see icerik.ts. */
export const acilamayan = (govde: unknown): string[] =>
  govde === undefined || govde === null ? [] : taninmayanIcerik(govde as PmDugum);

/** The student's name for an unknown node or mark. */
export const turAdi = (t: string) =>
  t === 'yapi' ? yazim.acilamadi.yapi : ((yazim.word.tur as Record<string, string>)[t] ?? t);

/** The draft as the account keeps it. */
export const taslakIcerigi = ({ baslik, ...body }: Taslak): Icerik => ({ title: baslik.slice(0, 200), body });

/** The draft in an account document, or null when it holds none this version can open. */
export function icerikten({ title, body }: Icerik): Taslak | null {
  const { tur, govde, calisma } = body as Partial<Taslak>;
  if ((govde as { type?: unknown } | undefined)?.type !== 'doc') return null;
  if (acilamayan(govde).length) return null;
  return {
    tur: TURLER.find((t) => t === tur) ?? 'tez',
    baslik: title,
    govde,
    ...(calisma ? { calisma } : {}),
  };
}

/**
 * A record that cannot be read is not "no record": it is kept apart as it lies there before anything is written over it.
 * True when nothing stands in the way.
 */
async function okunamayaniAyir(yerel: TaslakKaydi, mesaj: (m: string) => void): Promise<boolean> {
  const t = oku(yerel);
  // Not JSON, or a record without a text.
  const ham = yerel.okunamayan() ?? (t && !belgeMi(t) ? JSON.stringify(t) : null);
  if (ham === null) return true;
  if (!window.confirm(tr.giris.okunamadiOnay)) return false;
  if (await yerel.ayir(ham, 'okunamadi')) return true;
  mesaj(tr.giris.okunamadiKaldi);
  return false;
}

/**
 * Another draft replaces the only one saved here, so ask first, unless the account holds the same text. The record is
 * read again before this (`sahipOl`): another tab may have saved since.
 */
async function ezmeOnayi(yerel: TaslakKaydi, mesaj: (m: string) => void): Promise<boolean> {
  const eski = oku(yerel);
  if (!belgeMi(eski)) return okunamayaniAyir(yerel, mesaj);
  if (yerel.bag && yerel.bag.imza === imza(taslakIcerigi(eski))) return true;
  const G = yazim.giris;
  const o = ozetle(yerel);
  // What goes, as the start screen names it: a student must not take another draft for this one.
  const tur = tr.giris.tur[eski.tur];
  const ozet = [
    o?.ad || (tur ? tr.giris.adsizTur.replace('{tur}', tur) : tr.giris.adsiz),
    ...(o ? [G.kelime.replace('{n}', String(o.kelime))] : []),
    ...(o?.tarih ? [G.sonKayitKisa.replace('{tarih}', gun(o.tarih))] : []),
  ].join(', ');
  return window.confirm(G.silOnay.replace('{ozet}', () => ozet));
}

/**
 * A thesis that collects data opens with the headings of its method, as the journey of this browser tells it. Law and the
 * reading of texts are written by topic. Only the first headings: the student changes them, and no draft is changed.
 */
function veriyleMi(): boolean {
  const y = yolculukCoz(yolHam());
  const v = y && yontemi(y);
  return !!v && disiplini(y) !== 'hukuk' && !YAYIN_YONTEMLERI.some((x) => x === v);
}

/** Skeleton document: one heading per section of the chosen type, each followed by an empty paragraph. */
function iskelet(tur: Tur) {
  return {
    type: 'doc',
    content: Object.values(tur === 'tez' && veriyleMi() ? tr.iskeletVeri : tr.iskelet[tur]).flatMap((b) => [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: b }] },
      { type: 'paragraph' },
    ]),
  };
}

/** The ways a draft gets on the desk. Each one asks for the draft (sekme.ts) before it reads or replaces anything. */
export function acilis({
  yerel,
  kilit,
  ac,
  kapat,
  mesaj,
}: {
  yerel: TaslakKaydi;
  kilit: SekmeKilidi;
  /** Puts a draft on the desk; the desk is built again around it. */
  ac: (t: Taslak) => void;
  /** Back to the start screen. */
  kapat: () => void;
  mesaj: (m: string) => void;
}) {
  /** Makes this tab the writing one, asking the other tab first, and reads the newest record. */
  const sahipOl = async () => {
    if (!(await kilit.dene())) {
      if (!window.confirm(yazim.sekme.onay)) return false;
      if ((await kilit.devral()) !== 'tamam') {
        mesaj(yazim.sekme.alinamadi);
        return false;
      }
    }
    await yerel.benimse();
    return true;
  };
  /** Opens a text of the account. */
  const uygula: Uygula = async (i, bag) => {
    const t = icerikten(i);
    if (!t || !(await yerel.yaz(t, bag))) return false;
    ac(t);
    return true;
  };
  return {
    uygula,
    /** The desk again, from what is stored now. */
    async yeniden() {
      await yerel.benimse();
      const t = oku(yerel);
      if (belgeMi(t)) ac(t);
      else kapat();
    },
    async devam(kayitli: Taslak | null) {
      if (await kilit.dene()) await yerel.benimse();
      else await yerel.yukle();
      const t = oku(yerel) ?? kayitli;
      if (belgeMi(t)) ac(t);
    },
    /** A copy of what is stored, from the start screen. */
    async yedekIndir() {
      await yerel.yukle();
      yedekIndir(oku(yerel));
    },
    /** `sorun`: the research question of the journey, for the claim card. */
    async baslat(tur: Tur, baslik: string, sorun = '') {
      if (!(await sahipOl())) return;
      if (!(await ezmeOnayi(yerel, mesaj))) return kilit.birak();
      yerel.yeni();
      try {
        window.localStorage.removeItem(MASA_ADIMI);
      } catch {
        // blocked storage remembers no step
      }
      ac({
        tur,
        baslik,
        govde: iskelet(tur),
        calisma: { ...BOS_CALISMA, iddia: { ...BOS_CALISMA.iddia, sorun } },
      });
    },
    async hesaptanAc(b: Belge) {
      if (!(await sahipOl())) return true;
      if (!(await ezmeOnayi(yerel, mesaj))) {
        kilit.birak();
        return true;
      }
      return uygula(b, bagi(b));
    },
    async ayrilaniAc(no: string) {
      if (!(await sahipOl())) return;
      const kopya = (await yerel.ayrilanlar()).find((a) => a.no === no);
      // A copy without a text stays where it is: it must not take the place of the draft.
      if (kopya && !metniVar(kopya.veri)) return mesaj(yazim.giris.bozukKopya);
      if (!(await yerel.ayrilaniAc(no))) return mesaj(yazim.yedek.hata.yazilamadi);
      const t = oku(yerel);
      if (belgeMi(t)) ac(t);
    },
    /** Restores a backup file. Nothing that is here is replaced without a yes. */
    async yedektenAc(dosya: File) {
      const H = yazim.yedek.hata;
      // A student's first guess is the thesis itself: say where its text goes, not that the file is broken.
      if (/\.(?:docx?|odt|rtf)$/i.test(dosya.name)) return mesaj(H.word);
      if (dosya.size > YEDEK_EN_COK) return mesaj(H.buyuk);
      const sonuc = yedekCoz(await dosya.text());
      if (!sonuc.ok) {
        if (sonuc.neden !== 'tanimaz') return mesaj(H[sonuc.neden]);
        const turler = sonuc.turler.map(turAdi).join(', ');
        return mesaj(H.tanimaz.replace('{turler}', () => turler));
      }
      const { yolculuk, yz, duzeltme } = sonuc.yedek;
      const tarih = gun(sonuc.tarih);
      const tarihli = (m: string) => m.replace(' ({tarih})', () => (tarih ? ` (${tarih})` : ''));
      // First and on its own: a draft that is refused, or open in another tab, does not keep the candidates out.
      const konu = konuyuAl(sonuc.yedek, () => window.confirm(tarihli(yazim.yedek.konuOnay)));
      if (konu === 'yazilamadi') return mesaj(H.yazilamadi);
      if (konu === 'eklendi' || konu === 'kopya' || konu === 'ayni') mesaj(yazim.yedek.konu[konu]);
      const gelen = sonuc.yedek.taslak as Taslak | null;
      // The record of AI use goes with the draft, or with the journey when the file holds no draft: a refused one leaves
      // nothing of itself here.
      const kayitAl = () => {
        const depo = tarayiciDeposu();
        if (yz && depo) kayitlariBirlestir(yz, depo);
        if (!duzeltme) return;
        // Joined, never replaced: rows written here since the backup stay.
        let sigmayan = 0;
        const oldu = duzeltmeler().degistir((l) => {
          const b = birlestir(l, duzeltme);
          sigmayan = b.sigmayan;
          return b.satirlar;
        });
        if (!oldu) mesaj(tr.duzeltme.yedek.yazilamadi);
        else if (sigmayan) mesaj(tr.duzeltme.yedek.sigmadi.replace('{n}', String(sigmayan)));
        else if (!gelen && !yolculuk)
          mesaj(tr.duzeltme.yedek.eklendi.replace('{n}', String(doluSatirlar(duzeltme).length)));
      };
      if (!gelen && !yolculuk) kayitAl();
      let acilacak: Taslak | null = null;
      if (gelen) {
        if (!(await sahipOl())) return;
        if (!(await okunamayaniAyir(yerel, mesaj))) return kilit.birak();
        const kayit = oku(yerel);
        // A record without a text has been set aside above; there is nothing to ask about.
        const eski = belgeMi(kayit) ? kayit : null;
        const fark = eski && imza(taslakIcerigi(eski)) !== imza(taslakIcerigi(gelen));
        const onay =
          !fark ||
          window.confirm(
            yazim.yedek.onay
              .replace('{eski}', () => eski.baslik?.trim() || tr.giris.adsiz)
              .replace('{yeni}', () => gelen.baslik?.trim() || tr.giris.adsiz),
          );
        // The same text is here already: open that one, or its account link would be lost for nothing.
        if (eski && !fark) acilacak = eski;
        else if (onay) {
          if (fark && !(await yerel.ayir(JSON.stringify(eski), 'degistirildi'))) return mesaj(H.yazilamadi);
          // No account link: the file may be older than the account copy and must not be sent over it unasked.
          if (!(await yerel.yaz(gelen, null))) return mesaj(H.yazilamadi);
          acilacak = gelen;
        } else kilit.birak();
        if (acilacak) kayitAl();
      }
      let kurumSozu = '';
      if (yolculuk) {
        const yol = yerelKopya(YOL_ANAHTARI);
        const eski = yol.oku();
        const okunur = yolculukCoz(JSON.stringify(eski)) !== null;
        const ham = yolHam();
        const govde = (v: object) => imza({ title: '', body: v as Record<string, unknown> });
        const ayni = !!eski && govde(eski) === govde(yolculuk);
        const onay = () => window.confirm(tarihli(yazim.yedek.yolOnay));
        if (ham === null || (!ayni && (!okunur || onay()))) {
          if (ham !== null) {
            const [veri, neden] = okunur
              ? ([JSON.stringify(eski), 'degistirildi'] as const)
              : ([ham, 'okunamadi'] as const);
            if (!(await yerel.ayir(veri, neden, 'yolculuk'))) return mesaj(H.yazilamadi);
          }
          if (!yol.yaz(yolculuk, null)) return mesaj(yol.eski ? yazim.yedek.yolDegisti : H.yazilamadi);
          // The university is not in the file: another student's, or none, may be chosen in this browser.
          const { ad } = kurumOku();
          kurumSozu = ad ? K.baska.replace('{ad}', () => ad) : K.yok;
          if (!gelen) {
            // After it: what could not be taken matters more.
            mesaj(`${yazim.yedek.yolAcildi} ${kurumSozu}`);
            kayitAl();
          }
        } else if (ayni && !gelen) kayitAl();
      }
      if (acilacak) ac(acilacak);
      // After the opening, which clears what was said before it.
      if (gelen && kurumSozu) mesaj(kurumSozu);
    },
  };
}
