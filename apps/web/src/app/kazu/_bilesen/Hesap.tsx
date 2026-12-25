'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import tr from '@kazuist/i18n/tr/kazu.json';
import yazim from '@kazuist/i18n/tr/kazu-yazim.json';
import {
  hesaptakiler,
  hesaptanOku,
  saklayici,
  type Belge,
  type BelgeOzeti,
  type BelgeTuru,
  type HesapDurumu,
  type Saklayici,
} from '../_cekirdek/hesap.ts';

const H = tr.hesap;
const SAYFA: Record<BelgeTuru, string> = { taslak: '/kazu', yolculuk: '/kazu/yol' };
const girisYolu = (t: BelgeTuru) => `/giris?sonra=${encodeURIComponent(SAYFA[t])}`;
const an = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(iso));

/** Runs the account copy of one document for the life of the page. `durum` is null while the feature is off. */
export function useHesap(
  acik: boolean,
  secenek: Pick<
    Parameters<typeof saklayici>[0],
    'tur' | 'yerel' | 'govde' | 'icerik' | 'uygula' | 'acilabilir'
  >,
): { durum: HesapDurumu | null; islem: RefObject<Saklayici | null> } {
  const [durum, setDurum] = useState<HesapDurumu | null>(null);
  const islem = useRef<Saklayici | null>(null);
  const son = useRef(secenek);
  useEffect(() => {
    son.current = secenek;
  });
  const { tur, yerel } = secenek;
  useEffect(() => {
    if (!acik) return;
    const s = saklayici({
      tur,
      yerel,
      govde: () => son.current.govde(),
      icerik: () => son.current.icerik(),
      uygula: (i, bag) => son.current.uygula(i, bag),
      acilabilir: (i) => son.current.acilabilir?.(i) ?? true,
      durum: setDurum,
    });
    islem.current = s;
    void s.ac();
    const gizlendi = () => {
      if (document.visibilityState === 'hidden') void s.simdi();
    };
    document.addEventListener('visibilitychange', gizlendi);
    return () => {
      document.removeEventListener('visibilitychange', gizlendi);
      s.kapat();
      islem.current = null;
    };
  }, [acik, tur, yerel]);
  return { durum, islem };
}

/** Says where the work is stored and offers the next step: store, sign in, choose between two copies, remove. */
export function HesapCubugu({
  tur,
  durum,
  islem,
}: {
  tur: BelgeTuru;
  durum: HesapDurumu | null;
  islem: RefObject<Saklayici | null>;
}) {
  const [soruyor, setSoruyor] = useState(false);
  if (!durum) return null;
  const s = islem;
  if (durum.t === 'cakisma' && durum.yabanci)
    return (
      <div className="kazu-hesap kazu-hesap--cakisma" role="alert">
        <p>{yazim.hesap.yabanci}</p>
        <p className="kazu-sor__eylem">
          <button type="button" className="kazu-ikincil" onClick={() => window.location.reload()}>
            {yazim.hesap.yenile}
          </button>
        </p>
      </div>
    );
  if (durum.t === 'cakisma')
    return (
      <div className="kazu-hesap kazu-hesap--cakisma" role="alert">
        <p>
          <strong>{H.cakisma}</strong> {H.cakismaAlt.replace('{an}', an(durum.belge.updatedAt))}
        </p>
        {durum.yedeksiz ? <p>{H.yedeksiz}</p> : null}
        <p className="kazu-sor__eylem">
          <button type="button" className="kazu-ikincil" onClick={() => void s.current?.hesaptakiniAc()}>
            {H.hesaptaki}
          </button>
          <button type="button" className="kazu-ikincil" onClick={() => void s.current?.buradakiniKoru()}>
            {H.buradaki}
          </button>
        </p>
      </div>
    );
  if (durum.t === 'kapali')
    return (
      <div className="kazu-hesap">
        {soruyor ? (
          <div className="kazu-sor__onay" role="group" aria-label={H.sakla}>
            <p>
              {H.onay} <Link href="/hukuki/aydinlatma">{H.aydinlatma}</Link>
            </p>
            <p className="kazu-sor__eylem">
              <button
                type="button"
                className="kazu-birincil"
                onClick={() => {
                  setSoruyor(false);
                  void s.current?.basla();
                }}
              >
                {H.onayla}
              </button>
              <button type="button" className="kazu-ikincil" onClick={() => setSoruyor(false)}>
                {tr.sor.vazgec}
              </button>
            </p>
          </div>
        ) : (
          <p>
            <span className="kazu-soluk">{H.kapali}</span>{' '}
            <button type="button" className="kazu-metin-dugme" onClick={() => setSoruyor(true)}>
              {H.sakla}
            </button>
          </p>
        )}
      </div>
    );
  return (
    <div className="kazu-hesap">
      <p role="status">
        {durum.t === 'sinir' ? durum.mesaj : H.durum[durum.t]}{' '}
        {durum.t === 'oturum' ? <Link href={girisYolu(tur)}>{H.giris}</Link> : null}
        {durum.t === 'yok' ? (
          <button type="button" className="kazu-metin-dugme" onClick={() => void s.current?.basla()}>
            {H.yeniKopya}
          </button>
        ) : null}
        {durum.t === 'hata' || durum.t === 'sinir' ? (
          <button type="button" className="kazu-metin-dugme" onClick={() => void s.current?.yeniden()}>
            {H.yeniden}
          </button>
        ) : null}
        {durum.t === 'kaydedildi' && durum.yedek ? (
          <button type="button" className="kazu-metin-dugme" onClick={() => void s.current?.yedegeDon()}>
            {H.yedek}
          </button>
        ) : null}
        {durum.t === 'kaydedildi' ? (
          <button
            type="button"
            className="kazu-metin-dugme"
            onClick={() => {
              if (window.confirm(H.silOnay)) void s.current?.sil();
            }}
          >
            {H.sil}
          </button>
        ) : null}
      </p>
    </div>
  );
}

/**
 * Opens a document that was stored from another device. Asks the server only on a click. `onAc` answers false when the
 * document cannot be opened or stored in this browser.
 */
export function HesaptanAc({
  tur,
  onAc,
  hemen = false,
}: {
  tur: BelgeTuru;
  /** The click already happened, on the button this one replaces (HesaptanAcici.tsx): ask at once, keep the focus. */
  hemen?: boolean;
  onAc: (b: Belge) => boolean | Promise<boolean>;
}) {
  const [liste, setListe] = useState<BelgeOzeti[] | null>(null);
  const [durum, setDurum] = useState<HesapDurumu | null>(null);
  const ac = async (id: string) => {
    const r = await hesaptanOku(id);
    if (!r.ok) setDurum(r.d);
    else if (!(await onAc(r.belge))) setDurum({ t: 'hata' });
  };
  const getir = async () => {
    if (durum?.t === 'kaydediliyor') return;
    setDurum({ t: 'kaydediliyor' });
    const r = await hesaptakiler(tur);
    if (!r.ok) return setDurum(r.d);
    setDurum(null);
    const tek = r.belgeler[0];
    if (tur === 'yolculuk' && tek) await ac(tek.id);
    else setListe(r.belgeler);
  };
  const dugme = useRef<HTMLButtonElement>(null);
  const soruldu = useRef(false);
  useEffect(() => {
    if (!hemen || soruldu.current) return;
    soruldu.current = true;
    dugme.current?.focus();
    void getir();
  });
  return (
    <div className="kazu-hesap">
      {liste?.length ? (
        <>
          <p>{H.liste}</p>
          <ul className="kazu-hesap__liste">
            {liste.map((b) => (
              <li key={b.id}>
                <button type="button" className="kazu-ikincil" onClick={() => void ac(b.id)}>
                  {b.title.trim() || tr.giris.adsiz}
                  <small className="kazu-soluk">{an(b.updatedAt)}</small>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <button
          ref={dugme}
          type="button"
          className="kazu-metin-dugme"
          aria-disabled={durum?.t === 'kaydediliyor'}
          onClick={() => void getir()}
        >
          {H.ac}
        </button>
      )}
      <p role="status">
        {liste && !liste.length ? H.bos : null}
        {durum?.t === 'kaydediliyor'
          ? H.bakiliyor
          : durum?.t === 'oturum'
            ? H.durum.oturum
            : durum
              ? H.acilamadi
              : null}{' '}
        {durum?.t === 'oturum' ? <Link href={girisYolu(tur)}>{H.giris}</Link> : null}
      </p>
    </div>
  );
}
