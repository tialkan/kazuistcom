'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import Link from 'next/link';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import tr from '@kazuist/i18n/tr/kazu.json';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { BOS_CALISMA, type Calisma, type PmDugum } from '../_cekirdek/analiz.ts';
import { kayitci, type KayitDurumu } from '../_cekirdek/kayitci.ts';
import { bagi, imza, tarayiciDeposu, yerelKopya, type Bag, type Icerik } from '../_cekirdek/hesap.ts';
import { cevaplariCoz } from '../_cekirdek/yorum.ts';
import { kayitlariBirlestir } from '../_cekirdek/yz-kayit.ts';
import { tarayiciTaslakDeposu, type Ayrilan } from '../_editor/depo.ts';
import {
  Ayrilanlar,
  DoluUyarisi,
  SekmeUyarisi,
  YedekSatiri,
  YedektenAc,
  YOL_ANAHTARI,
  type Devir,
} from '../_editor/Koruma.tsx';
import { sekmeKilidi, tarayiciCevresi, type KilitOlaylari, type SekmeKilidi } from '../_editor/sekme.ts';
import { taslakKaydi, type TaslakKaydi } from '../_editor/taslak-kaydi.ts';
import { dusenler } from '../_editor/yapistirma.ts';
import { YEDEK_EN_COK, yedekCoz } from '../_editor/yedek.ts';
import { AracCubugu, type Arac } from '../_editor/AracCubugu.tsx';
import { DipnotCubugu } from '../_editor/DipnotCubugu.tsx';
import {
  dipnotaDon,
  dipnotEkle,
  dipnotEklenebilir,
  dipnotlar,
  dipnotSil,
  dipnotYaz,
} from '../_editor/dipnot.ts';
import { eklentiler } from '../_editor/eklentiler.ts';
import { darEkran, useGorunenAlan } from '../_editor/gorunen-alan.ts';
import { kelimeler, taninmayanIcerik } from '../_editor/icerik.ts';
import { kimliklendir } from '../_editor/kimlik.ts';
import { useDipnot } from '../_editor/useDipnot.ts';
import { Betiksiz } from './Betiksiz.tsx';
import { HesapCubugu, HesaptanAc, useHesap } from './Hesap.tsx';
import { KazuPanel } from './KazuPanel.tsx';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';

type Tur = keyof typeof tr.iskelet;
// `calisma` holds the panel's work (claim card, sources, cases, rounds, checks); older drafts only had `iddia`.
type Taslak = { tur: Tur; baslik: string; govde: unknown; calisma?: Calisma; iddia?: Calisma['iddia'] };

// The browser holds the working copy (IndexedDB, _editor/taslak-kaydi.ts); the account copy is optional and follows it
// (hesap.ts, ADR-0042).
const KILIT = 'kazu.taslak';
/** How long a handover waits for the account copy before letting go of the draft. */
const HESAP_BEKLE = 2_000;
const TURLER = Object.keys(tr.iskelet) as Tur[];
/** The start screen offers the thesis first: the product is built around it (ADR-0041). */
const SECIM: readonly Tur[] = ['tez', ...TURLER.filter((t) => t !== 'tez')];

type Uygula = (i: Icerik, bag: Bag) => Promise<boolean>;
const oku = (yerel: TaslakKaydi) => yerel.oku() as Taslak | null;
/** What the writing desk answers to: another tab asking for the draft, or the storage having moved on. */
type MasaOlaylari = KilitOlaylari & { eski(): void };

/** What keeps a stored text from being opened in this editor; see icerik.ts. */
const acilamayan = (govde: unknown): string[] =>
  govde === undefined || govde === null ? [] : taninmayanIcerik(govde as PmDugum);

/** The student's name for an unknown node or mark. */
const turAdi = (t: string) =>
  t === 'yapi' ? yazim.acilamadi.yapi : ((yazim.word.tur as Record<string, string>)[t] ?? t);

/** The draft as the account keeps it. */
const taslakIcerigi = ({ baslik, ...body }: Taslak): Icerik => ({ title: baslik.slice(0, 200), body });

/** The draft in an account document, or null when it holds none this version can open. */
function icerikten({ title, body }: Icerik): Taslak | null {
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
 * Another draft replaces the only one saved here, so ask first, unless the account holds the same text. The record is
 * read again before this (`sahipOl`): another tab may have saved since.
 */
function ezmeOnayi(yerel: TaslakKaydi): boolean {
  const eski = oku(yerel);
  if (!eski) return true;
  if (yerel.bag && yerel.bag.imza === imza(taslakIcerigi(eski))) return true;
  const ad = eski.baslik?.trim() || tr.giris.adsiz;
  return window.confirm(tr.giris.ezmeOnay.replace('{ad}', () => ad));
}

/** Skeleton document: one heading per section of the chosen type, each followed by an empty paragraph. */
function iskelet(tur: Tur) {
  return {
    type: 'doc',
    content: Object.values(tr.iskelet[tur]).flatMap((b) => [
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: b }] },
      { type: 'paragraph' },
    ]),
  };
}

export function YazimMasasi({ hesapAcik, tanitim }: { hesapAcik: boolean; tanitim: ReactNode }) {
  const [taslak, setTaslak] = useState<Taslak | null>(null);
  const [kayitli, setKayitli] = useState<Taslak | null>(null);
  const [ayrilanlar, setAyrilanlar] = useState<Ayrilan[]>([]);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [hazir, setHazir] = useState(false);
  const [surum, setSurum] = useState(0);
  const olaylar = useRef<MasaOlaylari | null>(null);
  const [yerel] = useState(() =>
    taslakKaydi(tarayiciTaslakDeposu, tarayiciDeposu() ? window.localStorage : null, () =>
      olaylar.current?.eski(),
    ),
  );
  const kilitRef = useRef<SekmeKilidi | null>(null);
  const yukleme = useRef<Promise<void> | null>(null);
  useEffect(() => {
    const k = sekmeKilidi(
      KILIT,
      {
        birak: () => olaylar.current?.birak() ?? Promise.resolve(true),
        kaybedildi: () => olaylar.current?.kaybedildi(),
      },
      tarayiciCevresi(KILIT),
    );
    kilitRef.current = k;
    let iptal = false;
    // Moving an older entry writes, so it happens only while no other tab is writing.
    yukleme.current ??= (async () => {
      if (!(await k.bosken(async () => void (await yerel.benimse())))) await yerel.yukle();
    })();
    void yukleme.current
      .then(async () => {
        const liste = await yerel.ayrilanlar();
        if (iptal) return;
        setKayitli(oku(yerel));
        setAyrilanlar(liste);
      })
      .finally(() => {
        if (!iptal) setHazir(true);
      });
    return () => {
      iptal = true;
      k.kapat();
    };
  }, [yerel]);
  const kilit = kilitRef.current;
  // The start screen is in the server's HTML; its form opens once the drafts of this browser are read.
  if (!hazir || !kilit) return <Giris hazir={false} tanitim={tanitim} />;

  /** Makes this tab the writing one, asking the other tab first, and reads the newest record. */
  const sahipOl = async () => {
    setMesaj(null);
    if (!(await kilit.dene())) {
      if (!window.confirm(yazim.sekme.onay)) return false;
      if ((await kilit.devral()) !== 'tamam') {
        setMesaj(yazim.sekme.alinamadi);
        return false;
      }
    }
    await yerel.benimse();
    return true;
  };
  const ac = (t: Taslak) => {
    setTaslak(t);
    setSurum((n) => n + 1);
  };
  /** Opens a text of the account; the desk is built again around it. */
  const uygula: Uygula = async (i, bag) => {
    const t = icerikten(i);
    if (!t || !(await yerel.yaz(t, bag))) return false;
    ac(t);
    return true;
  };
  /** The desk again, from what is stored now. */
  const yeniden = async () => {
    await yerel.benimse();
    const t = oku(yerel);
    if (t) ac(t);
    else setTaslak(null);
  };
  const devam = async () => {
    if (await kilit.dene()) await yerel.benimse();
    else await yerel.yukle();
    const t = oku(yerel) ?? kayitli;
    if (t) ac(t);
  };
  const baslat = async (t: Taslak) => {
    if (!(await sahipOl())) return;
    if (!ezmeOnayi(yerel)) return kilit.birak();
    yerel.yeni();
    ac(t);
  };
  const hesaptanAc = async (i: Icerik, bag: Bag) => {
    if (!(await sahipOl())) return true;
    if (!ezmeOnayi(yerel)) {
      kilit.birak();
      return true;
    }
    return uygula(i, bag);
  };
  const ayrilaniAc = async (a: Ayrilan) => {
    if (!(await sahipOl())) return;
    if (!(await yerel.ayrilaniAc(a.no))) return setMesaj(yazim.yedek.hata.yazilamadi);
    setAyrilanlar(await yerel.ayrilanlar());
    const t = oku(yerel);
    if (t) ac(t);
  };
  const ayrilaniSil = async (a: Ayrilan) => {
    if (!window.confirm(yazim.ayrilan.silOnay)) return;
    await yerel.ayrilaniSil(a.no);
    setAyrilanlar(await yerel.ayrilanlar());
  };

  /** Restores a backup file. Nothing that is here is replaced without a yes. */
  const yedektenAc = async (dosya: File) => {
    setMesaj(null);
    const H = yazim.yedek.hata;
    if (dosya.size > YEDEK_EN_COK) return setMesaj(H.buyuk);
    const sonuc = yedekCoz(await dosya.text());
    if (!sonuc.ok) {
      if (sonuc.neden !== 'tanimaz') return setMesaj(H[sonuc.neden]);
      const turler = sonuc.turler.map(turAdi).join(', ');
      return setMesaj(H.tanimaz.replace('{turler}', () => turler));
    }
    const { yolculuk, yz } = sonuc.yedek;
    const gelen = sonuc.yedek.taslak as Taslak | null;
    const depo = tarayiciDeposu();
    if (yz && depo) kayitlariBirlestir(yz, depo);
    let acilacak: Taslak | null = null;
    if (gelen) {
      if (!(await sahipOl())) return;
      const eski = oku(yerel);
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
        if (fark && !(await yerel.ayir(JSON.stringify(eski), 'degistirildi'))) return setMesaj(H.yazilamadi);
        // No account link: the file may be older than the account copy and must not be sent over it unasked.
        if (!(await yerel.yaz(gelen, null))) return setMesaj(H.yazilamadi);
        acilacak = gelen;
      } else kilit.birak();
    }
    if (yolculuk) {
      const yol = yerelKopya(YOL_ANAHTARI);
      const eski = yol.oku();
      const govde = (v: object) => imza({ title: '', body: v as Record<string, unknown> });
      if (!eski || (govde(eski) !== govde(yolculuk) && window.confirm(yazim.yedek.yolOnay))) {
        if (!(await yol.yaz(yolculuk, null))) return setMesaj(H.yazilamadi);
        if (!gelen) setMesaj(yazim.yedek.yolAcildi);
      }
    }
    if (acilacak) ac(acilacak);
  };

  if (!taslak)
    return (
      <Giris
        hazir
        tanitim={tanitim}
        kayitli={kayitli}
        onDevam={devam}
        onBasla={baslat}
        hesaptanAc={hesapAcik ? hesaptanAc : null}
        mesaj={mesaj}
        koruma={
          <>
            <YedektenAc onDosya={(f) => void yedektenAc(f)} />
            <Ayrilanlar
              liste={ayrilanlar}
              adsiz={tr.giris.adsiz}
              onAc={(a) => void ayrilaniAc(a)}
              onSil={(a) => void ayrilaniSil(a)}
            />
          </>
        }
      />
    );
  // The editor would open unknown content as an empty page and save that over it, so it is not built at all.
  const yabanci = acilamayan(taslak.govde);
  if (yabanci.length) return <Acilamadi turler={yabanci} onDon={() => setTaslak(null)} />;
  return (
    <Masa
      key={surum}
      ilk={taslak}
      yerel={yerel}
      kilit={kilit}
      olaylar={olaylar}
      yeniden={yeniden}
      hesapAcik={hesapAcik}
      uygula={uygula}
    />
  );
}

function Acilamadi({ turler, onDon }: { turler: string[]; onDon: () => void }) {
  return (
    <div className="kazu kazu-giris">
      <section className="kazu-giris__kutu" role="alert">
        <h1>{yazim.acilamadi.baslik}</h1>
        <p>{yazim.acilamadi.metin.replace('{turler}', () => turler.map(turAdi).join(', '))}</p>
        <button type="button" className="kazu-ikincil" onClick={onDon}>
          {yazim.acilamadi.don}
        </button>
      </section>
    </div>
  );
}

type GirisEylemleri = {
  kayitli: Taslak | null;
  onDevam: () => Promise<void>;
  onBasla: (t: Taslak) => Promise<void>;
  /** Null while storing in the account is off. */
  hesaptanAc: ((i: Icerik, bag: Bag) => Promise<boolean>) | null;
  mesaj: string | null;
  /** Restoring a backup and the kept copies. */
  koruma: ReactNode;
};

/**
 * One question, what the student is writing, and one primary action that follows from the answer: the saved draft if
 * there is one, the road map for a thesis, the desk for the rest.
 */
function Giris({
  hazir,
  tanitim,
  kayitli = null,
  onDevam,
  onBasla,
  hesaptanAc = null,
  mesaj = null,
  koruma = null,
}: { hazir: boolean; tanitim: ReactNode } & Partial<GirisEylemleri>) {
  const [tur, setTur] = useState<Tur>('tez');
  const [baslik, setBaslik] = useState('');
  const G = tr.giris;
  const birincil = kayitli ? 'devam' : tur === 'tez' ? 'yol' : 'basla';
  const sinif = (e: typeof birincil) => (e === birincil ? 'kazu-birincil' : 'kazu-ikincil');
  return (
    <div className="kazu kazu-giris">
      <section className="kazu-giris__kutu">
        <Link href="/" className="kazu-marka">
          Kazuist
        </Link>
        <h1 id="kazu-soru">{G.soru}</h1>
        <p className="kazu-soluk">{G.alt}</p>
        <Betiksiz />
        <fieldset className="kazu-giris__form" disabled={!hazir} aria-labelledby="kazu-soru">
          <div className="kazu-turler" role="radiogroup" aria-labelledby="kazu-soru">
            {SECIM.map((t) => (
              <label key={t} className={tur === t ? 'secili' : ''}>
                <input type="radio" name="tur" checked={tur === t} onChange={() => setTur(t)} />
                {G.tur[t]}
              </label>
            ))}
          </div>
          {/* The saved draft takes the place of the advice for a new student, so nothing moves when it is found. */}
          {kayitli || tur === 'tez' ? (
            <div className="kazu-giris__yol">
              {kayitli ? (
                <>
                  <p>
                    {G.kayitli}: <strong>{kayitli.baslik?.trim() || G.adsiz}</strong>
                  </p>
                  <button type="button" className={sinif('devam')} onClick={() => void onDevam?.()}>
                    {G.devam}
                  </button>
                </>
              ) : (
                <p>{G.yolAlt}</p>
              )}
              {tur === 'tez' ? (
                <Link href="/kazu/yol" className={sinif('yol')}>
                  {G.yol}
                </Link>
              ) : null}
              {kayitli ? null : <p className="kazu-soluk">{G.dogrudan}</p>}
            </div>
          ) : null}
          <label className="kazu-alan">
            <span>{G.baslikEtiket}</span>
            <input value={baslik} onChange={(e) => setBaslik(e.target.value)} maxLength={200} />
            <small className="kazu-soluk">{G.baslikIpucu}</small>
          </label>
          <button
            type="button"
            className={sinif('basla')}
            onClick={() =>
              void onBasla?.({ tur, baslik: baslik.trim(), govde: iskelet(tur), calisma: BOS_CALISMA })
            }
          >
            {G.basla}
          </button>
        </fieldset>
        {hesaptanAc ? <HesaptanAc tur="taslak" onAc={(b) => hesaptanAc(b, bagi(b))} /> : null}
        <p className="kazu-giris__mesaj" role="status">
          {mesaj}
        </p>
        {koruma}
      </section>
      {tanitim}
      <Kolaj ad="kazu" className="kolaj kazu-kolaj" boyut="(min-width: 60rem) 34rem, 10rem" />
    </div>
  );
}

function Masa({
  ilk,
  yerel,
  kilit,
  olaylar,
  yeniden,
  hesapAcik,
  uygula,
}: {
  ilk: Taslak;
  yerel: TaslakKaydi;
  kilit: SekmeKilidi;
  olaylar: RefObject<MasaOlaylari | null>;
  yeniden: () => Promise<void>;
  hesapAcik: boolean;
  uygula: Uygula;
}) {
  // `devrediliyor`: read only already, still saving. `okuyan` and `eski` write nothing.
  const [kip, setKip] = useState<'yazan' | 'devrediliyor' | 'okuyan' | 'eski'>(() =>
    kilit.sahip() ? 'yazan' : 'okuyan',
  );
  const [devir, setDevir] = useState<Devir>(null);
  const yazabilir = kip === 'yazan';
  const kaydeder = kip === 'yazan' || kip === 'devrediliyor';
  const [baslik, setBaslik] = useState(ilk.baslik);
  const [calisma, setCalisma] = useState<Calisma>({
    ...BOS_CALISMA,
    ...ilk.calisma,
    iddia: ilk.calisma?.iddia ?? ilk.iddia ?? BOS_CALISMA.iddia,
    yorumlar: cevaplariCoz(ilk.calisma?.yorumlar),
  });
  // Blocks written before they had ids get them now.
  const [icerik] = useState(() => (ilk.govde ? kimliklendir(ilk.govde as PmDugum) : null));
  const [govde, setGovde] = useState<PmDugum | null>(() => icerik);
  // Beside the text on a wide screen, below it on a narrow one: there it opens only when asked for.
  const [panel, setPanel] = useState(() => !darEkran());
  /** What the last download or paste left to say: why there is no file, what to check, what was left out. */
  const [word, setWord] = useState<{ hata: boolean; metin: string[] } | null>(null);
  /** Tables and images do not go into the editor: say so. Always false, the paste itself goes on. */
  const bildirDusen = (veri: DataTransfer | null) => {
    const d = veri ? dusenler(veri.getData('text/html'), veri.files) : null;
    if (d && (d.tablo || d.gorsel)) {
      const P = yazim.yapistirma;
      const liste = [
        ...(d.tablo ? [P.tablo.replace('{n}', String(d.tablo))] : []),
        ...(d.gorsel ? [P.gorsel.replace('{n}', String(d.gorsel))] : []),
      ].join(', ');
      setWord({ hata: false, metin: [P.metin.replace('{liste}', () => liste)] });
    }
    return false;
  };
  const editor = useEditor({
    immediatelyRender: false,
    extensions: eklentiler(tr.yazi.yerTutucu),
    content: icerik,
    editable: kilit.sahip(),
    editorProps: {
      handlePaste: (_, e) => bildirDusen(e.clipboardData),
      handleDrop: (_, e) => bildirDusen((e as DragEvent).dataTransfer),
      attributes: {
        class: 'kazu-metin',
        spellcheck: 'true',
        lang: 'tr',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': tr.yazi.etiket,
      },
    },
  });
  const durum = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            h2: e.isActive('heading', { level: 2 }),
            h3: e.isActive('heading', { level: 3 }),
            b: e.isActive('bold'),
            i: e.isActive('italic'),
            ul: e.isActive('bulletList'),
            ol: e.isActive('orderedList'),
            q: e.isActive('blockquote'),
            kelime: kelimeler(e.state.doc),
            dipnotEklenir: dipnotEklenebilir(e.state),
            notlar: dipnotlar(e.state.doc).map(({ id, sira, node }) => ({
              id,
              sira,
              metin: node.textContent,
              icerik: (node.toJSON() as PmDugum).content ?? [],
            })),
          }
        : null,
  });
  // Writing on a phone gives the whole room to the text: the keyboard and the panel do not fit together.
  useEffect(() => {
    if (!editor) return;
    const odaklandi = () => {
      if (darEkran()) setPanel(false);
    };
    editor.on('focus', odaklandi);
    return () => {
      editor.off('focus', odaklandi);
    };
  }, [editor]);
  useGorunenAlan(
    useCallback(() => {
      if (editor?.isFocused) editor.commands.scrollIntoView();
    }, [editor]),
  );
  const dipnot = useDipnot(editor);
  const acikNot = durum?.notlar.find((n) => n.id === dipnot.acik?.id);

  const taslak = (): Taslak => ({ tur: ilk.tur, ...son.current, govde: editor?.getJSON() ?? ilk.govde });
  /** Another text took the place of this one: a late autosave of this desk must not write the old one back. */
  const degisti = useRef(false);
  const gelen = useRef<Icerik | null>(null);
  const hesap = useHesap(hesapAcik && kaydeder, {
    tur: 'taslak',
    yerel,
    govde: taslak,
    icerik: () => gelen.current ?? taslakIcerigi(taslak()),
    acilabilir: (i) => icerikten(i) !== null,
    uygula: async (i, bag) => {
      degisti.current = true;
      gelen.current = i;
      const oldu = await uygula(i, bag);
      if (!oldu) {
        degisti.current = false;
        gelen.current = null;
      }
      return oldu;
    },
  });
  const hesapIslem = hesap.islem;
  const [kayit, setKayit] = useState<KayitDurumu>('bekliyor');
  /** The last save failed and none succeeded since. */
  const [dolu, setDolu] = useState(false);
  // What an autosave writes: always the latest values, so typing in the title or the panel restarts no timer.
  const son = useRef({ baslik, calisma });
  const kayitciRef = useRef<ReturnType<typeof kayitci> | null>(null);
  useEffect(() => {
    if (!editor || !kaydeder) return;
    const k = kayitci(
      async () => {
        if (degisti.current) return true;
        const g = editor.getJSON();
        setGovde(g as PmDugum); // the panel reads the same version that is saved
        const oldu = await yerel.yaz({ tur: ilk.tur, ...son.current, govde: g });
        hesapIslem.current?.degisti();
        return oldu;
      },
      (d) => {
        setKayit(d);
        if (d !== 'bekliyor') setDolu(d === 'kaydedilemedi');
      },
    );
    kayitciRef.current = k;
    k.degisti();
    // Mobile browsers may end a hidden page without another event.
    const sakla = () => {
      k.simdi();
      yerel.acilKaydet();
    };
    const gizlendi = () => {
      if (document.visibilityState === 'hidden') sakla();
    };
    editor.on('update', k.degisti);
    window.addEventListener('pagehide', sakla);
    document.addEventListener('visibilitychange', gizlendi);
    return () => {
      k.simdi();
      kayitciRef.current = null;
      editor.off('update', k.degisti);
      window.removeEventListener('pagehide', sakla);
      document.removeEventListener('visibilitychange', gizlendi);
    };
  }, [editor, ilk.tur, yerel, hesapIslem, kaydeder]);
  useEffect(() => {
    if (son.current.baslik === baslik && son.current.calisma === calisma) return;
    son.current = { baslik, calisma };
    kayitciRef.current?.degisti();
  }, [baslik, calisma]);
  useEffect(() => {
    editor?.setEditable(yazabilir, false);
  }, [editor, yazabilir]);
  // Leaving with text that could not be stored asks first.
  useEffect(() => {
    if (!dolu || !kaydeder) return;
    const sor = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', sor);
    return () => window.removeEventListener('beforeunload', sor);
  }, [dolu, kaydeder]);

  const salt = () => {
    yerel.izinVer(false);
    editor?.setEditable(false, false);
    dipnot.kapat();
  };
  useEffect(() => {
    olaylar.current = {
      async birak() {
        if (!editor) return true;
        // Read only first, so nothing is typed that the last save would miss.
        editor.setEditable(false, false);
        dipnot.kapat();
        setKip('devrediliyor');
        kayitciRef.current?.simdi();
        if (!(await yerel.yaz(taslak()))) {
          setDolu(true);
          setKip('yazan');
          editor.setEditable(true, false);
          return false;
        }
        await Promise.race([hesapIslem.current?.simdi(), new Promise((r) => setTimeout(r, HESAP_BEKLE))]);
        await yerel.bitir();
        salt();
        setKip('okuyan');
        return true;
      },
      kaybedildi() {
        // Taken without asking: what is not stored yet is kept apart, the words the autosave has not seen included.
        const simdiki = taslak();
        const kayitli = oku(yerel);
        if (yerel.bekliyor() || !kayitli || imza(taslakIcerigi(simdiki)) !== imza(taslakIcerigi(kayitli)))
          void yerel.ayir(JSON.stringify(simdiki), 'baska-sekme');
        salt();
        setKip('okuyan');
      },
      eski() {
        void yerel.ayir(JSON.stringify(taslak()), 'baska-sekme');
        salt();
        setKip('eski');
      },
    };
    return () => {
      olaylar.current = null;
    };
  });
  const devral = async () => {
    setDevir(null);
    const r = await kilit.devral();
    if (r === 'tamam') await yeniden();
    else setDevir(r);
  };
  const zorla = async () => {
    await kilit.zorla();
    await yeniden();
  };
  const guncel = async () => {
    if (!kilit.sahip() && (await kilit.devral()) !== 'tamam') return setKip('okuyan');
    await yeniden();
  };

  const zincir = () => editor?.chain().focus();
  const [indiriliyor, setIndiriliyor] = useState(false);
  // Word export: the docx module is loaded only when asked for, the file is built in the browser
  const indir = async () => {
    if (!editor) return;
    setIndiriliyor(true);
    setWord(null);
    try {
      const modul = await import('../_cekirdek/docx-aktar.ts');
      // let the button show its new label before the pages are laid out
      await new Promise((r) => setTimeout(r, 30));
      try {
        const { bayt, uyari } = await modul.taslakAktar(editor.getJSON(), baslik.trim(), ilk.tur);
        const url = URL.createObjectURL(
          new Blob([bayt.slice().buffer as ArrayBuffer], {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          }),
        );
        const a = document.createElement('a');
        a.href = url;
        a.download = modul.dosyaAdi(baslik);
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        const W = yazim.word;
        const metin = [
          ...(uyari.icindekiler ? [W.tahmin] : []),
          ...(uyari.eksikNumara ? [W.eksikNumara] : []),
          ...(uyari.girisYok ? [W.girisYok] : []),
          ...(uyari.bosDipnot ? [W.bosDipnot.replace('{n}', String(uyari.bosDipnot))] : []),
        ];
        if (metin.length) setWord({ hata: false, metin: [W.hazir, ...metin] });
      } catch (e) {
        if (!(e instanceof modul.AktarilamayanIcerik)) throw e;
        const turler = e.turler.map(turAdi).join(', ');
        setWord({ hata: true, metin: [yazim.word.aktarilamayan.replace('{turler}', () => turler)] });
      }
    } catch {
      setWord({ hata: true, metin: [yazim.word.hata] });
    } finally {
      setIndiriliyor(false);
    }
  };
  const bicimler = useMemo(
    () =>
      [
        ['h2', tr.arac.baslik, () => zincir()?.toggleHeading({ level: 2 }).run()],
        ['h3', tr.arac.altBaslik, () => zincir()?.toggleHeading({ level: 3 }).run()],
        ['b', tr.arac.kalin, () => zincir()?.toggleBold().run()],
        ['i', tr.arac.italik, () => zincir()?.toggleItalic().run()],
        ['ul', tr.arac.liste, () => zincir()?.toggleBulletList().run()],
        ['ol', tr.arac.numarali, () => zincir()?.toggleOrderedList().run()],
        ['q', tr.arac.alinti, () => zincir()?.toggleBlockquote().run()],
      ] as const,
    [editor],
  );
  const kapali = !yazabilir;
  const araclar: Arac[] = [
    ...bicimler.map(([k, ad, yap]) => ({ ad, yap, basili: !!durum?.[k], kapali })),
    {
      ad: yazim.dipnot.ekle,
      ipucu: yazim.dipnot.kisayol,
      kisayol: 'Control+Alt+F Meta+Alt+F',
      kapali: kapali || !durum?.dipnotEklenir,
      yap: () => {
        const id = editor ? dipnotEkle(editor) : null;
        if (id !== null) dipnot.yazmayaAc(id);
      },
    },
    { ad: tr.arac.geri, yap: () => zincir()?.undo().run(), kapali, ayrac: true },
    { ad: tr.arac.ileri, yap: () => zincir()?.redo().run(), kapali },
  ];

  return (
    <div className={`kazu kazu-masa${panel ? ' panel-acik' : ''}${acikNot ? ' dipnot-acik' : ''}`}>
      <h1 className="kazu-gizli">{tr.baslik}</h1>
      <header className="kazu-ust">
        <a href="/kazu" className="kazu-marka" aria-label={yazim.ust.cikis}>
          <span className="kazu-genis">Kazuist</span>
          <span className="kazu-marka__kisa" aria-hidden="true">
            K
          </span>
        </a>
        {/* On a phone the state goes under the title, so the title keeps the width. */}
        <div className="kazu-ust__orta">
          <input
            className="kazu-baslik"
            value={baslik}
            placeholder={tr.giris.tur[ilk.tur]}
            aria-label={tr.giris.baslikEtiket}
            onChange={(e) => setBaslik(e.target.value)}
            readOnly={!yazabilir}
            maxLength={200}
          />
          <span className="kazu-durum">
            {!kaydeder || dolu || kayit === 'kaydedilemedi' ? null : tr.durum[kayit]}
            <span className="kazu-durum__kelime">
              {!kaydeder || dolu || kayit === 'kaydedilemedi' ? null : ' · '}
              {durum?.kelime.metin ?? 0} {tr.durum.kelime}
              {durum?.kelime.dipnot
                ? ` · ${yazim.dipnot.kelime.replace('{n}', String(durum.kelime.dipnot))}`
                : null}
            </span>
          </span>
        </div>
        <button
          type="button"
          className="kazu-ikincil"
          aria-label={indiriliyor ? tr.arac.hazirlaniyor : tr.arac.word}
          onClick={indir}
          disabled={indiriliyor}
        >
          <span className="kazu-genis">{indiriliyor ? tr.arac.hazirlaniyor : tr.arac.word}</span>
          <span className="kazu-dar">{yazim.ust.word}</span>
        </button>
        <button
          type="button"
          className="kazu-ikincil"
          aria-label={panel ? tr.arac.kazuKapat : tr.arac.kazuAc}
          aria-expanded={panel}
          onClick={() => {
            // The keyboard goes away before the panel takes its place.
            if (!panel && darEkran()) editor?.commands.blur();
            setPanel((p) => !p);
          }}
        >
          <span className="kazu-genis">{panel ? tr.arac.kazuKapat : tr.arac.kazuAc}</span>
          <span className="kazu-dar">{yazim.ust.kazu}</span>
        </button>
      </header>
      {kaydeder ? null : (
        <SekmeUyarisi
          eski={kip === 'eski'}
          devir={devir}
          onDevral={() => void devral()}
          onZorla={() => void zorla()}
          onGuncel={() => void guncel()}
          taslak={taslak}
        />
      )}
      {kaydeder ? <HesapCubugu tur="taslak" durum={hesap.durum} islem={hesap.islem} /> : null}
      {kaydeder ? <DoluUyarisi dolu={dolu} taslak={taslak} /> : null}
      {word ? (
        <div
          className={`kazu-word${word.hata ? ' kazu-word--hata' : ''}`}
          role={word.hata ? 'alert' : 'status'}
        >
          <p>{word.metin.join(' ')}</p>
          <button type="button" className="kazu-ikincil" onClick={() => setWord(null)}>
            {yazim.word.kapat}
          </button>
        </div>
      ) : null}
      <AracCubugu etiket={tr.arac.etiket} araclar={araclar} />
      {editor && yazabilir && dipnot.acik && acikNot ? (
        <DipnotCubugu
          key={acikNot.id}
          sira={acikNot.sira}
          icerik={acikNot.icerik}
          odak={dipnot.acik.odak}
          onDegisti={(c) => dipnotYaz(editor, acikNot.id, c)}
          onDon={() => {
            dipnot.kapat();
            dipnotaDon(editor, acikNot.id);
          }}
          onSil={() => {
            dipnot.kapat();
            dipnotSil(editor, acikNot.id);
            editor.view.focus();
          }}
        />
      ) : null}
      <div className="kazu-govde">
        {/* Read only, nothing inside takes the keyboard: the page itself must, so it can be scrolled. */}
        <div className="kazu-sayfa" tabIndex={yazabilir ? undefined : 0}>
          {kaydeder && !dolu ? (
            <YedekSatiri hesapta={hesap.durum?.t === 'kaydedildi'} taslak={taslak} />
          ) : null}
          <EditorContent editor={editor} />
          {durum?.notlar.length ? (
            <section className="kazu-notlar" aria-labelledby="kazu-notlar-baslik">
              <h2 id="kazu-notlar-baslik">{yazim.dipnot.liste}</h2>
              <ol>
                {durum.notlar.map((n) => (
                  <li key={n.id}>
                    <button type="button" onClick={() => dipnot.yazmayaAc(n.id)} disabled={!yazabilir}>
                      <span className="kazu-notlar__no">{n.sira}</span>
                      <span>{n.metin.trim() || yazim.dipnot.bos}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
        {panel && yazabilir ? (
          <KazuPanel tur={ilk.tur} govde={govde} baslik={baslik} calisma={calisma} setCalisma={setCalisma} />
        ) : null}
      </div>
    </div>
  );
}
