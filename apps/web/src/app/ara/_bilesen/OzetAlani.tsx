'use client';

import { useEffect, useRef, useState } from 'react';
import {
  browserStorages,
  ByokError,
  OPENROUTER_BYOK_MODELS,
  readByokSettings,
  setFilters,
  type ByokSettings,
} from '@kazuist/ai-gateway/browser';
import type { AnswerEvent, AnswerFilters, SourceChip } from '@kazuist/contracts';
import ara from '@kazuist/i18n/tr/ara.json';
import byokMetin from '@kazuist/i18n/tr/byok.json';
import ozet from '@kazuist/i18n/tr/ozet.json';
import { Dugme, KaynakCipi, SerhliMetin, SerhSatiri } from '@kazuist/ui';
import { byokOzet } from './byok.ts';
import { doldur, otoriteSekli } from './metin.ts';
import { readSse } from './sse.ts';
import styles from '../ara.module.css';

type Cumle = Extract<AnswerEvent, { t: 'cumle' }>;
type Uyari = Extract<AnswerEvent, { t: 'uyari' }>;
type Asama = 'bekliyor' | 'akiyor' | 'bitti' | 'hata' | 'giris';

export interface OzetAlaniProps {
  q: string;
  /** Search filters of this results page; both summary modes pick their sources from the same records. */
  filtreler: AnswerFilters;
  girisVar: boolean;
  /** Sign in link that returns to this search (/giris?sonra=...). */
  girisAdresi: string;
  /** Record ids of the result cards on this page, so a chip can jump to its card. */
  gorunenKayitlar: string[];
  /**
   * Server side platformAiAvailable(): the daily free allowance and credit summaries can run. When false the area
   * offers BYOK as the way to a summary and never calls the platform endpoint. Only this boolean reaches the browser.
   */
  platformYz: boolean;
}

/** BYOK settings page (FR-84); the key itself never leaves this browser except towards OpenRouter. */
const BYOK_AYARLARI = '/hesap/yz-anahtari';

const HATA_KODLARI: Record<number, string> = {
  402: ozet.hata.krediYetersiz,
  429: ozet.hata.cokFazla,
  503: ozet.hata.saglayiciYok,
};

/** Platform answers after which the user's own key is the way on: allowance spent, or platform AI unavailable. */
const BYOK_ONERILEN = new Set([402, 503]);

/**
 * Sourced summary (plan 7.4, FR-16..21): streams POST /api/v1/answers and shows only validated sentences, each
 * with its sources in the margin (kenar şerhi) and its verbatim basis behind "Dayanağı göster". With a BYOK key
 * in this browser (plan 8.1, K-08) the same area runs the BYOK istemci protocol instead: the browser calls
 * OpenRouter directly with the user's key and no credit or daily allowance is used. Both modes send the page's
 * search filters (AnswerRequest.filters, PrepareRequest.filters). Without the platform AI (BYOK-only launch) and
 * without a key in this browser the area points to the key settings instead of offering a summary that can only
 * fail.
 */
export function OzetAlani({
  q,
  filtreler,
  girisVar,
  girisAdresi,
  gorunenKayitlar,
  platformYz,
}: OzetAlaniProps) {
  const [asama, setAsama] = useState<Asama>(girisVar ? 'bekliyor' : 'giris');
  const [cumleler, setCumleler] = useState<Cumle[]>([]);
  const [uyarilar, setUyarilar] = useState<Uyari[]>([]);
  const [kaynaklar, setKaynaklar] = useState<SourceChip[]>([]);
  const [cekimser, setCekimser] = useState<string | null>(null);
  const [kredi, setKredi] = useState<number | null>(null);
  const [hata, setHata] = useState('');
  const [acik, setAcik] = useState<Record<number, boolean>>({});
  const [byok, setByok] = useState<ByokSettings | null>(null);
  const [byokCalisti, setByokCalisti] = useState(false);
  const [byokOner, setByokOner] = useState(false);
  const [kaldirildi, setKaldirildi] = useState(false);
  const iptal = useRef<AbortController | null>(null);

  // The key lives in Web Storage, which exists only in the browser; read it once after hydration.
  useEffect(() => setByok(readByokSettings(browserStorages())), []);

  function uygula(ev: AnswerEvent): boolean {
    if (ev.t === 'kaynaklar') setKaynaklar(ev.kaynaklar);
    else if (ev.t === 'cumle') setCumleler((c) => [...c, ev]);
    else if (ev.t === 'uyari') setUyarilar((u) => [...u, ev]);
    else if (ev.t === 'cekimser') setCekimser(ev.metin);
    else if (ev.t === 'son') {
      setKredi(ev.creditsCharged);
      return true;
    }
    return false;
  }

  function sifirla(): AbortController {
    iptal.current?.abort();
    const ctl = new AbortController();
    iptal.current = ctl;
    setAsama('akiyor');
    setCumleler([]);
    setUyarilar([]);
    setKaynaklar([]);
    setCekimser(null);
    setKredi(null);
    setHata('');
    setAcik({});
    setByokOner(false);
    setKaldirildi(false);
    return ctl;
  }

  async function baslatByok(settings: ByokSettings) {
    const ctl = sifirla();
    setByokCalisti(true);
    try {
      const filters = setFilters(filtreler);
      const { removed } = await byokOzet({
        q,
        settings,
        signal: ctl.signal,
        emit: uygula,
        ...(filters ? { filters } : {}),
      });
      if (removed.length) {
        setCumleler((c) => c.filter((x) => !removed.includes(x.index)));
        setKaldirildi(true);
      }
      setAsama('bitti');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      if (e instanceof ByokError && e.kind === 'oturum') {
        setAsama('giris');
        return;
      }
      setHata(e instanceof ByokError ? byokMetin.ozetHata[e.kind] : ozet.hata.genel);
      setAsama('hata');
    }
  }

  async function baslat() {
    // Read again: the key may have been added or removed in another tab since this page loaded.
    const settings = readByokSettings(browserStorages());
    setByok(settings);
    if (settings) return baslatByok(settings);
    // The key was removed in another tab and the platform cannot summarise: the guidance below is all there is.
    if (!platformYz) return;
    const ctl = sifirla();
    setByokCalisti(false);
    const filters = setFilters(filtreler);
    const body = { q, mode: 'platform', depth: 'standart', ...(filters ? { filters } : {}) };
    try {
      const res = await fetch('/api/v1/answers', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'idempotency-key': crypto.randomUUID() },
        body: JSON.stringify(body),
        signal: ctl.signal,
      });
      if (res.status === 401) {
        setAsama('giris');
        return;
      }
      if (!res.ok || !res.body) {
        const j = (await res.json().catch(() => null)) as { message?: string } | null;
        // 503 carries the server's reason (platform AI off, or a provider outage); the others use local texts.
        setHata(
          (res.status === 503 ? j?.message : undefined) ??
            HATA_KODLARI[res.status] ??
            j?.message ??
            ozet.hata.genel,
        );
        // Allowance used up without credits, or no platform AI right now: BYOK keeps the summary going (K-09).
        setByokOner(BYOK_ONERILEN.has(res.status));
        setAsama('hata');
        return;
      }
      let son = false;
      for await (const frame of readSse(res.body)) {
        let ev: AnswerEvent;
        try {
          ev = JSON.parse(frame.data) as AnswerEvent;
        } catch {
          continue;
        }
        if (uygula(ev)) son = true;
      }
      if (!son) {
        setHata(ozet.hata.baglanti);
        setAsama('hata');
        return;
      }
      setAsama('bitti');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      setHata(ozet.hata.baglanti);
      setAsama('hata');
    }
  }

  const chip = (id: string): SourceChip | undefined => kaynaklar.find((k) => k.id === id);
  const no = (id: string): number => Number(id.replace(/\D/g, '')) || 0;
  const cumleUyarilari = (i: number) => uyarilar.filter((u) => u.cumleIndex === i);
  const sabit = uyarilar.filter((u) => u.cumleIndex === null || u.cumleIndex === undefined);
  const kullanilan = [...new Set(cumleler.flatMap((c) => c.kaynaklar))]
    .map((id) => chip(id))
    .filter((c): c is SourceChip => Boolean(c));

  const cipFor = (id: string) => {
    const c = chip(id);
    if (!c) return null;
    const href = gorunenKayitlar.includes(c.recordId) ? `#sonuc-${c.recordId}` : undefined;
    return (
      <KaynakCipi
        key={id}
        no={no(id)}
        kunye={c.title}
        otorite={otoriteSekli(c.authorityClass)}
        otoriteMetni={ara.otorite[c.authorityClass]}
        {...(href ? { href } : {})}
      />
    );
  };

  return (
    <section className={styles.ozet} aria-labelledby="ozet-baslik" aria-busy={asama === 'akiyor'}>
      <h2 id="ozet-baslik">{ozet.baslik}</h2>
      <p className={styles.ozetAciklama}>{ozet.aciklama}</p>
      {asama === 'giris' ? (
        <p className={styles.ozetGiris}>
          {ozet.girisGerekli} <a href={girisAdresi}>{ozet.girisBag}</a>
        </p>
      ) : (
        <>
          {byok ? (
            <>
              <p className={styles.ozetNot} data-testid="ozet-byok">
                {doldur(byokMetin.ozet.aktarim, {
                  model: OPENROUTER_BYOK_MODELS.find((m) => m.id === byok.model)?.name ?? byok.model,
                })}
              </p>
              <p className={styles.ozetNot}>{byokMetin.ozet.kredi}</p>
              <p className={styles.ozetNot}>
                <a href={BYOK_AYARLARI}>{byokMetin.ozet.ayarlar}</a>
              </p>
            </>
          ) : platformYz ? (
            <>
              <p className={styles.ozetNot}>{ozet.aktarim}</p>
              <p className={styles.ozetNot}>{ozet.kredi}</p>
              <p className={styles.ozetNot}>
                {byokMetin.ozet.kendiAnahtar} <a href={BYOK_AYARLARI}>{byokMetin.ozet.kendiAnahtarBag}</a>
              </p>
            </>
          ) : (
            <p className={styles.ozetNot} data-testid="ozet-yalniz-byok">
              {byokMetin.ozet.yalnizByok}
            </p>
          )}
          {byok || platformYz ? (
            <Dugme onClick={baslat} disabled={asama === 'akiyor'}>
              {asama === 'bitti' || asama === 'hata' ? ozet.yeniden : ozet.dugme}
            </Dugme>
          ) : (
            <Dugme href={BYOK_AYARLARI}>{byokMetin.ozet.kendiAnahtarBag}</Dugme>
          )}
        </>
      )}
      <p className={styles.ozetDurum} role="status" aria-live="polite">
        {asama === 'akiyor' ? ozet.hazirlaniyor : asama === 'bitti' ? ozet.tamamlandi : ''}
      </p>
      {asama === 'hata' ? (
        <p className={styles.hataMetni} role="alert">
          {hata}
          {byokOner ? (
            <>
              {' '}
              {byokMetin.ozet.hakBitti} <a href={BYOK_AYARLARI}>{byokMetin.ozet.kendiAnahtarBag}</a>
            </>
          ) : null}
        </p>
      ) : null}

      {/* A summary that stopped on the way is an error, never a shorter summary (roadmap 1.1). */}
      {cumleler.length && asama !== 'hata' ? (
        <div className={styles.ozetKagit}>
          <SerhliMetin etiket={ozet.baslik}>
            {cumleler.map((c) => (
              // The basis sits under the row, so on narrow screens the folded chips stay right under the sentence.
              <div key={c.index} className={styles.ozetSatir}>
                <SerhSatiri
                  serhEtiketi={ozet.cumleKaynaklari}
                  serh={<>{c.kaynaklar.map((k) => cipFor(k))}</>}
                >
                  <p className={styles.ozetCumle}>{c.metin}</p>
                  {c.destekleyici ? <p className={styles.ozetEk}>{ozet.destekleyici}</p> : null}
                  {cumleUyarilari(c.index)
                    .filter((u) => u.kod !== 'destekleyici_kaynak')
                    .map((u) => (
                      <p key={u.kod} className={styles.ozetUyari}>
                        {u.metin}
                      </p>
                    ))}
                </SerhSatiri>
                <button
                  type="button"
                  className={styles.dayanakDugme}
                  aria-expanded={Boolean(acik[c.index])}
                  aria-controls={`dayanak-${c.index}`}
                  onClick={() => setAcik((a) => ({ ...a, [c.index]: !a[c.index] }))}
                >
                  {acik[c.index] ? ozet.dayanagiGizle : ozet.dayanagiGoster}
                </button>
                <div id={`dayanak-${c.index}`} hidden={!acik[c.index]} className={styles.dayanak}>
                  {c.kaynaklar.map((k) => (
                    <figure key={k}>
                      <figcaption>
                        {doldur(ozet.kaynakNo, { no: no(k) })}: {chip(k)?.title}
                      </figcaption>
                      <blockquote>
                        <p>
                          <mark>{c.alinti[k]}</mark>
                        </p>
                      </blockquote>
                    </figure>
                  ))}
                </div>
              </div>
            ))}
          </SerhliMetin>
        </div>
      ) : null}

      {cekimser ? (
        <div className={styles.cekimser} role="status">
          <p>{cekimser}</p>
          <p>{ozet.cekimserAciklama}</p>
        </div>
      ) : null}

      {/* FR-19 refers to "the sources below", so the fixed warnings come before the source list. */}
      {asama === 'bitti' ? (
        <div className={styles.sabitUyarilar}>
          {sabit.map((u) => (
            <p key={u.kod}>{u.metin}</p>
          ))}
        </div>
      ) : null}

      {asama === 'bitti' && kullanilan.length ? (
        <div className={styles.ozetKaynaklar}>
          <h3>{ozet.kaynaklar}</h3>
          <ul>
            {kullanilan.map((c) => (
              <li key={c.id}>{cipFor(c.id)}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {asama === 'bitti' && kaldirildi ? (
        <p className={styles.ozetNot}>{byokMetin.ozet.sunucuReddetti}</p>
      ) : null}

      {asama === 'bitti' ? (
        <p className={styles.ozetNot}>
          {byokCalisti ? byokMetin.ozet.dusmedi : kredi ? doldur(ozet.harcanan, { kredi }) : ozet.dusmedi}
        </p>
      ) : null}
    </section>
  );
}
