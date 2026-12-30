'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import {
  ADAYLAR,
  adaySec,
  adaySil,
  cevabi,
  denetle,
  DENETIMLER,
  EN_COK_ADAY,
  kacCevap,
  konular,
  SORULAR,
  yeniNo,
  type Aday,
  type KonuKaydi,
  type Konum,
} from '../_cekirdek/konu.ts';
import type { Aktarim, YolSonucu } from '../_cekirdek/konu-yola.ts';
import { Degismeyen } from './Aktarim.tsx';
import type { Degistir } from './KonuBulma.tsx';

const A = tr.adaylar;
const Y = tr.yol;

/** The last screen: the candidates side by side, the checks, the page for the advisor, and the way into the road map. */
export function Adaylar({
  kayit,
  secili,
  baslik,
  degistir,
  git,
}: {
  kayit: KonuKaydi;
  secili: string;
  baslik: RefObject<HTMLHeadingElement | null>;
  degistir: Degistir;
  /** `yerine`: no step back to what was here. */
  git: (k: Konum, yerine?: boolean) => void;
}) {
  const [sec, setSec] = useState(secili);
  const aday = kayit.adaylar.find((a) => a.id === sec) ?? kayit.adaylar[0] ?? null;
  return (
    <>
      <h1 ref={baslik} tabIndex={-1}>
        {A.baslik}
      </h1>
      <p>{A.ne}</p>
      {aday ? (
        <>
          <fieldset className="kazu-giris__form konu-adaylar">
            <legend>{A.sec}</legend>
            {kayit.adaylar.map((a) => (
              <label key={a.id} className={a === aday ? 'secili' : undefined}>
                <input type="radio" name="konu-aday" checked={a === aday} onChange={() => setSec(a.id)} />
                <span>
                  <span className="konu-kisalt">{cevabi(a, 'soru') || A.sorusuz}</span>
                  <small className="kazu-soluk">
                    {A.dolu.replace('{n}', String(kacCevap(a))).replace('{t}', String(SORULAR.length))}
                  </small>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="konu-yollar">
            <button
              type="button"
              className="kazu-metin-dugme"
              onClick={() => git({ aday: aday.id, adim: SORULAR.length - 1 })}
            >
              {A.duzenle}
            </button>
            <button
              type="button"
              className="kazu-metin-dugme"
              onClick={() => {
                if (!window.confirm(A.silOnay)) return;
                degistir((k) => adaySil(k, aday.id));
                git({ aday: kayit.adaylar.find((a) => a !== aday)?.id ?? yeniNo(), adim: ADAYLAR }, true);
              }}
            >
              {A.sil}
            </button>
          </p>
          <fieldset className="yol-secim konu-denetim" aria-describedby="konu-denetim">
            <legend>{tr.denetim.baslik}</legend>
            <p id="konu-denetim" className="kazu-soluk">
              {tr.denetim.ne}
            </p>
            {DENETIMLER.map((d) => (
              <label key={d}>
                <input
                  type="checkbox"
                  checked={!!aday.denetim[d]}
                  onChange={(e) => {
                    const evet = e.target.checked;
                    degistir((k) => denetle(k, aday.id, d, evet));
                  }}
                />
                <span>{tr.denetim.soru[d]}</span>
              </label>
            ))}
          </fieldset>
          <Yola key={`${aday.id} ${cevabi(aday, 'soru')}`} aday={aday} degistir={degistir} />
          <Word aday={aday} digerleri={kayit.adaylar.filter((a) => a !== aday)} />
        </>
      ) : (
        <p>{A.yok}</p>
      )}
      {kayit.adaylar.length >= EN_COK_ADAY ? (
        <p className="kazu-soluk">{A.tamam}</p>
      ) : (
        <button type="button" className="kazu-ikincil" onClick={() => git({ aday: yeniNo(), adim: 0 })}>
          {A.ekle}
        </button>
      )}
      <p className="kazu-soluk">{A.nerede}</p>
    </>
  );
}

function Word({ aday, digerleri }: { aday: Aday; digerleri: readonly Aday[] }) {
  const [durum, setDurum] = useState<'bos' | 'hazirlaniyor' | 'indi' | 'hata'>('bos');
  const indir = async () => {
    if (durum === 'hazirlaniyor') return;
    setDurum('hazirlaniyor');
    try {
      const [{ konuDocx }, { dosyaAdi }] = await Promise.all([
        import('../_cekirdek/konu-docx.ts'),
        import('../../_cekirdek/docx-aktar.ts'),
      ]);
      const url = URL.createObjectURL(new Blob([(await konuDocx(aday, digerleri)) as BlobPart]));
      const a = document.createElement('a');
      a.href = url;
      a.download = dosyaAdi(tr.word.baslik);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setDurum('indi');
    } catch {
      setDurum('hata');
    }
  };
  return (
    <div>
      <button
        type="button"
        className="kazu-ikincil konu-ileri"
        aria-disabled={durum === 'hazirlaniyor'}
        onClick={() => void indir()}
      >
        {tr.word.indir}
      </button>
      <p role="status" className="konu-bildirim">
        {durum === 'bos' ? null : tr.word[durum]}
      </p>
    </div>
  );
}

/**
 * Hands the question over only when asked to, and asks again where the road map holds another one. The other answers go
 * into the empty places with the same press, and the page shows what was written.
 */
function Yola({ aday, degistir }: { aday: Aday; degistir: Degistir }) {
  const [sonuc, setSonuc] = useState<YolSonucu | { t: 'hata' } | null>(null);
  /** The other answers that found an empty place in the road map. */
  const [yazilan, setYazilan] = useState<readonly Aktarim[]>([]);
  const [kalan, setKalan] = useState<readonly Aktarim['alan'][]>([]);
  const [eksik, setEksik] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  const dugme = useRef<HTMLButtonElement>(null);
  const soru = cevabi(aday, 'soru');
  const dolu = sonuc?.t === 'dolu' ? sonuc.soru : null;
  useEffect(() => {
    if (dolu !== null) kutu.current?.focus();
  }, [dolu]);
  const yaz = async (gorulen: string | null) => {
    try {
      const { bosaGidecek, cevaplariYaz, doluKalan, soruyuYaz } = await import('../_cekirdek/konu-yola.ts');
      const s = soruyuYaz(aday, gorulen, konular(), degistir);
      // Without a road map the choice is kept, and offered there once it is set up.
      degistir((k) => adaySec(k, s.t === 'yok' ? aday.id : null));
      const yazili = s.t === 'yazildi' || s.t === 'ayni';
      const oburleri = yazili ? bosaGidecek(aday) : [];
      setKalan(yazili ? doluKalan(aday) : []);
      const oldu = !yazili || cevaplariYaz(oburleri);
      setYazilan(oldu ? oburleri : []);
      setEksik(!oldu);
      setSonuc(s);
    } catch {
      setSonuc({ t: 'hata' });
    }
    if (gorulen !== null) dugme.current?.focus();
  };
  if (!soru) return <p className="kazu-soluk">{Y.sorusuz}</p>;
  return (
    <div>
      <button ref={dugme} type="button" className="kazu-birincil konu-ileri" onClick={() => void yaz(null)}>
        {Y.yaz}
      </button>
      <div role="status" className="konu-bildirim">
        {sonuc && sonuc.t !== 'dolu' ? <p>{Y[sonuc.t === 'hata' ? 'yazilamadi' : sonuc.t]}</p> : null}
        {sonuc?.t === 'yok' ? (
          <a href="/kazu/yol">{Y.kur}</a>
        ) : sonuc?.t === 'yazildi' || sonuc?.t === 'ayni' ? (
          <a href="/kazu/yol">{Y.ac}</a>
        ) : null}
        {eksik ? <p>{Y.oburleriYazilamadi}</p> : null}
        {yazilan.length ? (
          <p>
            {Y.oburleriYazildi} {yazilan.map((x) => `"${Y.aktar.alan[x.alan]}"`).join(', ')}.
          </p>
        ) : null}
        <Degismeyen alanlar={kalan} />
      </div>
      {dolu !== null ? (
        <div ref={kutu} tabIndex={-1} role="group" aria-labelledby="konu-dolu" className="konu-is">
          <p id="konu-dolu">
            {Y.dolu} <q>{dolu}</q>
          </p>
          <p>{Y.doluSoru}</p>
          <p className="konu-yollar">
            <button type="button" className="kazu-ikincil" onClick={() => void yaz(dolu)}>
              {Y.degistir}
            </button>
            <button
              type="button"
              className="kazu-ikincil"
              onClick={() => {
                setSonuc(null);
                dugme.current?.focus();
              }}
            >
              {Y.birak}
            </button>
          </p>
        </div>
      ) : null}
    </div>
  );
}
