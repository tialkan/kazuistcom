'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  bekleyenler,
  bosSatir,
  doluSatirlar,
  DURUMLAR,
  DUZELTME_TURLERI,
  duzeltmeler,
  EN_COK_METIN,
  EN_COK_SATIR,
  EN_COK_YER,
  gerekceEksik,
  KIMDEN,
  satirDegistir,
  satirEkle,
  satirSil,
  type Kimden,
  type ListeDurumu,
  type Satir,
} from '../_cekirdek/duzeltme.ts';

const D = tr.duzeltme;
const SUNUCU: ListeDurumu = { satirlar: [], sorun: null };
const gun = (iso: string) => iso.split('-').reverse().join('.');

export const useDuzeltmeler = (): ListeDurumu =>
  useSyncExternalStore(
    (f) => duzeltmeler().abone(f),
    () => duzeltmeler().al(),
    () => SUNUCU,
  );

/** What a closed list says about itself. */
export function duzeltmeSayaci({ satirlar }: ListeDurumu): string {
  const n = bekleyenler(satirlar).length;
  if (n) return D.sayac.bekleyen.replace('{n}', String(n));
  return doluSatirlar(satirlar).length ? D.sayac.bitti : D.sayac.bos;
}

/** Asks the list to open on a line to write on. A new object on every tap, so a second tap leads there again. */
export interface YazmaIstegi {
  kimden: Kimden;
}

/**
 * The correction list itself, the same on the road map and in the panel of the desk. Every keystroke is stored in this
 * browser; nothing here is given to "Kazu'ya sor" or to the account copy (duzeltme.ts).
 */
export function DuzeltmeListesi({ yaz, kimden }: { yaz: YazmaIstegi | null; kimden: Kimden }) {
  const { satirlar, sorun } = useDuzeltmeler();
  const kimlik = useId();
  const [acik, setAcik] = useState<string | null>(null);
  const [suz, setSuz] = useState<Kimden | ''>('');
  const [odak, setOdak] = useState<{ id: string } | null>(null);
  const [word, setWord] = useState<'bos' | 'hazirlaniyor' | 'hata'>('bos');
  const ekleDugmesi = useRef<HTMLButtonElement>(null);
  const istekNo = (id: string) => `${kimlik}-istek-${id}`;
  const depo = duzeltmeler();

  /** One line without a request at a time: a second tap leads back to it. */
  const ekle = (k: Kimden) => {
    const yeni = bosSatir(k);
    const bos = depo.al().satirlar.find((s) => !s.istek.trim() && !s.yanit.trim() && !s.yer.trim());
    const s = bos ?? yeni;
    depo.degistir((l) =>
      bos ? satirDegistir(l, bos.id, { kimden: k, tarih: yeni.tarih }) : satirEkle(l, yeni),
    );
    if (!depo.al().satirlar.some((x) => x.id === s.id)) return;
    setSuz('');
    setAcik(s.id);
    setOdak({ id: s.id });
  };
  useEffect(() => {
    if (yaz) ekle(yaz.kimden);
  }, [yaz]);
  useEffect(() => {
    const e = odak && document.getElementById(istekNo(odak.id));
    if (!e) return;
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: 'center' });
  }, [odak]);

  if (sorun === 'okunamadi') return <p role="alert">{D.sorun.okunamadi}</p>;
  const gorunen = suz ? satirlar.filter((s) => s.kimden === suz) : satirlar;
  const doldu = satirlar.length >= EN_COK_SATIR;
  const indir = async () => {
    setWord('hazirlaniyor');
    try {
      const [{ duzeltmeDocx }, { dosyaAdi }] = await Promise.all([
        import('../_cekirdek/duzeltme-docx.ts'),
        import('../_cekirdek/docx-aktar.ts'),
      ]);
      const url = URL.createObjectURL(new Blob([(await duzeltmeDocx(gorunen)) as BlobPart]));
      const a = document.createElement('a');
      a.href = url;
      a.download = dosyaAdi(suz ? `${D.word.baslik}, ${D.kimden[suz]}` : D.word.baslik);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setWord('bos');
    } catch {
      setWord('hata');
    }
  };
  return (
    <div className="kazu-duzeltme">
      <p>{D.ne}</p>
      <p className="kazu-soluk">{D.nerede}</p>
      <div role="alert">
        {sorun === 'yazilamadi' ? <p className="kazu-uyari">{D.sorun.yazilamadi}</p> : null}
      </div>
      {satirlar.length > 1 ? (
        <label className="kazu-alan">
          <span>{D.suz}</span>
          <select value={suz} onChange={(e) => setSuz(KIMDEN.find((k) => k === e.target.value) ?? '')}>
            <option value="">{D.hepsi}</option>
            {KIMDEN.map((k) => (
              <option key={k} value={k}>
                {D.kimden[k]}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {gorunen.length ? (
        <ol className="kazu-duzeltme__liste" aria-label={D.liste}>
          {gorunen.map((s) => (
            <SatirKarti
              key={s.id}
              s={s}
              acik={acik === s.id}
              istekNo={istekNo(s.id)}
              onAc={() => setAcik(acik === s.id ? null : s.id)}
              onDegis={(p) => depo.degistir((l) => satirDegistir(l, s.id, p))}
              onSil={() => {
                if ((s.istek.trim() || s.yanit.trim()) && !window.confirm(D.silOnay)) return;
                depo.degistir((l) => satirSil(l, s.id));
                ekleDugmesi.current?.focus();
              }}
            />
          ))}
        </ol>
      ) : (
        <p className="kazu-soluk">{D.bosListe}</p>
      )}
      {doldu ? <p role="status">{D.dolu.replace('{n}', String(EN_COK_SATIR))}</p> : null}
      <p>
        <button
          ref={ekleDugmesi}
          type="button"
          className="kazu-ikincil"
          aria-disabled={doldu}
          onClick={() => ekle(suz || kimden)}
        >
          {D.ekle}
        </button>
      </p>
      {doluSatirlar(gorunen).length ? (
        <>
          {satirlar.length > 1 ? <p className="kazu-soluk">{D.word.ne}</p> : null}
          <p>
            <button
              type="button"
              className="kazu-ikincil"
              aria-disabled={word === 'hazirlaniyor'}
              onClick={() => (word === 'hazirlaniyor' ? undefined : void indir())}
            >
              {word === 'hazirlaniyor' ? D.word.hazirlaniyor : D.word.indir}
            </button>
            <span role="alert">{word === 'hata' ? ` ${D.word.hata}` : null}</span>
          </p>
        </>
      ) : null}
    </div>
  );
}

function SatirKarti({
  s,
  acik,
  istekNo,
  onAc,
  onDegis,
  onSil,
}: {
  s: Satir;
  acik: boolean;
  istekNo: string;
  onAc: () => void;
  onDegis: (p: Partial<Omit<Satir, 'id' | 'degisti'>>) => void;
  onSil: () => void;
}) {
  const A = D.alan;
  const kimlik = useId();
  const eksik = gerekceEksik(s);
  return (
    <li className="kazu-duzeltme__satir">
      <button type="button" className="kazu-duzeltme__ac" aria-expanded={acik} onClick={onAc}>
        <span>{s.istek.trim() || D.yazilmadi}</span>
        <small>
          {[D.kimden[s.kimden], s.tarih ? gun(s.tarih) : '', s.yer.trim(), D.durum[s.durum]]
            .filter(Boolean)
            .join(' · ')}
          {eksik ? <strong className="yol-uyari"> · {D.gerekceEksik}</strong> : null}
        </small>
      </button>
      {acik ? (
        <div className="kazu-duzeltme__alanlar">
          <label className="kazu-alan">
            <span>{A.istek.etiket}</span>
            <textarea
              id={istekNo}
              rows={3}
              maxLength={EN_COK_METIN}
              value={s.istek}
              placeholder={A.istek.ipucu}
              onChange={(e) => onDegis({ istek: e.target.value })}
            />
          </label>
          <label className="kazu-alan">
            <span>{A.durum}</span>
            <select
              value={s.durum}
              onChange={(e) => {
                const durum = DURUMLAR.find((x) => x === e.target.value);
                if (durum) onDegis({ durum });
              }}
            >
              {DURUMLAR.map((x) => (
                <option key={x} value={x}>
                  {D.durum[x]}
                </option>
              ))}
            </select>
          </label>
          <label className="kazu-alan">
            <span>{A.yanit[s.durum]}</span>
            <textarea
              rows={3}
              maxLength={EN_COK_METIN}
              value={s.yanit}
              required={s.durum === 'yapmadim'}
              aria-invalid={eksik}
              aria-describedby={`${kimlik}-yanit`}
              onChange={(e) => onDegis({ yanit: e.target.value })}
            />
          </label>
          <p id={`${kimlik}-yanit`} role="status" className="yol-uyari">
            {eksik ? D.yanitGerekli : null}
          </p>
          <div className="kazu-duzeltme__iki">
            <label className="kazu-alan">
              <span>{A.kimden}</span>
              <select
                value={s.kimden}
                onChange={(e) => {
                  const kimden = KIMDEN.find((x) => x === e.target.value);
                  if (kimden) onDegis({ kimden });
                }}
              >
                {KIMDEN.map((x) => (
                  <option key={x} value={x}>
                    {D.kimden[x]}
                  </option>
                ))}
              </select>
            </label>
            <label className="kazu-alan">
              <span>{A.tarih}</span>
              <input type="date" value={s.tarih} onChange={(e) => onDegis({ tarih: e.target.value })} />
            </label>
            <label className="kazu-alan">
              <span>{A.yer.etiket}</span>
              <input
                value={s.yer}
                maxLength={EN_COK_YER}
                placeholder={A.yer.ipucu}
                onChange={(e) => onDegis({ yer: e.target.value })}
              />
            </label>
            <label className="kazu-alan">
              <span>{A.tur}</span>
              <select
                value={s.tur ?? ''}
                onChange={(e) => onDegis({ tur: DUZELTME_TURLERI.find((x) => x === e.target.value) ?? null })}
              >
                <option value="">{A.turYok}</option>
                {DUZELTME_TURLERI.map((x) => (
                  <option key={x} value={x}>
                    {D.tur[x]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button type="button" className="kazu-metin-dugme" onClick={onSil}>
            {D.sil}
          </button>
        </div>
      ) : null}
    </li>
  );
}
