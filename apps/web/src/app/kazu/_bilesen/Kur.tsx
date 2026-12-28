'use client';

import Link from 'next/link';
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Disiplin } from '../_cekirdek/disiplin.ts';
import type { AsamaId, Duzey } from '../_cekirdek/yolculuk.ts';
import type { KurVerisi } from './kur-verisi.ts';

export interface KurCevabi {
  duzey: Duzey;
  yariyil: number;
  bitenler: AsamaId[];
  sayilmayan: number;
  disiplin: Disiplin | null;
}

/** The questions the journey starts from. Its texts and rules come ready from the server (kur-verisi.ts). */
export function Kur({
  veri,
  ilk,
  kapali = false,
  tanitim = null,
  altinda = null,
  onKur,
  onIlgi,
  baslikNo,
}: {
  veri: KurVerisi;
  /** The answers given before, when they are being changed. */
  ilk?: KurCevabi & { soruldu: boolean };
  /** The page does not know yet whether there is a journey to open. */
  kapali?: boolean;
  /** Beside the form for a first visit: what the journey is, and the collage. */
  tanitim?: ReactNode;
  altinda?: ReactNode;
  onKur: (c: KurCevabi) => void;
  /** The student turned to the form. */
  onIlgi?: () => void;
  /** Set where the form is one view of the page: the heading takes the focus under this id (YolHaritasi.tsx). */
  baslikNo?: string;
}) {
  const M = veri.metin;
  const kimlik = useId();
  const soruNo = baslikNo ?? `${kimlik}-soru`;
  const [duzey, setDuzey] = useState<Duzey>(ilk?.duzey ?? 'yl');
  const [yariyil, setYariyil] = useState(ilk?.yariyil ?? 1);
  const [sayilmaz, setSayilmaz] = useState(ilk?.sayilmayan ?? 0);
  const [disiplin, setDisiplin] = useState<Disiplin | null>(ilk?.disiplin ?? null);
  const soru = veri.duzeyler.find((d) => d.id === duzey) ?? veri.duzeyler[0];
  const sorulan = soru?.asamalar ?? [];
  const [isaretli, setIsaretli] = useState<ReadonlySet<AsamaId>>(
    () => new Set(ilk?.bitenler.filter((id) => sorulan.some((a) => a.id === id))),
  );
  const bitenler = sorulan.map((a) => a.id).filter((id) => isaretli.has(id));
  const [hicbiri, setHicbiri] = useState(!!ilk?.soruldu && !bitenler.length);
  const [secilmedi, setSecilmedi] = useState(false);
  const dugme = useRef<HTMLButtonElement>(null);
  const son = soru?.sonYariyil ?? 1;
  const secilen = Math.min(yariyil, son);
  const enCok = Math.min(veri.enCokSayilmayan, secilen - 1);
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    if (!bitenler.length && !hicbiri) {
      // The message stands beside the button: moving to the boxes would scroll it out of a phone's screen.
      setSecilmedi(true);
      dugme.current?.focus();
      return;
    }
    onKur({ duzey, yariyil: secilen, bitenler, sayilmayan: Math.min(sayilmaz, enCok), disiplin });
  };
  return (
    <div className="kazu-giris kazu-yol__kur">
      <form className="kazu-giris__kutu" aria-labelledby={soruNo} onSubmit={gonder}>
        <h2 id={soruNo} tabIndex={baslikNo ? -1 : undefined}>
          {M.soru}
        </h2>
        <p className="kazu-soluk">
          {M.alt}
          {ilk ? null : ` ${M.kayitli}`}
        </p>
        {ilk ? null : (
          <p>
            <Link href="/kazu/konu" prefetch={false} className="yol-konu-bul">
              {M.konu}
            </Link>
          </p>
        )}
        <fieldset
          className="kazu-giris__form"
          disabled={kapali}
          aria-labelledby={soruNo}
          onFocus={onIlgi}
          onPointerEnter={onIlgi}
        >
          <label className="kazu-alan">
            <span>{M.duzey}</span>
            <select
              value={duzey}
              onChange={(e) => setDuzey(e.target.value as Duzey)}
              aria-describedby={`${kimlik}-duzey`}
            >
              {veri.duzeyler.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.ad}
                </option>
              ))}
            </select>
            <small id={`${kimlik}-duzey`} className="kazu-soluk">
              {M.duzeyIpucu}
            </small>
          </label>
          <label className="kazu-alan">
            <span>{M.yariyil}</span>
            <select
              value={secilen}
              onChange={(e) => setYariyil(Number(e.target.value))}
              aria-describedby={`${kimlik}-yariyil`}
            >
              {Array.from({ length: son }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
            <small id={`${kimlik}-yariyil`} className="kazu-soluk">
              {soru?.yariyilIpucu}
            </small>
          </label>
          {enCok ? (
            <label className="kazu-alan">
              <span>{M.sayilmayan}</span>
              <select
                value={Math.min(sayilmaz, enCok)}
                onChange={(e) => setSayilmaz(Number(e.target.value))}
                aria-describedby={`${kimlik}-sayilmayan`}
              >
                {Array.from({ length: enCok + 1 }, (_, n) => (
                  <option key={n} value={n}>
                    {n || M.sayilmayanYok}
                  </option>
                ))}
              </select>
              <small id={`${kimlik}-sayilmayan`} className="kazu-soluk">
                {M.sayilmayanIpucu}
              </small>
            </label>
          ) : null}
          <DisiplinAlani metin={veri.disiplin} deger={disiplin} onDegis={setDisiplin} />
          <fieldset className="yol-secim" aria-describedby={`${kimlik}-ipucu`}>
            <legend>{M.bitenler}</legend>
            <p id={`${kimlik}-ipucu`} className="kazu-soluk">
              {M.bitenlerIpucu}
            </p>
            {sorulan.map(({ id, ad }) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={isaretli.has(id)}
                  onChange={(e) => {
                    const yeni = new Set(isaretli);
                    if (e.target.checked) yeni.add(id);
                    else yeni.delete(id);
                    setIsaretli(yeni);
                    setHicbiri(false);
                    setSecilmedi(false);
                  }}
                />
                <span>{ad}</span>
              </label>
            ))}
            <p className="yol-secim__ya">{M.yaDa}</p>
            <label>
              <input
                type="checkbox"
                checked={hicbiri}
                onChange={(e) => {
                  setHicbiri(e.target.checked);
                  if (e.target.checked) setIsaretli(new Set());
                  setSecilmedi(false);
                }}
              />
              <span>{M.hicbiri}</span>
            </label>
          </fieldset>
          <p id={`${kimlik}-hata`} role="alert" className="yol-secim__hata">
            {secilmedi ? M.secin : null}
          </p>
          <button
            ref={dugme}
            type="submit"
            className="kazu-birincil"
            aria-describedby={secilmedi ? `${kimlik}-hata` : undefined}
          >
            {M.basla}
          </button>
        </fieldset>
        {altinda}
      </form>
      {tanitim}
    </div>
  );
}

/** The field of study: a fixed list. */
export function DisiplinAlani({
  kimlik: alan,
  metin,
  deger,
  onDegis,
}: {
  kimlik?: string;
  metin: KurVerisi['disiplin'];
  deger: Disiplin | null;
  onDegis: (d: Disiplin | null) => void;
}) {
  const kimlik = useId();
  return (
    <label className="kazu-alan">
      <span>{metin.etiket}</span>
      <select
        id={alan}
        value={deger ?? ''}
        onChange={(e) => onDegis(metin.secenek.find(([d]) => d === e.target.value)?.[0] ?? null)}
        aria-describedby={kimlik}
      >
        <option value="">{metin.yok}</option>
        {metin.secenek.map(([d, ad]) => (
          <option key={d} value={d}>
            {ad}
          </option>
        ))}
      </select>
      <small id={kimlik} className="kazu-soluk">
        {metin.ipucu}
      </small>
    </label>
  );
}
