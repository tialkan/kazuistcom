'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import tr from '@kazuist/i18n/tr/kazu.json';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { BOS_CALISMA, type Calisma, type PmDugum } from '../_cekirdek/analiz.ts';
import { kayitci, type KayitDurumu } from '../_cekirdek/kayitci.ts';
import { bagi, imza, yerelKopya, type Bag, type Icerik, type YerelKopya } from '../_cekirdek/hesap.ts';
import { cevaplariCoz } from '../_cekirdek/yorum.ts';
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
import { dipnotsuz, kelimeler, taninmayanIcerik } from '../_editor/icerik.ts';
import { kimliklendir } from '../_editor/kimlik.ts';
import { useDipnot } from '../_editor/useDipnot.ts';
import { HesapCubugu, HesaptanAc, useHesap } from './Hesap.tsx';
import { KazuPanel } from './KazuPanel.tsx';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';

type Tur = keyof typeof tr.iskelet;
// `calisma` holds the panel's work (claim card, sources, cases, rounds, checks); older drafts only had `iddia`.
type Taslak = { tur: Tur; baslik: string; govde: unknown; calisma?: Calisma; iddia?: Calisma['iddia'] };

// The browser holds the working copy; the account copy is optional and follows it (hesap.ts, ADR-0042).
const ANAHTAR = 'kazu.taslak.v1';
const TURLER = Object.keys(tr.iskelet) as Tur[];

type Uygula = (i: Icerik, bag: Bag) => boolean;
const oku = (yerel: YerelKopya) => yerel.oku() as Taslak | null;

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
 * Another draft replaces the only one saved here, so ask first, unless the account holds the same text. Read again:
 * another tab may have saved since.
 */
function ezmeOnayi(yerel: YerelKopya): boolean {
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

export function YazimMasasi({ hesapAcik }: { hesapAcik: boolean }) {
  const [taslak, setTaslak] = useState<Taslak | null>(null);
  const [kayitli, setKayitli] = useState<Taslak | null>(null);
  const [hazir, setHazir] = useState(false);
  const [surum, setSurum] = useState(0);
  const [yerel] = useState(() => yerelKopya(ANAHTAR));
  useEffect(() => {
    setKayitli(oku(yerel));
    setHazir(true);
  }, [yerel]);
  if (!hazir) return <div className="kazu" />;
  /** Opens a text of the account; the desk is built again around it. */
  const uygula = (i: Icerik, bag: Bag) => {
    const t = icerikten(i);
    if (!t || !yerel.yaz(t, bag)) return false;
    setTaslak(t);
    setSurum((n) => n + 1);
    return true;
  };
  if (!taslak)
    return <Giris kayitli={kayitli} onBasla={setTaslak} yerel={yerel} uygula={hesapAcik ? uygula : null} />;
  // The editor would open unknown content as an empty page and save that over it, so it is not built at all.
  const yabanci = acilamayan(taslak.govde);
  if (yabanci.length) return <Acilamadi turler={yabanci} onDon={() => setTaslak(null)} />;
  return <Masa key={surum} ilk={taslak} yerel={yerel} hesapAcik={hesapAcik} uygula={uygula} />;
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

function Giris({
  kayitli,
  onBasla,
  yerel,
  uygula,
}: {
  kayitli: Taslak | null;
  onBasla: (t: Taslak) => void;
  yerel: YerelKopya;
  /** Null while storing in the account is off. */
  uygula: Uygula | null;
}) {
  const [tur, setTur] = useState<Tur>('makale');
  const [baslik, setBaslik] = useState('');
  return (
    <div className="kazu kazu-giris">
      <section className="kazu-giris__kutu">
        <aside className="kazu-giris__yol" aria-labelledby="kazu-giris-yol">
          <h2 id="kazu-giris-yol">{tr.giris.yolBaslik}</h2>
          <p className="kazu-soluk">{tr.giris.yolAlt}</p>
          <Link href="/kazu/yol" className="kazu-ikincil kazu-yol__bag">
            {tr.giris.yol}
          </Link>
        </aside>
        <h1>{tr.giris.soru}</h1>
        <p className="kazu-soluk">{tr.giris.alt}</p>
        <div className="kazu-turler" role="radiogroup" aria-label={tr.giris.soru}>
          {TURLER.map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={tur === t}
              className={tur === t ? 'secili' : ''}
              onClick={() => setTur(t)}
            >
              {tr.giris.tur[t]}
            </button>
          ))}
        </div>
        <label className="kazu-alan">
          <span>{tr.giris.baslikEtiket}</span>
          <input value={baslik} onChange={(e) => setBaslik(e.target.value)} maxLength={200} />
          <small className="kazu-soluk">{tr.giris.baslikIpucu}</small>
        </label>
        <div className="kazu-giris__eylem">
          <button
            type="button"
            className="kazu-birincil"
            onClick={() => {
              if (!ezmeOnayi(yerel)) return;
              yerel.yeni();
              onBasla({ tur, baslik: baslik.trim(), govde: iskelet(tur), calisma: BOS_CALISMA });
            }}
          >
            {tr.giris.basla}
          </button>
          {kayitli ? (
            <button type="button" className="kazu-ikincil" onClick={() => onBasla(oku(yerel) ?? kayitli)}>
              {tr.giris.devam}
            </button>
          ) : null}
        </div>
        {uygula ? <HesaptanAc tur="taslak" onAc={(b) => !ezmeOnayi(yerel) || uygula(b, bagi(b))} /> : null}
      </section>
      <Kolaj ad="kazu" className="kolaj kazu-kolaj" boyut="(min-width: 60rem) 34rem, 10rem" />
    </div>
  );
}

function Masa({
  ilk,
  yerel,
  hesapAcik,
  uygula,
}: {
  ilk: Taslak;
  yerel: YerelKopya;
  hesapAcik: boolean;
  uygula: Uygula;
}) {
  const [baslik, setBaslik] = useState(ilk.baslik);
  const [calisma, setCalisma] = useState<Calisma>({
    ...BOS_CALISMA,
    ...ilk.calisma,
    iddia: ilk.calisma?.iddia ?? ilk.iddia ?? BOS_CALISMA.iddia,
    yorumlar: cevaplariCoz(ilk.calisma?.yorumlar),
  });
  // Blocks written before they had ids get them now; the Kazu panel reads the running text, without footnotes.
  const [icerik] = useState(() => (ilk.govde ? kimliklendir(ilk.govde as PmDugum) : null));
  const [govde, setGovde] = useState<PmDugum | null>(() => (icerik ? dipnotsuz(icerik) : null));
  const [panel, setPanel] = useState(true);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: eklentiler(tr.yazi.yerTutucu),
    content: icerik,
    editorProps: {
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
  const dipnot = useDipnot(editor);
  const acikNot = durum?.notlar.find((n) => n.id === dipnot.acik?.id);

  const taslak = (): Taslak => ({ tur: ilk.tur, ...son.current, govde: editor?.getJSON() ?? ilk.govde });
  /** Another text took the place of this one: a late autosave of this desk must not write the old one back. */
  const degisti = useRef(false);
  const hesap = useHesap(hesapAcik, {
    tur: 'taslak',
    yerel,
    govde: taslak,
    icerik: () => taslakIcerigi(taslak()),
    uygula: (i, bag) => (degisti.current = uygula(i, bag)),
  });
  const hesapIslem = hesap.islem;
  const [kayit, setKayit] = useState<KayitDurumu>('bekliyor');
  // What an autosave writes: always the latest values, so typing in the title or the panel restarts no timer.
  const son = useRef({ baslik, calisma });
  const kayitciRef = useRef<ReturnType<typeof kayitci> | null>(null);
  useEffect(() => {
    if (!editor) return;
    const k = kayitci(() => {
      if (degisti.current) return true;
      const g = editor.getJSON();
      setGovde(dipnotsuz(g as PmDugum)); // the panel reads the same version that is saved
      const oldu = yerel.yaz({ tur: ilk.tur, ...son.current, govde: g });
      hesapIslem.current?.degisti();
      return oldu;
    }, setKayit);
    kayitciRef.current = k;
    k.degisti();
    // Mobile browsers may end a hidden page without another event.
    const gizlendi = () => {
      if (document.visibilityState === 'hidden') k.simdi();
    };
    editor.on('update', k.degisti);
    window.addEventListener('pagehide', k.simdi);
    document.addEventListener('visibilitychange', gizlendi);
    return () => {
      k.simdi();
      kayitciRef.current = null;
      editor.off('update', k.degisti);
      window.removeEventListener('pagehide', k.simdi);
      document.removeEventListener('visibilitychange', gizlendi);
    };
  }, [editor, ilk.tur, yerel, hesapIslem]);
  useEffect(() => {
    if (son.current.baslik === baslik && son.current.calisma === calisma) return;
    son.current = { baslik, calisma };
    kayitciRef.current?.degisti();
  }, [baslik, calisma]);

  const zincir = () => editor?.chain().focus();
  const [indiriliyor, setIndiriliyor] = useState(false);
  /** What the last download left to say: why there is no file, or what to check in it. */
  const [word, setWord] = useState<{ hata: boolean; metin: string[] } | null>(null);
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
  const araclar = useMemo(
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

  return (
    <div className={`kazu kazu-masa${panel ? ' panel-acik' : ''}${acikNot ? ' dipnot-acik' : ''}`}>
      <header className="kazu-ust">
        <a href="/kazu" className="kazu-marka">
          Kazuist
        </a>
        <input
          className="kazu-baslik"
          value={baslik}
          placeholder={tr.giris.tur[ilk.tur]}
          aria-label={tr.giris.baslikEtiket}
          onChange={(e) => setBaslik(e.target.value)}
          maxLength={200}
        />
        <span className="kazu-durum">
          {kayit === 'kaydedilemedi' ? null : `${tr.durum[kayit]} · `}
          {durum?.kelime.metin ?? 0} {tr.durum.kelime}
          {durum?.kelime.dipnot
            ? ` · ${yazim.dipnot.kelime.replace('{n}', String(durum.kelime.dipnot))}`
            : null}
        </span>
        <button type="button" className="kazu-ikincil" onClick={indir} disabled={indiriliyor}>
          {indiriliyor ? tr.arac.hazirlaniyor : tr.arac.word}
        </button>
        <button
          type="button"
          className="kazu-ikincil"
          aria-expanded={panel}
          onClick={() => setPanel((p) => !p)}
        >
          {panel ? tr.arac.kazuKapat : tr.arac.kazuAc}
        </button>
      </header>
      <div role="alert">
        {kayit === 'kaydedilemedi' ? <p className="kazu-uyari">{tr.durum.kaydedilemedi}</p> : null}
      </div>
      <HesapCubugu tur="taslak" durum={hesap.durum} islem={hesap.islem} />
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
      <div className="kazu-arac" role="toolbar" aria-label={tr.arac.etiket}>
        {araclar.map(([k, ad, f]) => (
          <button key={k} type="button" aria-pressed={!!durum?.[k]} onClick={f} title={ad}>
            {ad}
          </button>
        ))}
        <button
          type="button"
          title={yazim.dipnot.kisayol}
          aria-keyshortcuts="Control+Alt+F Meta+Alt+F"
          disabled={!durum?.dipnotEklenir}
          onClick={() => {
            const id = editor ? dipnotEkle(editor) : null;
            if (id !== null) dipnot.yazmayaAc(id);
          }}
        >
          {yazim.dipnot.ekle}
        </button>
        <span className="kazu-ayrac" />
        <button type="button" onClick={() => zincir()?.undo().run()}>
          {tr.arac.geri}
        </button>
        <button type="button" onClick={() => zincir()?.redo().run()}>
          {tr.arac.ileri}
        </button>
      </div>
      {editor && dipnot.acik && acikNot ? (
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
        <div className="kazu-sayfa">
          <EditorContent editor={editor} />
          {durum?.notlar.length ? (
            <section className="kazu-notlar" aria-labelledby="kazu-notlar-baslik">
              <h2 id="kazu-notlar-baslik">{yazim.dipnot.liste}</h2>
              <ol>
                {durum.notlar.map((n) => (
                  <li key={n.id}>
                    <button type="button" onClick={() => dipnot.yazmayaAc(n.id)}>
                      <span className="kazu-notlar__no">{n.sira}</span>
                      <span>{n.metin.trim() || yazim.dipnot.bos}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
        {panel ? (
          <KazuPanel tur={ilk.tur} govde={govde} baslik={baslik} calisma={calisma} setCalisma={setCalisma} />
        ) : null}
      </div>
    </div>
  );
}
