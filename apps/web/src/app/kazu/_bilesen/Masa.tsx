'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import tr from '@kazuist/i18n/tr/kazu.json';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import { BOS_CALISMA, calismaBos, type Calisma, type PmDugum } from '../_cekirdek/analiz.ts';
import { imza, type Icerik } from '../_cekirdek/hesap.ts';
import { kayitci, type KayitDurumu } from '../_cekirdek/kayitci.ts';
import { sonYazilan } from '../_cekirdek/masa-isi.ts';
import { atlananCevap, cevaplariCoz } from '../_cekirdek/yorum.ts';
import { AracCubugu, type Arac, type AracOdagi } from '../_editor/AracCubugu.tsx';
import { BASLIKLAR, seviye } from '../_editor/baslik.ts';
import {
  dipnotaDon,
  dipnotEkle,
  dipnotEklenebilir,
  dipnotlar,
  dipnotSil,
  dipnotYaz,
} from '../_editor/dipnot.ts';
import { DipnotCubugu } from '../_editor/DipnotCubugu.tsx';
import { eklentiler } from '../_editor/eklentiler.ts';
import { darEkran, useGorunenAlan } from '../_editor/gorunen-alan.ts';
import { bolumYeri, kelimeler, yaziVar } from '../_editor/icerik.ts';
import { kimliklendir } from '../_editor/kimlik.ts';
import { DoluUyarisi, SekmeUyarisi, YedekSatiri, type Devir } from '../_editor/Koruma.tsx';
import type { SekmeKilidi } from '../_editor/sekme.ts';
import type { TaslakKaydi } from '../_editor/taslak-kaydi.ts';
import { imlecIzle, imlecOku } from '../_editor/imlec.ts';
import { useDipnot } from '../_editor/useDipnot.ts';
import { bosRapor, panoyuCevir, type PanoRaporu } from '../_editor/pano.ts';
import { dusenler } from '../_editor/yapistirma.ts';
import { icerikten, taslakIcerigi, turAdi, type Uygula } from './acilis.ts';
import { HesapCubugu, useHesap } from './Hesap.tsx';
import { usePanelBoyu } from './panel-boyu.ts';
import { KazuPanel } from './KazuPanel.tsx';
import { oku, tarihYaz, type MasaOlaylari, type Taslak } from './taslak.ts';

/** Id of the line that tells how to leave the text by keyboard. */
const IPUCU = 'kazu-klavye-ipucu';
/** What an empty section says: the ones that are written last tell so, the line being written invites. */
const bolumIpucu = ({ editor, pos, hasAnchor }: { editor: Editor; pos: number; hasAnchor: boolean }) => {
  const yer = bolumYeri(editor.state.doc, pos);
  const son = yer?.bos ? sonYazilan(yer.baslik) : null;
  return son ? tr.yazi[son] : hasAnchor ? tr.yazi.yerTutucu : '';
};
/** Room left under the line being written when the on-screen keyboard opens, about one line. */
const SATIR = 24;
/** How long a handover waits for the account copy before letting go of the draft. */
const HESAP_BEKLE = 2_000;

export function Acilamadi({ turler, onDon }: { turler: string[]; onDon: () => void }) {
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

export function Masa({
  ilk,
  acilisSozu,
  yerel,
  kilit,
  olaylar,
  yeniden,
  hesapAcik,
  uygula,
}: {
  ilk: Taslak;
  /** What opening a file said, for the start screen that goes away with it. */
  acilisSozu: string | null;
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
    yorumlar: cevaplariCoz(ilk.calisma?.yorumlar, [ilk.baslik, ilk.iddia, ilk.calisma, ilk.govde]),
  });
  // Blocks written before they had ids get them now.
  const [icerik] = useState(() => (ilk.govde ? kimliklendir(ilk.govde as PmDugum) : null));
  const [govde, setGovde] = useState<PmDugum | null>(() => icerik);
  // Beside the text on a wide screen. On a narrow one it takes half of the page from the text, so it starts as one line
  // with the next job, and the student opens it (kazu.css). The desk is never drawn on the server.
  const [panel, setPanel] = useState(() => !darEkran());
  const paneliAc = () => {
    // The keyboard goes away before the panel takes its place.
    if (darEkran()) editor?.commands.blur();
    setPanel(true);
  };
  const panelGenis = usePanelBoyu();
  /** What the opening, the last download or paste left to say: why there is no file, what to check, what was left out. */
  const [word, setWord] = useState<{ hata: boolean; metin: string[] } | null>(() => {
    const n = atlananCevap(ilk.calisma?.yorumlar);
    const metin = [
      ...(acilisSozu ? [acilisSozu] : []),
      ...(n ? [tr.sor.atlanan.replace('{n}', String(n))] : []),
    ];
    return metin.length ? { hata: false, metin } : null;
  });
  /** What the last rewrite of a clipboard found; read right after by the paste or the drop it belongs to. */
  const pano = useRef<PanoRaporu | null>(null);
  /** Say what a paste could not bring or changed. Always false: the paste itself goes on. */
  const bildirDusen = (veri: DataTransfer | null) => {
    // Without HTML, or pasted as plain text, only what was on the clipboard can be counted.
    const r = pano.current ?? {
      ...bosRapor(),
      ...(veri ? dusenler(veri.getData('text/html'), veri.files) : {}),
    };
    pano.current = null;
    // Pictures copied as files come with no HTML to count them in.
    if (veri && !veri.getData('text/html')) r.gorsel = dusenler('', veri.files).gorsel;
    const P = yazim.yapistirma;
    const say = (metin: string, n: number) => (n ? [metin.replace('{n}', String(n))] : []);
    const liste = [
      ...say(P.tablo, r.tablo),
      ...say(P.gorsel, r.gorsel),
      ...say(P.formul, r.formul),
      ...say(P.kutu, r.kutu),
    ].join(', ');
    const metin = [
      ...(liste ? [P.metin.replace('{liste}', () => liste)] : []),
      ...say(P.yorum, r.yorum),
      ...say(P.silinen, r.silinen),
      ...say(P.bosDipnot, r.bosDipnot),
      ...say(P.sonNot, r.sonNot),
      ...say(P.derinBaslik, r.derinBaslik),
      ...say(P.liste, r.liste),
      ...(r.libre ? [P.libre] : []),
    ];
    if (metin.length) setWord({ hata: false, metin });
    return false;
  };
  const arac = useRef<AracOdagi>(null);
  const cikiyor = useRef(false);
  /**
   * Two ways out of the text that change nothing in it. Alt+F10 goes to the toolbar. In a list Tab moves the item, so
   * after Escape the next Tab is left to the browser: true keeps it from the editor.
   */
  const klavye = (e: KeyboardEvent): boolean => {
    if (e.key === 'F10' && e.altKey) {
      e.preventDefault();
      arac.current?.odakla();
      return true;
    }
    const cik = cikiyor.current && e.key === 'Tab';
    if (e.key !== 'Shift') cikiyor.current = e.key === 'Escape';
    return cik;
  };
  const editor = useEditor({
    immediatelyRender: false,
    extensions: eklentiler(bolumIpucu),
    content: icerik,
    editable: kilit.sahip(),
    editorProps: {
      transformPastedHTML: (html) => {
        const { html: temiz, rapor } = panoyuCevir(html);
        pano.current = rapor;
        return temiz;
      },
      handlePaste: (_, e) => bildirDusen(e.clipboardData),
      handleDrop: (_, e) => bildirDusen((e as DragEvent).dataTransfer),
      handleDOMEvents: { keydown: (_, e) => klavye(e) },
      attributes: {
        class: 'kazu-metin',
        spellcheck: 'true',
        lang: 'tr',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': tr.yazi.etiket,
        'aria-describedby': IPUCU,
        'aria-keyshortcuts': 'Alt+F10',
      },
    },
  });
  const durum = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            baslik: BASLIKLAR.find((n) => e.isActive('heading', { level: seviye(n) })) ?? 0,
            b: e.isActive('bold'),
            i: e.isActive('italic'),
            ul: e.isActive('bulletList'),
            ol: e.isActive('orderedList'),
            q: e.isActive('blockquote'),
            madde: e.isActive('listItem'),
            kelime: kelimeler(e.state.doc),
            yaziVar: yaziVar(e.state.doc),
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
  // The text takes the focus as soon as it opens (WCAG 2.4.3): the first empty paragraph of a section that
  // is not written last, or the end of a full text. A tab that only reads puts it on the page, which can then be scrolled.
  const sayfa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!editor) return;
    if (!editor.isEditable) return sayfa.current?.focus();
    const { doc } = editor.state;
    const boslar: number[] = [];
    doc.descendants((d, p) => {
      if (d.type.name === 'paragraph' && !d.content.size) boslar.push(p);
    });
    const yer = boslar.find((p) => !sonYazilan(bolumYeri(doc, p)?.baslik ?? '')) ?? boslar[0];
    // Back where the student was, when the page was only reloaded or left for a moment.
    editor.commands.focus(imlecOku(doc) ?? (yer === undefined ? 'end' : yer + 1));
  }, [editor]);
  useEffect(() => (editor ? imlecIzle(editor, () => location.hash === '#masa') : undefined), [editor]);
  // The on-screen keyboard and the panel do not fit on a phone together: while the text is written it gets the room.
  useGorunenAlan(
    useCallback(
      (klavye: boolean) => {
        if (!editor?.isFocused) return;
        if (!klavye || !darEkran()) return void editor.commands.scrollIntoView();
        flushSync(() => setPanel(false));
        // The line being written goes to the bottom, so the room that is left shows what was written before it.
        const s = sayfa.current;
        if (!s) return;
        s.scrollTop -=
          s.getBoundingClientRect().bottom -
          editor.view.coordsAtPos(editor.state.selection.head).bottom -
          SATIR;
      },
      [editor],
    ),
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
        if (oldu) tarihYaz();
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
      async kapat() {
        // A desk that only reads has nothing of its own to store.
        if (!editor?.isEditable || degisti.current) return true;
        kayitciRef.current?.simdi();
        const oldu = await yerel.yaz(taslak());
        if (!oldu) setDolu(true);
        return oldu;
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
  const wordDugmesi = useRef<HTMLButtonElement>(null);
  // Word export: the docx module is loaded only when asked for, the file is built in the browser
  const indir = async () => {
    if (!editor || indiriliyor) return;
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
        ['b', tr.arac.kalin, () => zincir()?.toggleBold().run()],
        ['i', tr.arac.italik, () => zincir()?.toggleItalic().run()],
        ['ul', tr.arac.liste, () => zincir()?.toggleBulletList().run()],
        ['ol', tr.arac.numarali, () => zincir()?.toggleOrderedList().run()],
        ['q', tr.arac.alinti, () => zincir()?.toggleBlockquote().run()],
      ] as const,
    [editor],
  );
  const kapali = !yazabilir;
  const basliklar: Arac[] = BASLIKLAR.map((n) => {
    // The first two carry the name of what they make; the level is the one of Word.
    const duzey = yazim.baslik.duzey.replace('{n}', String(n));
    const yazi = n === 1 ? yazim.baslik.bolum : n === 2 ? yazim.baslik.alt : null;
    return {
      ad: yazi ? `${yazi}, ${duzey}` : duzey,
      ...(yazi ? { yazi } : {}),
      ...(n > 2 ? { ek: true } : {}),
      ipucu: yazim.baslik.kisayol.replaceAll('{n}', String(n)),
      kisayol: `Control+Alt+${n} Meta+Alt+${n}`,
      basili: durum?.baslik === n,
      kapali,
      yap: () =>
        zincir()
          ?.toggleHeading({ level: seviye(n) })
          .run(),
    };
  });
  const araclar: Arac[] = [
    ...basliklar,
    ...bicimler.map(([k, ad, yap], i) => ({
      ad,
      yap,
      basili: !!durum?.[k],
      kapali,
      ayrac: i === 0,
      ek: i > 0,
    })),
    {
      ad: yazim.dipnot.ekle,
      ipucu: yazim.dipnot.kisayol,
      kisayol: 'Control+Alt+F Meta+Alt+F',
      ek: true,
      kapali: kapali || !durum?.dipnotEklenir,
      yap: () => {
        const id = editor ? dipnotEkle(editor) : null;
        if (id !== null) dipnot.yazmayaAc(id);
      },
    },
    { ad: tr.arac.geri, yap: () => zincir()?.undo().run(), kapali, ayrac: true, ek: true },
    { ad: tr.arac.ileri, yap: () => zincir()?.redo().run(), kapali, ek: true },
  ];

  return (
    <div
      className={`kazu kazu-masa${panel ? ' panel-acik' : ''}${panelGenis ? ' panel-genis' : ''}${acikNot ? ' dipnot-acik' : ''}`}
    >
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
          // Not `disabled`: that would drop the focus to the start of the page.
          aria-disabled={indiriliyor}
          ref={wordDugmesi}
        >
          <span className="kazu-genis">{indiriliyor ? tr.arac.hazirlaniyor : tr.arac.word}</span>
          <span className="kazu-dar">{yazim.ust.word}</span>
        </button>
        <button
          type="button"
          className="kazu-ikincil"
          aria-label={panel ? tr.arac.kazuKapat : tr.arac.kazuAc}
          aria-expanded={panel}
          onClick={() => (panel ? setPanel(false) : paneliAc())}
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
          <button
            type="button"
            className="kazu-ikincil"
            onClick={() => {
              setWord(null);
              wordDugmesi.current?.focus();
            }}
          >
            {yazim.word.kapat}
          </button>
        </div>
      ) : null}
      <AracCubugu
        ref={arac}
        etiket={tr.arac.etiket}
        araclar={araclar}
        fazla={{ ac: tr.arac.fazla, kapat: tr.arac.az }}
        onCik={() => editor?.commands.focus()}
      />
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
        <div className="kazu-sayfa" ref={sayfa} tabIndex={yazabilir ? undefined : 0}>
          {/* An empty desk has nothing to back up. */}
          {kaydeder && !dolu && (durum?.yaziVar || !calismaBos(calisma)) ? (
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
        {yazabilir ? (
          <KazuPanel
            tur={ilk.tur}
            govde={govde}
            baslik={baslik}
            calisma={calisma}
            setCalisma={setCalisma}
            acikMi={panel}
            onAc={paneliAc}
          />
        ) : null}
      </div>
      <p id={IPUCU} className={`kazu-klavye${durum?.madde ? ' kazu-klavye--liste' : ''}`} hidden={!yazabilir}>
        {durum?.madde ? `${yazim.klavye.liste} ` : null}
        {yazim.klavye.arac}
      </p>
    </div>
  );
}
