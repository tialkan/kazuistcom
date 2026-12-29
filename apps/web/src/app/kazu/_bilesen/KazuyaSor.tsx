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
  ACIK_ALAN_SINIRI,
  alanSinirli,
  gonderimAcik,
  kapidanSor,
  KuralKapaliHatasi,
  modelAcik,
  UcretsizModelHatasi,
  UzunAlanHatasi,
  uzunAlanlar,
} from '../_cekirdek/kural.ts';
import { KazuYuzu } from './KazuYuzu.tsx';
import { KuralDurumu, KuralSorusu, SabitSorular, useKural } from './Kural.tsx';
import { useYorumAcik } from './yorum-acik.tsx';
import { izinOku, izinYaz, kayitEkle, type Izin, type YzKaydi } from '../_cekirdek/yz-kayit.ts';

const S = tr.sor;
const AYARLAR = '/hesap/yz-anahtari';
const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
const modelAdi = (id: string) => OPENROUTER_BYOK_MODELS.find((m) => m.id === id)?.name ?? id;
const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

/** Long numbers the student has seen and let go. Kept until the page closes and never stored: they may be personal. */
const gorulenSayilar = new Set<string>();
/** The same for words that may name a person, and which of them the student hides. */
const gorulenAdlar = new Set<string>();
const gizlenenAdlar = new Set<string>();

function hataMetni(e: unknown): string {
  if (e instanceof KuralKapaliHatasi) return S.kuralKapali;
  if (e instanceof UcretsizModelHatasi) return tr.kural.kapali.ucretsiz;
  if (e instanceof UzunAlanHatasi) return tr.kural.sinir.neden;
  if (e instanceof ByokError && e.kind in byok.ozetHata) return byok.ozetHata[e.kind];
  return S.okunamadi;
}

type Durum = 'bos' | 'hazirlaniyor' | 'soruyor' | 'geldi' | 'geldiBos' | 'vazgecildi';
const DURUM_METNI: Record<Durum, string> = {
  bos: '',
  hazirlaniyor: S.hazirlaniyor,
  soruyor: S.okuyor,
  geldi: S.geldi,
  geldiBos: S.geldiBos,
  vazgecildi: S.vazgecildi,
};

interface Girdi {
  gorev: GorevId;
  alanlar: Alan[];
  baglam: string;
  /** Variant of the instruction for the level and the field; also picks the fixed questions. */
  dal?: Dal;
  cevap: Cevap | undefined;
  /** Runs when the answer arrives, maybe after this step was closed: the owner must merge it into its latest state. */
  onCevap: (c: Cevap) => void;
}

/**
 * Closed (KAZUIST_KAZU_YORUM=0): no rule question, key, button or earlier comment, only Kazuist's own fixed questions. The
 * earlier comments stay in the student's work and backup.
 */
export function KazuyaSor(g: Girdi) {
  if (useYorumAcik()) return <YorumBolumu {...g} />;
  return (
    <section className="kazu-sor" aria-label={tr.kural.sorularBaslik}>
      <SabitSorular gorev={g.gorev} hukukDisi={!!g.dal?.hukukDisi} />
    </section>
  );
}

/** ADR-0049: a trial says so wherever a comment is asked for or shown. Nothing on the page can take it away. */
function Deneme({ metin }: { metin: string }) {
  return (
    <p className="kazu-deneme" role="note">
      <strong>{byok.deneme.etiket}</strong>
      <span className="kazu-gizli">:</span> {metin}
    </p>
  );
}

/**
 * "Kazu'ya sor" (ADR-0041, FR-112): masks the given fields in the browser, shows what will be sent, and calls
 * OpenRouter with the student's key only on a click. Nothing here talks to Kazuist's server. The university's rule is
 * asked first, before the key: a student who may not use it should not be sent to buy one.
 */
function YorumBolumu({ gorev, alanlar, baglam, dal, cevap, onCevap }: Girdi) {
  const kimlik = useId();
  const [ayar, setAyar] = useState<ByokSettings | null>(null);
  const [izin, setIzin] = useState<Izin | null>(null);
  const [hazir, setHazir] = useState(false);
  const [onayda, setOnayda] = useState(false);
  const [ucretsizOnay, setUcretsizOnay] = useState(false);
  const [onizle, setOnizle] = useState(false);
  const [giden, setGiden] = useState<Hazir | null>(null);
  const [gizlenen, setGizlenen] = useState<string[]>(() => [...gizlenenAdlar]);
  const [durum, setDurum] = useState<Durum>('bos');
  const [hata, setHata] = useState('');
  const [kayitsiz, setKayitsiz] = useState(false);
  const iptal = useRef<AbortController | null>(null);
  const { kural, cevapla } = useKural();
  const [kuralDegisiyor, setKuralDegisiyor] = useState(false);
  const [kuralKayitsiz, setKuralKayitsiz] = useState(false);
  const baslikRef = useRef<HTMLHeadingElement>(null);
  const onayRef = useRef<HTMLDivElement>(null);
  // The consent takes the place of the button that was pressed, so it takes the focus too.
  useEffect(() => {
    if (onayda) onayRef.current?.focus();
  }, [onayda]);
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

  const imza = JSON.stringify([gorev, baglam, alanlar, dal, gizlenen]);
  useEffect(() => {
    if (!onizle && !onayda) return;
    let guncel = true;
    const [g, b, a, d, s] = JSON.parse(imza) as [GorevId, string, Alan[], Dal | null, string[]];
    void hazirla(g, a, b, d ?? undefined, s).then((h) => {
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
  // The step is open, but the student does not know the rule: the fixed list comes first, and the risk is said.
  const bilinmiyor = kural?.cevap === 'bilinmiyor' && acik && !kuralDegisiyor;
  const uygunModel = !!ayar && modelAcik(ayar.model, gorev);
  const listeUstte = bilinmiyor && (!ayar || uygunModel);
  const listeVar = !!kural && !kuralDegisiyor && (listeUstte || !acik || !uygunModel);
  const uzun = ayar && alanSinirli(kural, ayar.model, gorev) ? uzunAlanlar(alanlar) : [];

  const gonder = async (a: ByokSettings) => {
    setOnayda(false);
    setHata('');
    setDurum('hazirlaniyor');
    const ctl = new AbortController();
    iptal.current = ctl;
    // Written when the text leaves and closed with the answer, so a cancelled or broken answer is declared too.
    const kayit = { no: crypto.randomUUID(), tarih: bugun(), adim: gorev, model: a.model };
    let yazildi = false;
    const kaydet = (durum: YzKaydi['durum'] & string) => {
      yazildi = kayitEkle({ ...kayit, durum });
      setKayitsiz(!yazildi);
    };
    try {
      const h = await hazirla(gorev, alanlar, baglam, dal, [...gizlenenAdlar]);
      if (
        h.uzunSayilar.some((n) => !gorulenSayilar.has(n)) ||
        h.adaBenzeyen.some((n) => !gorulenAdlar.has(n))
      ) {
        setDurum('bos');
        setOnayda(true);
        return;
      }
      const c = await kapidanSor(h, a, {
        signal: ctl.signal,
        gonderildi: () => {
          setDurum('soruyor');
          kaydet('gonderildi');
        },
      });
      kaydet('cevap');
      onCevap(c);
      setDurum(c.elenen && !c.yorumlar.length ? 'geldiBos' : 'geldi');
    } catch (e) {
      setDurum(ctl.signal.aborted && yazildi ? 'vazgecildi' : 'bos');
      if (!ctl.signal.aborted) setHata(hataMetni(e));
    }
  };
  const tikla = () => {
    if (!ayar) return;
    if (izinli) void gonder(ayar);
    else setOnayda(true);
  };
  const gizle = (ad: string, evet: boolean) => {
    if (evet) gizlenenAdlar.add(ad);
    else gizlenenAdlar.delete(ad);
    setGizlenen([...gizlenenAdlar]);
  };
  const onayla = () => {
    if (!ayar || !giden) return;
    for (const n of giden.uzunSayilar) gorulenSayilar.add(n);
    for (const n of giden.adaBenzeyen) gorulenAdlar.add(n);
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
      <Deneme metin={byok.deneme.istek} />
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
      {listeUstte ? (
        <>
          <p>{tr.yol.sor.bilinmiyor}</p>
          <SabitSorular gorev={gorev} hukukDisi={!!dal?.hukukDisi} />
          <p>{tr.yol.sor.bilinmiyorRisk}</p>
        </>
      ) : null}
      {!kural || kuralDegisiyor ? null : !acik ? (
        <SabitSorular
          gorev={gorev}
          hukukDisi={!!dal?.hukukDisi}
          neden={kural.cevap === 'yok' || kural.cevap === 'taslak_yasak' ? kural.cevap : 'bilinmiyor'}
        />
      ) : !ayar ? (
        <>
          {listeUstte ? null : (
            <>
              <p>{tr.yol.sor.anahtarsiz}</p>
              <SabitSorular gorev={gorev} hukukDisi={!!dal?.hukukDisi} />
            </>
          )}
          <p>
            {S.anahtarYok} <a href={AYARLAR}>{S.anahtarEkle}</a>
          </p>
        </>
      ) : !modelAcik(ayar.model, gorev) ? (
        <>
          <p>
            {doldur(S.model, { model: modelAdi(ayar.model) })} <a href={AYARLAR}>{S.modelDegistir}</a>
          </p>
          <SabitSorular gorev={gorev} hukukDisi={!!dal?.hukukDisi} neden="ucretsiz" />
        </>
      ) : onayda ? (
        <div ref={onayRef} tabIndex={-1} className="kazu-sor__onay" role="group" aria-label={S.onay.baslik}>
          <p>
            <strong>{S.onay.baslik}</strong>
          </p>
          <p>{doldur(S.onay.metin, { model: modelAdi(ayar.model) })}</p>
          <p>{S.onay.adlar}</p>
          <p>{tr.kural.yok}</p>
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
          <UzunSayi h={giden} />
          <AdSorusu h={giden} gizlenen={gizlenen} onGizle={gizle} />
          <UzunAlan alanlar={uzun} />
          <Giden h={giden} baglam={baglam} />
          <p className="kazu-sor__eylem">
            <button
              type="button"
              className="kazu-birincil"
              disabled={!giden || !!uzun.length || (ucretsiz && !ucretsizOnay)}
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
          <UzunAlan alanlar={uzun} />
          <p className="kazu-sor__eylem">
            <button
              type="button"
              className="kazu-birincil"
              disabled={bos || !!uzun.length || durum === 'soruyor' || durum === 'hazirlaniyor'}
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
              <UzunSayi h={giden} />
              <AdSorusu h={giden} gizlenen={gizlenen} onGizle={gizle} />
              <Giden h={giden} baglam={baglam} />
            </details>
          )}
        </>
      )}
      <p role="status" className="kazu-soluk">
        {DURUM_METNI[durum]}
      </p>
      <div role="alert">
        {hata ? <p className="kazu-sor__hata">{hata}</p> : null}
        {kayitsiz ? <p className="kazu-sor__hata">{S.kayitsiz}</p> : null}
        {kuralKayitsiz ? <p className="kazu-sor__hata">{tr.kural.kayitsiz}</p> : null}
      </div>
      {cevap ? (
        <Yorumlar
          c={cevap}
          alanlar={alanlar}
          gorev={gorev}
          hukukDisi={!!dal?.hukukDisi}
          listeVar={listeVar}
        />
      ) : null}
    </section>
  );
}

/** Words no rule could decide on. One press hides a word; the text below shows the mask at once. */
function AdSorusu({
  h,
  gizlenen,
  onGizle,
}: {
  h: Hazir | null;
  gizlenen: readonly string[];
  onGizle: (ad: string, evet: boolean) => void;
}) {
  const kimlik = useId();
  const adlar = h?.adaBenzeyen ?? [];
  return (
    <>
      <div role="status">{adlar.length ? <p id={kimlik}>{S.adSor}</p> : null}</div>
      {adlar.length ? (
        <div role="group" aria-labelledby={kimlik} className="kazu-sor__adlar">
          {adlar.map((ad) => (
            <label key={ad}>
              <input
                type="checkbox"
                checked={gizlenen.includes(ad)}
                onChange={(e) => onGizle(ad, e.target.checked)}
              />
              {doldur(S.adGizle, { ad })}
            </label>
          ))}
        </div>
      ) : null}
    </>
  );
}

/** Numbers that go out as they are; only the student knows whether one of them is a person's. */
function UzunSayi({ h }: { h: Hazir | null }) {
  return (
    <div role="status">
      {h?.uzunSayilar.length ? (
        <p className="kazu-sor__hata">{doldur(S.uzunSayi, { sayilar: h.uzunSayilar.join(', ') })}</p>
      ) : null}
    </div>
  );
}

/** In a step that takes no thesis text, a field that holds more than a question or an answer; the button waits. */
function UzunAlan({ alanlar }: { alanlar: readonly Alan[] }) {
  return (
    <div role="status">
      {alanlar.map((a) => (
        <p key={a.ad} className="kazu-sor__hata">
          {doldur(tr.kural.sinir.alan, {
            alan: a.etiket,
            n: a.metin.trim().length.toLocaleString('tr-TR'),
            sinir: ACIK_ALAN_SINIRI.toLocaleString('tr-TR'),
          })}
        </p>
      ))}
      {alanlar.length ? <p className="kazu-soluk">{tr.kural.sinir.neden}</p> : null}
    </div>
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

function Yorumlar({
  c,
  alanlar,
  gorev,
  hukukDisi,
  listeVar,
}: {
  c: Cevap;
  alanlar: Alan[];
  gorev: GorevId;
  hukukDisi: boolean;
  /** The fixed questions already stand above. */
  listeVar: boolean;
}) {
  const alan = (ad: string) => alanlar.find((a) => a.ad === ad);
  return (
    <div className="kazu-yorumlar">
      <Deneme metin={byok.deneme.yorumlar} />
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
        <p>{c.elenen ? doldur(S.hepsiElendi, { n: c.elenen }) : S.yorumYok}</p>
      )}
      {c.is ? (
        <p className="kazu-yorum__is">
          <strong>{S.is}</strong> {c.is}
        </p>
      ) : null}
      {/* Everything was dropped, the next job too: the fixed questions leave the student something to do. */}
      {c.elenen && !c.yorumlar.length && !c.is && !listeVar ? (
        <SabitSorular gorev={gorev} hukukDisi={hukukDisi} />
      ) : null}
      {c.elenen && c.yorumlar.length ? (
        <p className="kazu-soluk">{doldur(S.elenen, { n: c.elenen })}</p>
      ) : null}
      {c.isElendi ? <p className="kazu-soluk">{S.isElendi}</p> : null}
      {c.usul ? <p>{tr.kural.usul}</p> : null}
      {c.tarih ? <p className="kazu-soluk">{`${gun(c.tarih)}, ${modelAdi(c.model)}.`}</p> : null}
    </div>
  );
}
