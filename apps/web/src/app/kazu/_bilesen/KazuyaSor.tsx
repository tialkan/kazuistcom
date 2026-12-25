'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  browserStorages,
  ByokError,
  isFreeModel,
  OPENROUTER_BYOK_MODELS,
  readByokSettings,
  type ByokSettings,
} from '@kazuist/ai-gateway/browser';
import byok from '@kazuist/i18n/tr/byok.json';
import tr from '@kazuist/i18n/tr/kazu.json';
import { dipnotIsaretli } from '../_cekirdek/analiz.ts';
import type { Dal, GorevId } from '../_cekirdek/istem.ts';
import {
  bugun,
  capaDurur,
  EN_AZ_KARAKTER,
  hazirla,
  type Alan,
  type Cevap,
  type Hazir,
} from '../_cekirdek/yorum.ts';
import {
  gonderimAcik,
  kapidanSor,
  KuralKapaliHatasi,
  modelAcik,
  UcretsizModelHatasi,
} from '../_cekirdek/kural.ts';
import { KazuYuzu } from './KazuYuzu.tsx';
import { KuralDurumu, KuralSorusu, SabitSorular, useKural } from './Kural.tsx';
import { izinOku, izinYaz, kayitEkle, type Izin } from '../_cekirdek/yz-kayit.ts';

const S = tr.sor;
const AYARLAR = '/hesap/yz-anahtari';
const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
const modelAdi = (id: string) => OPENROUTER_BYOK_MODELS.find((m) => m.id === id)?.name ?? id;
const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

function hataMetni(e: unknown): string {
  if (e instanceof KuralKapaliHatasi) return S.kuralKapali;
  if (e instanceof UcretsizModelHatasi) return tr.kural.kapali.ucretsiz;
  if (e instanceof ByokError && e.kind in byok.ozetHata) return byok.ozetHata[e.kind];
  return S.okunamadi;
}

/**
 * "Kazu'ya sor" (ADR-0041, FR-112): masks the given fields in the browser, shows what will be sent, and calls
 * OpenRouter with the student's key only on a click. Nothing here talks to Kazuist's server. The university's rule is
 * asked first, before the key: a student who may not use it should not be sent to buy one.
 */
export function KazuyaSor({
  gorev,
  alanlar,
  baglam,
  dal,
  cevap,
  onCevap,
}: {
  gorev: GorevId;
  alanlar: Alan[];
  baglam: string;
  /** Variant of the instruction for the level and the field; also picks the fixed questions. */
  dal?: Dal;
  cevap: Cevap | undefined;
  /** Runs when the answer arrives, maybe after this step was closed: the owner must merge it into its latest state. */
  onCevap: (c: Cevap) => void;
}) {
  const kimlik = useId();
  const [ayar, setAyar] = useState<ByokSettings | null>(null);
  const [izin, setIzin] = useState<Izin | null>(null);
  const [hazir, setHazir] = useState(false);
  const [onayda, setOnayda] = useState(false);
  const [ucretsizOnay, setUcretsizOnay] = useState(false);
  const [onizle, setOnizle] = useState(false);
  const [giden, setGiden] = useState<Hazir | null>(null);
  const [durum, setDurum] = useState<'bos' | 'soruyor' | 'geldi'>('bos');
  const [hata, setHata] = useState('');
  const [kayitsiz, setKayitsiz] = useState(false);
  const iptal = useRef<AbortController | null>(null);
  const { kural, cevapla } = useKural();
  const [kuralDegisiyor, setKuralDegisiyor] = useState(false);
  const [kuralKayitsiz, setKuralKayitsiz] = useState(false);
  const baslikRef = useRef<HTMLHeadingElement>(null);
  const acik = gonderimAcik(kural, gorev);
  // The rule was closed here or in another tab while Kazu was reading.
  useEffect(() => {
    if (!acik) iptal.current?.abort();
  }, [acik]);

  // Web Storage exists only in the browser; the key may also change in another tab.
  useEffect(() => {
    const oku = () => {
      setAyar(readByokSettings(browserStorages()));
      setIzin(izinOku());
      setHazir(true);
    };
    oku();
    window.addEventListener('focus', oku);
    return () => window.removeEventListener('focus', oku);
  }, []);

  const imza = JSON.stringify([gorev, baglam, alanlar, dal]);
  useEffect(() => {
    if (!onizle && !onayda) return;
    let guncel = true;
    const [g, b, a, d] = JSON.parse(imza) as [GorevId, string, Alan[], Dal | null];
    void hazirla(g, a, b, d ?? undefined).then((h) => {
      if (guncel) setGiden(h);
    });
    return () => {
      guncel = false;
    };
  }, [imza, onizle, onayda]);

  if (!hazir) return null;
  const bos = alanlar.reduce((t, a) => t + a.metin.trim().length, 0) < EN_AZ_KARAKTER;
  const ucretsiz = !!ayar && isFreeModel(ayar.model);
  const izinli = !!izin && (!ucretsiz || izin.ucretsiz);

  const gonder = async (a: ByokSettings) => {
    setOnayda(false);
    setHata('');
    setDurum('soruyor');
    const ctl = new AbortController();
    iptal.current = ctl;
    try {
      const c = await kapidanSor(await hazirla(gorev, alanlar, baglam, dal), a, { signal: ctl.signal });
      setKayitsiz(!kayitEkle({ tarih: c.tarih, adim: gorev, model: c.model }));
      onCevap(c);
      setDurum('geldi');
    } catch (e) {
      setDurum('bos');
      if (!ctl.signal.aborted) setHata(hataMetni(e));
    }
  };
  const tikla = () => {
    if (!ayar) return;
    if (izinli) void gonder(ayar);
    else setOnayda(true);
  };
  const onayla = () => {
    if (!ayar) return;
    const yeni: Izin = {
      gonderim: izin?.gonderim ?? bugun(),
      ucretsiz: ucretsiz || !!izin?.ucretsiz,
    };
    izinYaz(yeni);
    setIzin(yeni);
    void gonder(ayar);
  };

  return (
    <section className="kazu-sor" aria-labelledby={`${kimlik}-b`}>
      <h3 id={`${kimlik}-b`} ref={baslikRef} tabIndex={-1}>
        <KazuYuzu className="kazu-yuz" /> {S.baslik}
      </h3>
      {kural && !kuralDegisiyor ? (
        <KuralDurumu kural={kural} onDegistir={() => setKuralDegisiyor(true)} />
      ) : (
        <KuralSorusu
          secili={kural?.cevap ?? null}
          onCevap={(c) => {
            setKuralKayitsiz(!cevapla(c));
            setKuralDegisiyor(false);
            setOnayda(false);
            // The question goes away with its button; the heading above the result takes the focus.
            baslikRef.current?.focus();
          }}
          {...(kural ? { onVazgec: () => setKuralDegisiyor(false) } : {})}
        />
      )}
      {!kural || kuralDegisiyor ? null : !acik ? (
        <SabitSorular
          gorev={gorev}
          hukukDisi={!!dal?.hukukDisi}
          neden={kural.cevap === 'yok' || kural.cevap === 'taslak_yasak' ? kural.cevap : 'bilinmiyor'}
        />
      ) : !ayar ? (
        <p>
          {S.anahtarYok} <a href={AYARLAR}>{S.anahtarEkle}</a>
        </p>
      ) : !modelAcik(ayar.model, gorev) ? (
        <>
          <p>
            {doldur(S.model, { model: modelAdi(ayar.model) })} <a href={AYARLAR}>{S.modelDegistir}</a>
          </p>
          <SabitSorular gorev={gorev} hukukDisi={!!dal?.hukukDisi} neden="ucretsiz" />
        </>
      ) : onayda ? (
        <div className="kazu-sor__onay" role="group" aria-label={S.onay.baslik}>
          <p>
            <strong>{S.onay.baslik}</strong>
          </p>
          <p>{doldur(S.onay.metin, { model: modelAdi(ayar.model) })}</p>
          <p>{S.onay.adlar}</p>
          {ucretsiz ? (
            <label className="kazu-sor__kutu">
              <input
                type="checkbox"
                checked={ucretsizOnay}
                onChange={(e) => setUcretsizOnay(e.target.checked)}
              />{' '}
              {S.onay.ucretsiz}
            </label>
          ) : null}
          <Giden h={giden} baglam={baglam} />
          <p className="kazu-sor__eylem">
            <button
              type="button"
              className="kazu-birincil"
              disabled={!giden || (ucretsiz && !ucretsizOnay)}
              onClick={onayla}
            >
              {S.onay.gonder}
            </button>
            <button type="button" className="kazu-ikincil" onClick={() => setOnayda(false)}>
              {S.vazgec}
            </button>
          </p>
        </div>
      ) : (
        <>
          <p className="kazu-sor__eylem">
            <button
              type="button"
              className="kazu-birincil"
              disabled={bos || durum === 'soruyor'}
              onClick={tikla}
            >
              {cevap ? S.yeniden : S.sor}
            </button>
            {durum === 'soruyor' ? (
              <button type="button" className="kazu-ikincil" onClick={() => iptal.current?.abort()}>
                {S.vazgec}
              </button>
            ) : null}
          </p>
          <p className="kazu-soluk">
            {bos ? S.bos : doldur(S.model, { model: modelAdi(ayar.model) })} <a href={AYARLAR}>{S.ayarlar}</a>
          </p>
          {bos ? null : (
            <details open={onizle} onToggle={(e) => setOnizle(e.currentTarget.open)}>
              <summary>{S.onizle}</summary>
              <Giden h={giden} baglam={baglam} />
            </details>
          )}
        </>
      )}
      <p role="status" className="kazu-soluk">
        {durum === 'soruyor' ? S.okuyor : durum === 'geldi' ? S.geldi : ''}
      </p>
      <div role="alert">
        {hata ? <p className="kazu-sor__hata">{hata}</p> : null}
        {kayitsiz ? <p className="kazu-sor__hata">{S.kayitsiz}</p> : null}
        {kuralKayitsiz ? <p className="kazu-sor__hata">{tr.kural.kayitsiz}</p> : null}
      </div>
      {cevap ? <Yorumlar c={cevap} alanlar={alanlar} /> : null}
    </section>
  );
}

function Giden({ h, baglam }: { h: Hazir | null; baglam: string }) {
  if (!h) return <p className="kazu-soluk">{S.hazirlaniyor}</p>;
  return (
    <div className="kazu-sor__giden" tabIndex={0} role="group" aria-label={S.gidenEtiket}>
      {h.kesildi ? <p>{S.kesildi}</p> : null}
      {h.gonderilen.some((a) => dipnotIsaretli(a.metin)) ? <p>{S.dipnot}</p> : null}
      <dl>
        <div>
          <dt>{S.baglam}</dt>
          <dd>{baglam}</dd>
        </div>
        {h.gonderilen.map((a, i) => (
          <div key={i}>
            <dt>{a.etiket}</dt>
            <dd>{a.metin}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Yorumlar({ c, alanlar }: { c: Cevap; alanlar: Alan[] }) {
  const alan = (ad: string) => alanlar.find((a) => a.ad === ad);
  return (
    <div className="kazu-yorumlar">
      {c.yorumlar.length ? (
        <ol>
          {c.yorumlar.map((y, i) => {
            const a = alan(y.alan);
            return (
              <li key={i}>
                <p className="kazu-yorum__tur">
                  {S.tur[y.tur]}
                  {a ? <span className="kazu-soluk"> {a.etiket}</span> : null}
                </p>
                <blockquote>{y.alinti}</blockquote>
                <p>{y.metin}</p>
                {a && capaDurur(y.alinti, a.metin) ? null : <p className="kazu-soluk">{S.degisti}</p>}
              </li>
            );
          })}
        </ol>
      ) : (
        <p>{c.elenen ? S.hepsiElendi : S.yorumYok}</p>
      )}
      {c.is ? (
        <p className="kazu-yorum__is">
          <strong>{S.is}</strong> {c.is}
        </p>
      ) : null}
      {c.elenen && c.yorumlar.length ? (
        <p className="kazu-soluk">{doldur(S.elenen, { n: c.elenen })}</p>
      ) : null}
      <p className="kazu-soluk">
        {c.tarih ? `${gun(c.tarih)}, ${modelAdi(c.model)}. ` : ''}
        {S.sinir}
      </p>
    </div>
  );
}
