'use client';

import { useEffect, useId, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  bolumler,
  bolumMetni,
  otomatikKontroller,
  RAKIP_SORULARI,
  type Calisma,
  type KaynakNotu,
  type PmDugum,
  type Vaka,
} from '../_cekirdek/analiz.ts';
import { BOS_BEYAN, okunanBolumler } from '../_cekirdek/beyan.ts';
import { hukukDisi, type Disiplin } from '../_cekirdek/disiplin.ts';
import type { GorevId } from '../_cekirdek/istem.ts';
import { bekleyenler } from '../_cekirdek/duzeltme.ts';
import { masaIsleri, type MasaAdimi, type MasaIsAdi } from '../_cekirdek/masa-isi.ts';
import { siradakiEkran } from '../_cekirdek/yol-sorusu.ts';
import { coz, disiplini, konuBulunur, yolSeridi, yontemi, type Yolculuk } from '../_cekirdek/yolculuk.ts';
import type { Alan as KazuAlani } from '../_cekirdek/yorum.ts';
import { doldur, metin } from './asama-metni.ts';
import { Beyan } from './Beyan.tsx';
import { DisiplinSec } from './Disiplin.tsx';
import { DuzeltmeListesi, duzeltmeSayaci, useDuzeltmeler } from './DuzeltmeListesi.tsx';
import { KazuyaSor } from './KazuyaSor.tsx';
import { KuralIsi } from './Kural.tsx';
import { useYorumAcik } from './yorum-acik.tsx';
import { MASA_ADIMI } from './masa-adimi.ts';
import { OradaAc } from './OradaAc.tsx';
import { YOL_ANAHTARI } from './yol-anahtari.ts';

const P = tr.panel;
type Adim = keyof typeof P.asama;

interface Yoldan {
  disiplin: Disiplin | null;
  soru: string;
  /** Changes hints only; it is not sent with a question to Kazu. */
  nitel: boolean;
  /** Where the student is on the road map: the stage of the desk, or an earlier one with its question. */
  yer: { ad: string; n: number; t: number } | { is: string } | null;
}
const YOLDAN_YOK: Yoldan = { disiplin: null, soru: '', nitel: false, yer: null };
/** The stages the desk is a tool of. */
const MASADA: ReadonlySet<string> = new Set(['yazim', 'teslim']);
function yoldakiYer(y: Yolculuk): Yoldan['yer'] {
  const s = yolSeridi(y);
  const a = s?.duraklar[0];
  if (!s || !a) return null;
  if (MASADA.has(a.id)) return { ad: metin(a.id, y).ad, n: s.biten, t: s.toplam };
  const e = siradakiEkran(a.id, y);
  const ekran = tr.yol.soru.ekran as Record<string, Record<string, { soru: string }>>;
  return { is: konuBulunur(y) ? tr.yol.konuAra.baslik : (ekran[e.metin]?.[e.id]?.soru ?? metin(a.id, y).ad) };
}
/**
 * The field and the research question of the journey in the same browser, so a thesis student is not asked twice. Read,
 * never written.
 */
function yoldan(): Yoldan {
  try {
    const y = coz(localStorage.getItem(YOL_ANAHTARI));
    return y
      ? {
          disiplin: disiplini(y),
          soru: (y.alanlar['konu.soru'] ?? '').trim(),
          nitel: yontemi(y) === 'nitel',
          yer: yoldakiYer(y),
        }
      : YOLDAN_YOK;
  } catch {
    return YOLDAN_YOK;
  }
}

/** The step that was open last in this browser. */
function sonAdim(): MasaAdimi | '1' {
  try {
    const s = localStorage.getItem(MASA_ADIMI);
    if (s === 'duzeltme' || (s && s in P.asama)) return s as MasaAdimi | '1';
  } catch {
    // blocked storage remembers no step
  }
  return '2';
}

/** Kazu panel: the eight steps of docs/kazu/danismanlik-ilkeleri.md, each leaving something checkable. */
export function KazuPanel({
  tur,
  govde,
  baslik,
  calisma,
  setCalisma,
  acikMi,
  onAc,
}: {
  tur: keyof typeof tr.iskelet;
  govde: PmDugum | null;
  baslik: string;
  calisma: Calisma;
  setCalisma: Dispatch<SetStateAction<Calisma>>;
  /** Closed, it is one line with the next job, on a narrow screen only (kazu.css). */
  acikMi: boolean;
  onAc: () => void;
}) {
  const [acik, setAcikAdim] = useState(sonAdim);
  const icerik = useId();
  const setAcik = (n: MasaAdimi | '1') => {
    setAcikAdim(n);
    try {
      localStorage.setItem(MASA_ADIMI, n);
    } catch {
      // the next visit starts at the second step
    }
  };
  const guncelle = (p: Partial<Calisma>) => setCalisma({ ...calisma, ...p });
  const [yol, setYol] = useState(YOLDAN_YOK);
  useEffect(() => {
    if (tur !== 'tez') return;
    const oku = () => setYol(yoldan());
    oku();
    // The road map may be open in another tab.
    window.addEventListener('storage', oku);
    return () => window.removeEventListener('storage', oku);
  }, [tur]);
  const disiplin = calisma.disiplin ?? yol.disiplin;
  const duzeltme = useDuzeltmeler();
  // What goes to the model: until a field is chosen the instruction stays as it was before the question existed.
  const baskaAlan = hukukDisi(disiplin);
  // What stands on the page: nobody is taken for a law student without having said so.
  const hukuk = disiplin === 'hukuk';
  // The sixth step is a hard case in law and a rival explanation elsewhere. Without a field it asks for one, unless
  // there is work of the time when everybody got the hard case.
  const alansiz = !disiplin && !calisma.vakalar.length && !calisma.yorumlar?.vaka;
  const iskelet = Object.values(tr.iskelet[tur]);
  const { 3: birinci, 4: ikinci, 5: ucuncu } = tr.iskelet.tez;
  const isler = govde
    ? masaIsleri({
        c: calisma,
        govde,
        baslik,
        disiplin,
        iskelet,
        geciciler: [birinci, ikinci, ucuncu],
        elle: Object.keys(P.kontrol.el),
        bekleyen: bekleyenler(duzeltme.satirlar).length,
        soruYolda: !!yol.soru,
      })
    : null;
  const siradaki = isler?.[0];
  /** The revision rounds are never known to be over; every other step says so itself. */
  const bitti = (n: Adim) => n === '1' || (!!isler && n !== '7' && !isler.some((i) => i.adim === n));
  const disiplinSec = (d: Disiplin | null) =>
    setCalisma((s) => {
      const yeni = { ...s };
      if (d) yeni.disiplin = d;
      else delete yeni.disiplin;
      return yeni;
    });
  /** The answer is merged into the latest work, so nothing typed while Kazu was reading is lost. */
  const kazu = (gorev: GorevId, alanlar: KazuAlani[], anahtar: string = gorev) => (
    <KazuyaSor
      key={anahtar}
      gorev={gorev}
      alanlar={alanlar}
      baglam={[
        tr.giris.tur[tur],
        ...(disiplin ? [`${tr.disiplin.etiket}: ${tr.disiplin.ad[disiplin]}`] : []),
      ].join('. ')}
      {...(baskaAlan ? { dal: { hukukDisi: true as const } } : {})}
      cevap={calisma.yorumlar?.[anahtar]}
      onCevap={(c) => setCalisma((s) => ({ ...s, yorumlar: { ...s.yorumlar, [anahtar]: c } }))}
    />
  );
  const isMetni = siradaki ? P.is.metin[siradaki.is].replace('{ad}', () => siradaki.ad ?? '') : P.is.bitti;
  const iseGit = () => {
    if (!siradaki) return;
    setAcik(siradaki.adim);
    // The step opens below the list; on a phone it is out of sight.
    requestAnimationFrame(() => {
      const e =
        document.getElementById(masaAlani(siradaki.is === 'sorunYoldan' ? 'sorun' : siradaki.is)) ??
        document.getElementById(icerik);
      e?.focus({ preventScroll: true });
      e?.scrollIntoView({ block: 'start' });
    });
  };
  if (!acikMi)
    return isler ? (
      <button
        type="button"
        className="kazu-serit"
        onClick={() => {
          onAc();
          iseGit();
        }}
      >
        <strong>{P.is.baslik}:</strong> <span>{isMetni}</span>
      </button>
    ) : null;
  return (
    <aside className="kazu-panel" aria-label={P.baslik}>
      <h2>{P.baslik}</h2>
      <div className="yol-masa">
        {yol.yer ? (
          'is' in yol.yer ? (
            <>
              <p>
                <strong>{P.is.yolda}:</strong> <a href="/kazu/yol">{yol.yer.is}</a>
              </p>
              <p className="kazu-soluk">{P.is.once}</p>
            </>
          ) : (
            <p className="kazu-soluk">{doldur(P.is.yer, yol.yer)}</p>
          )
        ) : null}
        {isler ? (
          <p>
            <strong>{yol.yer ? P.is.masada : P.is.baslik}:</strong>
            {siradaki ? (
              <button type="button" className="kazu-metin-dugme" onClick={iseGit}>
                {isMetni}
              </button>
            ) : (
              <span>{isMetni}</span>
            )}
          </p>
        ) : null}
        <p>
          {/* A full navigation, like the mark in the bar: the desk stores what is not stored yet. */}
          {tur === 'tez' ? <a href="/kazu/yol">{P.is.yol}</a> : null}
          <button
            type="button"
            className="kazu-metin-dugme"
            aria-current={acik === 'duzeltme' ? 'step' : undefined}
            onClick={() => setAcik('duzeltme')}
          >
            {tr.duzeltme.baslik} ({duzeltmeSayaci(duzeltme)})
          </button>
        </p>
      </div>
      <KuralIsi />
      <DisiplinSec
        kimlik={masaAlani('alan')}
        deger={disiplin}
        onDegis={disiplinSec}
        {...(!calisma.disiplin && yol.disiplin ? { not: tr.disiplin.yoldan } : {})}
      />
      <ol className="kazu-asamalar yol-adimlar" aria-label={P.asamalar}>
        {(Object.entries(P.asama) as [Adim, string][]).map(([n, ad]) => (
          <li key={n}>
            <button
              type="button"
              aria-current={acik === n ? 'step' : undefined}
              className={bitti(n) ? 'tamam' : ''}
              onClick={() => setAcik(n)}
            >
              <span className="kazu-no">{n}</span>
              <span>
                {n !== '6' ? ad : baskaAlan ? P.rakip.adim : alansiz ? P.alansiz.adim : ad}
                <small className="kazu-soluk">{P.ne[n]}</small>
              </span>
              {bitti(n) ? <span className="kazu-gizli">, {tr.yol.tamam}</span> : null}
            </button>
          </li>
        ))}
      </ol>
      <div id={icerik} className="yol-adim" role="group" aria-label={P.is.adim} tabIndex={-1}>
        {acik === 'duzeltme' ? (
          <section className="kazu-kart">
            <h3>{tr.duzeltme.baslik}</h3>
            <DuzeltmeListesi yaz={null} kimden="danisman" />
          </section>
        ) : null}
        {acik === '1' ? (
          <section className="kazu-kart">
            <h3>{P.isTuru.baslik}</h3>
            <p>{P.isTuru.metin[tur]}</p>
            <p>{baslik.trim() ? P.isTuru.ad.replace('{ad}', () => baslik.trim()) : P.isTuru.adsiz}</p>
          </section>
        ) : null}
        {acik === '2' ? <IddiaKarti c={calisma} guncelle={guncelle} hukuk={hukuk} soru={yol.soru} /> : null}
        {acik === '2' ? kazu('iddia', iddiaAlanlari(calisma)) : null}
        {acik === '3' ? <OradaAc /> : null}
        {acik === '3' ? <Kaynaklar c={calisma} guncelle={guncelle} hukuk={hukuk} /> : null}
        {acik === '4' ? (
          <Yapi
            govde={govde}
            not={
              tur !== 'tez' || !baskaAlan
                ? null
                : isler?.some((i) => i.is === 'baslik')
                  ? P.yapi.veriyle
                  : P.yapi.adlar
            }
          />
        ) : null}
        {acik === '4' ? kazu('yapi', [...iddiaAlanlari(calisma), ...yapiAlani(govde)]) : null}
        {acik === '5' ? <SifirinciTaslak govde={govde} /> : null}
        {acik === '6' ? (
          baskaAlan ? (
            <RakipAciklama c={calisma} guncelle={guncelle} nitel={yol.nitel} />
          ) : alansiz ? (
            <Alansiz c={calisma} guncelle={guncelle} />
          ) : (
            <ZorVaka c={calisma} guncelle={guncelle} />
          )
        ) : null}
        {acik === '6' && !alansiz
          ? baskaAlan
            ? kazu('vaka', [...iddiaAlanlari(calisma), ...rakipAlanlari(calisma)], 'rakip')
            : kazu('vaka', [...iddiaAlanlari(calisma), ...vakaAlanlari(calisma)])
          : null}
        {acik === '7' ? <Turlar c={calisma} guncelle={guncelle} hukuk={hukuk} /> : null}
        {acik === '7' ? (
          <p>
            <button type="button" className="kazu-ikincil" onClick={() => setAcik('duzeltme')}>
              {tr.duzeltme.ac}
            </button>
          </p>
        ) : null}
        {acik === '7' ? <BolumSor govde={govde} c={calisma} kazu={kazu} /> : null}
        {acik === '8' ? (
          <TeslimKontrolu iskelet={iskelet} govde={govde} baslik={baslik} c={calisma} guncelle={guncelle} />
        ) : null}
        {acik === '8' ? (
          <Beyan
            bilgi={{ ...BOS_BEYAN, bolumler: okunanBolumler(calisma.yorumlar), ...calisma.beyan }}
            onDegis={(p) => guncelle({ beyan: { ...calisma.beyan, ...p } })}
          />
        ) : null}
      </div>
    </aside>
  );
}

const iddiaAlanlari = (c: Calisma): KazuAlani[] =>
  (Object.keys(P.iddia.soru) as (keyof Calisma['iddia'])[]).map((s) => ({
    ad: `iddia.${s}`,
    etiket: P.iddia.soru[s],
    metin: c.iddia[s],
  }));

const yapiAlani = (govde: PmDugum | null): KazuAlani[] => [
  {
    ad: 'basliklar',
    etiket: tr.sor.alan.basliklar,
    metin: bolumler(govde)
      .filter((b) => b.baslik)
      .map((b) => `${'  '.repeat(Math.max(0, b.seviye - 2))}${b.giden ?? b.baslik}`)
      .join('\n'),
  },
];

const VAKA_SORULARI = ['mevcut', 'oneri', 'fark', 'kabul'] as const;
const vakaAlanlari = (c: Calisma): KazuAlani[] => [
  ...c.vakalar.flatMap((v, i) =>
    VAKA_SORULARI.map((s) => ({
      ad: `vaka.${i}.${s}`,
      etiket: tr.sor.alan.vaka
        .replace('{n}', String(i + 1))
        .replace('{ad}', P.vaka.turler[v.tur as keyof typeof P.vaka.turler] ?? v.tur)
        .replace('{soru}', P.vaka[s]),
      metin: v[s],
    })),
  ),
  ...itirazAlanlari(c),
];
const itirazAlanlari = (c: Calisma, cevap = P.vaka.cevap): KazuAlani[] => [
  { ad: 'itiraz', etiket: P.vaka.itiraz, metin: c.itiraz },
  { ad: 'cevap', etiket: cevap, metin: c.cevap },
];
const rakipAlanlari = (c: Calisma): KazuAlani[] => [
  ...RAKIP_SORULARI.map((s) => ({
    ad: `rakip.${s}`,
    etiket: P.rakip.soru[s],
    metin: c.rakip?.[s] ?? '',
  })),
  ...itirazAlanlari(c, P.rakip.cevap),
];

/** Section feedback for the current revision round; Kazu gets the claim with it, never the whole draft. */
function BolumSor({
  govde,
  c,
  kazu,
}: {
  govde: PmDugum | null;
  c: Calisma;
  kazu: (g: GorevId, a: KazuAlani[], anahtar?: string) => ReactNode;
}) {
  const [secili, setSecili] = useState(0);
  const acik = useYorumAcik();
  const gorev = `bolum${Math.min(4, Math.max(1, c.tur))}` as GorevId;
  // Kazu reads nothing, so there is no section to pick; the fixed questions of the round are left.
  if (!acik) return kazu(gorev, []);
  const dolu = bolumler(govde).flatMap((b, i) => (b.toplam ? [{ ...b, i }] : []));
  const b = dolu.find((x) => x.i === secili) ?? dolu[0];
  if (!b) return <p className="kazu-soluk">{tr.sor.bolumYok}</p>;
  const ad = b.baslik || P.yapi.adsiz;
  return (
    <>
      <label className="kazu-alan">
        <span>{tr.sor.bolum}</span>
        <select value={b.i} onChange={(e) => setSecili(Number(e.target.value))}>
          {dolu.map((x) => (
            <option key={x.i} value={x.i}>
              {x.baslik || P.yapi.adsiz} ({x.toplam} {P.yapi.kelime})
            </option>
          ))}
        </select>
      </label>
      {kazu(
        gorev,
        [
          ...iddiaAlanlari(c).filter((a) => a.ad === 'iddia.sorun' || a.ad === 'iddia.cevap'),
          {
            ad: 'bolum',
            etiket: tr.sor.alan.bolum.replace('{ad}', () => b.giden ?? ad),
            metin: bolumMetni(govde, b.i),
          },
        ],
        `${gorev}:${ad}`,
      )}
    </>
  );
}

type Bolge = { c: Calisma; guncelle: (p: Partial<Calisma>) => void };
/** The hints name a statute, a case or a court only when the student has chosen law. */
type AlanliBolge = Bolge & { hukuk: boolean };

/** The field of a job on the desk; a job without one leads to its step. */
const masaAlani = (is: MasaIsAdi) => `kazu-masa-${is}`;

function Alan({
  kimlik,
  etiket,
  deger,
  ipucu,
  onDegis,
  satir = 2,
}: {
  kimlik?: string;
  etiket: string;
  deger: string;
  ipucu?: string;
  onDegis: (v: string) => void;
  satir?: number;
}) {
  return (
    <label className="kazu-alan">
      <span>{etiket}</span>
      <textarea
        id={kimlik}
        rows={satir}
        value={deger}
        placeholder={ipucu}
        onChange={(e) => onDegis(e.target.value)}
      />
    </label>
  );
}

/** `soru`: the research question of the road map, offered while the one here is empty. It is taken only by a click. */
function IddiaKarti({ c, guncelle, hukuk, soru }: AlanliBolge & { soru: string }) {
  const sorular = Object.keys(P.iddia.soru) as (keyof Calisma['iddia'])[];
  return (
    <section className="kazu-kart">
      <h3>{P.iddia.baslik}</h3>
      <p className="kazu-soluk">{P.iddia.aciklama}</p>
      {soru && !c.iddia.sorun.trim() ? (
        <div className="kazu-kayit">
          <p>
            {P.iddia.yoldan} <q>{soru}</q>
          </p>
          <button
            type="button"
            className="kazu-ikincil"
            onClick={() => {
              guncelle({ iddia: { ...c.iddia, sorun: soru } });
              document.getElementById(masaAlani('sorun'))?.focus();
            }}
          >
            {P.iddia.yoldanAl}
          </button>
        </div>
      ) : null}
      {sorular.map((s) => (
        <Alan
          key={s}
          kimlik={masaAlani(s)}
          etiket={P.iddia.soru[s]}
          deger={c.iddia[s]}
          ipucu={!hukuk && s === 'sorun' ? P.hukukDisi.sorunIpucu : P.iddia.ipucu[s]}
          onDegis={(v) => guncelle({ iddia: { ...c.iddia, [s]: v } })}
        />
      ))}
    </section>
  );
}

function Kaynaklar({ c, guncelle, hukuk }: AlanliBolge) {
  const eser = hukuk ? P.kaynak.eser : P.hukukDisi.eser;
  const degis = (i: number, p: Partial<KaynakNotu>) =>
    guncelle({ kaynaklar: c.kaynaklar.map((k, j) => (j === i ? { ...k, ...p } : k)) });
  return (
    <section className="kazu-kart">
      <h3>{P.kaynak.baslik}</h3>
      <p className="kazu-soluk">{hukuk ? P.kaynak.aciklama : P.hukukDisi.kaynakAciklama}</p>
      {c.kaynaklar.map((k, i) => (
        <fieldset key={i} className="kazu-kayit">
          <legend className="kazu-gizli">
            {eser} {i + 1}
          </legend>
          <label className="kazu-alan">
            <span>{eser}</span>
            <input value={k.eser} onChange={(e) => degis(i, { eser: e.target.value })} />
          </label>
          <label className="kazu-alan">
            <span>{P.kaynak.yer}</span>
            <input value={k.yer} onChange={(e) => degis(i, { yer: e.target.value })} />
          </label>
          <Alan etiket={P.kaynak.iddia} deger={k.iddia} onDegis={(v) => degis(i, { iddia: v })} />
          <label className="kazu-alan">
            <span>{P.kaynak.tur}</span>
            <select value={k.tur} onChange={(e) => degis(i, { tur: e.target.value as KaynakNotu['tur'] })}>
              <option value="asil">{P.kaynak.asil}</option>
              <option value="ikincil">{P.kaynak.ikincil}</option>
            </select>
          </label>
          <button
            type="button"
            className="kazu-bag"
            onClick={() => guncelle({ kaynaklar: c.kaynaklar.filter((_, j) => j !== i) })}
          >
            {P.kaynak.sil}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        className="kazu-ikincil"
        onClick={() =>
          guncelle({ kaynaklar: [...c.kaynaklar, { eser: '', yer: '', iddia: '', tur: 'asil' }] })
        }
      >
        {P.kaynak.ekle}
      </button>
      <p className="kazu-soluk">{P.kaynak.ipucu}</p>
    </section>
  );
}

/** `veriyle`: a thesis outside law, whose parts are often method, findings and discussion. */
function Yapi({ govde, not }: { govde: PmDugum | null; not: string | null }) {
  const b = bolumler(govde);
  return (
    <section className="kazu-kart">
      <h3>{P.yapi.baslik}</h3>
      <p className="kazu-soluk">{P.yapi.aciklama}</p>
      {not ? <p className="kazu-soluk">{not}</p> : null}
      {b.length ? (
        <ol className="kazu-anahat">
          {b.map((x, i) => (
            <li key={i} data-seviye={x.seviye}>
              <span>{x.baslik || P.yapi.adsiz}</span>
              <small className="kazu-soluk">
                {x.toplam} {P.yapi.kelime}
                {x.not ? ` · ${x.not} ${P.yapi.not}` : ''}
              </small>
            </li>
          ))}
        </ol>
      ) : (
        <p className="kazu-soluk">{P.yapi.bos}</p>
      )}
    </section>
  );
}

function SifirinciTaslak({ govde }: { govde: PmDugum | null }) {
  const notlu = bolumler(govde).filter((x) => x.not > 0);
  return (
    <section className="kazu-kart">
      <h3>{P.taslak.baslik}</h3>
      <p className="kazu-soluk">{P.taslak.aciklama}</p>
      <h4>{P.taslak.notlar}</h4>
      {notlu.length ? (
        <ul className="kazu-anahat">
          {notlu.map((x, i) => (
            <li key={i}>
              <span>{x.baslik || P.yapi.adsiz}</span>
              <small className="kazu-soluk">
                {x.not} {P.yapi.not}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="kazu-soluk">{P.taslak.notYok}</p>
      )}
      <p className="kazu-soluk">{P.taslak.ipucu}</p>
    </section>
  );
}

function ZorVaka({ c, guncelle }: Bolge) {
  const degis = (i: number, p: Partial<Vaka>) =>
    guncelle({ vakalar: c.vakalar.map((v, j) => (j === i ? { ...v, ...p } : v)) });
  const turler = Object.entries(P.vaka.turler);
  return (
    <section className="kazu-kart">
      <h3>{P.vaka.baslik}</h3>
      <p className="kazu-soluk">{P.vaka.aciklama}</p>
      {c.vakalar.map((v, i) => (
        <fieldset key={i} className="kazu-kayit">
          <legend className="kazu-gizli">
            {P.vaka.tur} {i + 1}
          </legend>
          <label className="kazu-alan">
            <span>{P.vaka.tur}</span>
            <select value={v.tur} onChange={(e) => degis(i, { tur: e.target.value })}>
              {turler.map(([k, ad]) => (
                <option key={k} value={k}>
                  {ad}
                </option>
              ))}
            </select>
          </label>
          <Alan etiket={P.vaka.mevcut} deger={v.mevcut} onDegis={(x) => degis(i, { mevcut: x })} />
          <Alan etiket={P.vaka.oneri} deger={v.oneri} onDegis={(x) => degis(i, { oneri: x })} />
          <Alan etiket={P.vaka.fark} deger={v.fark} onDegis={(x) => degis(i, { fark: x })} />
          <Alan etiket={P.vaka.kabul} deger={v.kabul} onDegis={(x) => degis(i, { kabul: x })} />
          <button
            type="button"
            className="kazu-bag"
            onClick={() => guncelle({ vakalar: c.vakalar.filter((_, j) => j !== i) })}
          >
            {P.vaka.sil}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        className="kazu-ikincil"
        onClick={() =>
          guncelle({
            vakalar: [
              ...c.vakalar,
              {
                tur: turler[Math.min(c.vakalar.length, turler.length - 1)]?.[0] ?? 'tipik',
                mevcut: '',
                oneri: '',
                fark: '',
                kabul: '',
              },
            ],
          })
        }
      >
        {P.vaka.ekle}
      </button>
      <Itiraz c={c} guncelle={guncelle} />
    </section>
  );
}

/** The step outside law: another explanation of the same finding, and what happens when a choice is changed. */
function RakipAciklama({ c, guncelle, nitel }: Bolge & { nitel: boolean }) {
  return (
    <section className="kazu-kart">
      <h3>{P.rakip.baslik}</h3>
      <p className="kazu-soluk">{nitel ? P.rakip.nitel.aciklama : P.rakip.aciklama}</p>
      {RAKIP_SORULARI.map((s) => (
        <Alan
          key={s}
          etiket={P.rakip.soru[s]}
          deger={c.rakip?.[s] ?? ''}
          ipucu={nitel && s === 'saglamlik' ? P.rakip.nitel.saglamlik : P.rakip.ipucu[s]}
          onDegis={(v) => guncelle({ rakip: { ...c.rakip, [s]: v } })}
        />
      ))}
      {c.vakalar.length ? (
        <p className="kazu-soluk">{P.rakip.sakli.replace('{n}', String(c.vakalar.length))}</p>
      ) : null}
      <Itiraz c={c} guncelle={guncelle} cevap={P.rakip.cevap} />
    </section>
  );
}

/** No field yet: what every field shares, and the way to the rest. */
function Alansiz({ c, guncelle }: Bolge) {
  return (
    <section className="kazu-kart">
      <h3>{P.alansiz.adim}</h3>
      <p>{P.alansiz.aciklama}</p>
      <Itiraz c={c} guncelle={guncelle} cevap={P.rakip.cevap} />
    </section>
  );
}

function Itiraz({ c, guncelle, cevap = P.vaka.cevap }: Bolge & { cevap?: string }) {
  return (
    <>
      <h4>{P.vaka.itirazBaslik}</h4>
      <Alan
        kimlik={masaAlani('itiraz')}
        etiket={P.vaka.itiraz}
        deger={c.itiraz}
        onDegis={(x) => guncelle({ itiraz: x })}
        satir={3}
      />
      <Alan
        kimlik={masaAlani('itirazCevap')}
        etiket={cevap}
        deger={c.cevap}
        onDegis={(x) => guncelle({ cevap: x })}
        satir={3}
      />
    </>
  );
}

function Turlar({ c, guncelle, hukuk }: AlanliBolge) {
  const adlar = Object.entries(P.tur.adlar) as [keyof typeof P.tur.adlar, string][];
  return (
    <section className="kazu-kart">
      <h3>{P.tur.baslik}</h3>
      <p className="kazu-soluk">{P.tur.aciklama}</p>
      <div className="kazu-turler kazu-turler--dikey" role="radiogroup" aria-label={P.tur.simdi}>
        {adlar.map(([n, ad]) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={c.tur === Number(n)}
            className={c.tur === Number(n) ? 'secili' : ''}
            onClick={() => guncelle({ tur: Number(n) })}
          >
            {n}. {ad}
          </button>
        ))}
      </div>
      <p>
        {!hukuk && c.tur === 2
          ? P.hukukDisi.turIpucu
          : P.tur.ipucu[String(c.tur) as keyof typeof P.tur.ipucu]}
      </p>
    </section>
  );
}

function TeslimKontrolu({
  iskelet,
  govde,
  baslik,
  c,
  guncelle,
}: Bolge & { iskelet: string[]; govde: PmDugum | null; baslik: string }) {
  const oto = otomatikKontroller(govde, baslik, c, iskelet);
  const el = Object.entries(P.kontrol.el);
  return (
    <section className="kazu-kart">
      <h3>{P.kontrol.baslik}</h3>
      <h4>{P.kontrol.otomatik}</h4>
      <ul className="kazu-kontrol">
        {oto.map((k) => (
          <li key={k.id} className={k.durum}>
            <span aria-hidden="true">{k.durum === 'tamam' ? '✓' : '!'}</span>
            <span>
              {P.kontrol.madde[k.id as keyof typeof P.kontrol.madde]}
              {k.sayi ? ` (${k.sayi})` : ''}
            </span>
            <span className="kazu-gizli">{k.durum === 'tamam' ? P.kontrol.tamam : P.kontrol.eksik}</span>
          </li>
        ))}
      </ul>
      <h4>{P.kontrol.elle}</h4>
      <ul className="kazu-kontrol">
        {el.map(([id, ad]) => (
          <li key={id}>
            <label>
              <input
                type="checkbox"
                checked={!!c.isaret[id]}
                onChange={(e) => guncelle({ isaret: { ...c.isaret, [id]: e.target.checked } })}
              />{' '}
              {ad}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
