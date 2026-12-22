'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import tr from '@kazuist/i18n/tr/kazu.json';
import {
  asamalar,
  azamiYariyil,
  coz,
  DUZEYLER,
  duzeltmeSonGun,
  oneriSonGun,
  simdiki,
  sure,
  yeniYolculuk,
  type Asama,
  type AsamaId,
  type Duzey,
  type Yolculuk,
} from '../_cekirdek/yolculuk.ts';
import type { PmDugum } from '../_cekirdek/analiz.ts';
import { bagi, yerelKopya, type Bag, type Icerik } from '../_cekirdek/hesap.ts';
import { Beyan } from './Beyan.tsx';
import { HesapCubugu, HesaptanAc, useHesap } from './Hesap.tsx';
import { KazuYuzu } from './KazuYuzu.tsx';
import { KazuyaSor } from './KazuyaSor.tsx';
import { Kolaj } from '../../_kolaj/Kolaj.tsx';

const Y = tr.yol;
const ANAHTAR = 'kazu.yol.v1';
const YONETMELIK = 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=21510&MevzuatTur=7&MevzuatTertip=5';
const doldur = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => String(v[k] ?? m));
const gun = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

type AlanMetni = { etiket: string; ipucu: string };
type AsamaMetni = { ad: string; ne: string; is: Record<string, string>; alan?: Record<string, AlanMetni> };
const metin = (id: AsamaId): AsamaMetni => Y.asama[id];

type Guncelle = (d: Yolculuk | ((onceki: Yolculuk) => Yolculuk)) => void;
/** Stages whose fields Kazu reads; the stage and the instruction share the name. */
const SORULAN = ['konu', 'yeterlik', 'oneri', 'izleme', 'savunma'] as const;

export function Yol({ hesapAcik }: { hesapAcik: boolean }) {
  const [hazir, setHazir] = useState(false);
  const [y, setY] = useState<Yolculuk | null>(null);
  const [kuruyor, setKuruyor] = useState(false);
  const [kayitHatasi, setKayitHatasi] = useState(false);
  const [surum, setSurum] = useState(0);
  const [yerel] = useState(() => yerelKopya(ANAHTAR));
  // The latest journey: Kazu's answer arrives seconds later and must not undo what was typed meanwhile.
  const son = useRef<Yolculuk | null>(null);
  useEffect(() => {
    son.current = coz(JSON.stringify(yerel.oku()));
    setY(son.current);
    setHazir(true);
  }, [yerel]);
  const guncelle: Guncelle = (d) => {
    const yeni = typeof d === 'function' ? (son.current ? d(son.current) : null) : d;
    if (!yeni) return;
    son.current = yeni;
    setY(yeni);
    setKayitHatasi(!yerel.yaz(yeni));
    hesap.islem.current?.degisti();
  };
  /** The account's journey replaces the one on the page; the form fields are drawn again from it. */
  const uygula = (i: Icerik, bag: Bag) => {
    const yeni = coz(JSON.stringify(i.body));
    if (!yeni || !yerel.yaz(yeni, bag)) return false;
    son.current = yeni;
    setY(yeni);
    setKuruyor(false);
    setSurum((n) => n + 1);
    setKayitHatasi(false);
    return true;
  };
  const hesap = useHesap(hesapAcik && !!y, {
    tur: 'yolculuk',
    yerel,
    govde: () => ({ ...son.current }),
    icerik: () => ({ title: Y.baslik, body: { ...son.current } }),
    uygula,
  });
  if (!hazir) return <div className="kazu" />;
  return (
    <div className="kazu kazu-yol">
      <header className="kazu-ust">
        <Link href="/" className="kazu-marka">
          Kazuist
        </Link>
        <Link href="/kazu" className="kazu-ust__bag">
          {Y.masa}
        </Link>
      </header>
      <div role="alert">{kayitHatasi ? <p className="kazu-uyari">{Y.kaydedilemedi}</p> : null}</div>
      <div className="kazu-yol__ic">
        {y ? <HesapCubugu tur="yolculuk" durum={hesap.durum} islem={hesap.islem} /> : null}
        {!y || kuruyor ? (
          <Kur
            y={y}
            hesaptan={hesapAcik && !y ? <HesaptanAc tur="yolculuk" onAc={(b) => uygula(b, bagi(b))} /> : null}
            onKur={(duzey, yariyil) => {
              guncelle(y ? { ...y, duzey, yariyil } : yeniYolculuk(duzey, yariyil));
              setKuruyor(false);
            }}
          />
        ) : (
          <Harita key={surum} y={y} guncelle={guncelle} onDegistir={() => setKuruyor(true)} />
        )}
      </div>
    </div>
  );
}

function Kur({
  y,
  hesaptan,
  onKur,
}: {
  y: Yolculuk | null;
  hesaptan: ReactNode;
  onKur: (d: Duzey, yariyil: number) => void;
}) {
  const [duzey, setDuzey] = useState<Duzey>(y?.duzey ?? 'yl');
  const [yariyil, setYariyil] = useState(y?.yariyil ?? 1);
  // One more than the longest programme, so a student past the limit can say so and see the warning.
  const secenek = Array.from({ length: azamiYariyil(duzey) + 1 }, (_, i) => i + 1);
  const gonder = (e: FormEvent) => {
    e.preventDefault();
    onKur(duzey, Math.min(yariyil, secenek.length));
  };
  return (
    <div className="kazu-giris kazu-yol__kur">
      <form className="kazu-giris__kutu" onSubmit={gonder}>
        <h1>{Y.kur.soru}</h1>
        <p className="kazu-soluk">{Y.kur.alt}</p>
        <label className="kazu-alan">
          <span>{Y.kur.duzey}</span>
          <select value={duzey} onChange={(e) => setDuzey(e.target.value as Duzey)}>
            {DUZEYLER.map((d) => (
              <option key={d} value={d}>
                {Y.duzey[d]}
              </option>
            ))}
          </select>
        </label>
        <label className="kazu-alan">
          <span>{Y.kur.yariyil}</span>
          <select
            value={Math.min(yariyil, secenek.length)}
            onChange={(e) => setYariyil(Number(e.target.value))}
            aria-describedby="kazu-yariyil-ipucu"
          >
            {secenek.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <small id="kazu-yariyil-ipucu" className="kazu-soluk">
            {Y.kur.yariyilIpucu}
          </small>
        </label>
        <button type="submit" className="kazu-birincil">
          {Y.kur.basla}
        </button>
        {hesaptan}
      </form>
      <Kolaj ad="yol" className="kolaj kazu-kolaj" boyut="(min-width: 60rem) 34rem, 16rem" />
    </div>
  );
}

/** Sets or removes one mark; a removed mark leaves no key behind. */
const isaret = (kayit: Record<string, true>, anahtar: string, acik: boolean): Record<string, true> => ({
  ...Object.fromEntries(Object.entries(kayit).filter(([k]) => k !== anahtar)),
  ...(acik ? { [anahtar]: true as const } : {}),
});

const ilkIs = (id: AsamaId, y: Yolculuk) =>
  Object.entries(metin(id).is).find(([n]) => !y.isler[`${id}.${n}`])?.[1] ?? null;

function sureMetni(a: Asama, y: Yolculuk): { gecti: boolean; metin: string } | null {
  const s = sure(a, y);
  if (!s) return null;
  const n = a.yariyil ?? 0;
  return {
    gecti: s.tur === 'gecti',
    metin: s.tur === 'kalan' ? doldur(Y.sure.kalan, { n, kalan: s.yariyil }) : doldur(Y.sure[s.tur], { n }),
  };
}

function Harita({ y, guncelle, onDegistir }: { y: Yolculuk; guncelle: Guncelle; onDegistir: () => void }) {
  const liste = asamalar(y.duzey);
  const simdi = simdiki(y);
  const [secili, setSecili] = useState<AsamaId>(simdi?.id ?? 'sonrasi');
  // On a phone the stage opens below the list, so a chosen stage takes the focus and scrolls into view.
  const [odak, setOdak] = useState(false);
  const sec = (id: AsamaId) => {
    setSecili(id);
    setOdak(true);
  };
  const asama = liste.find((a) => a.id === secili) ?? simdi ?? liste[0];
  const is = simdi ? ilkIs(simdi.id, y) : null;
  if (!asama) return null;
  return (
    <>
      <h1>{Y.baslik}</h1>
      <p className="kazu-soluk">
        {Y.duzey[y.duzey]}, {y.yariyil}. yarıyıl{' '}
        <button type="button" className="kazu-metin-dugme" onClick={onDegistir}>
          {Y.degistir}
        </button>
      </p>
      <section className="kazu-yol__simdi" aria-labelledby="kazu-simdi">
        <KazuYuzu className="kazu-yuz kazu-yuz--buyuk" />
        <h2 id="kazu-simdi">{Y.simdi}</h2>
        {simdi ? (
          <>
            <p className="kazu-yol__buyuk">{metin(simdi.id).ad}</p>
            {is ? (
              <p>
                <strong>{Y.siradaki}:</strong> {is}
              </p>
            ) : null}
          </>
        ) : (
          <p className="kazu-yol__buyuk">{Y.bitti}</p>
        )}
      </section>
      <div className="kazu-yol__iki">
        <nav aria-label={Y.asamalar}>
          <ol className="kazu-asamalar">
            {liste.map((a, i) => {
              const s = sureMetni(a, y);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    className={y.tamam[a.id] ? 'tamam' : ''}
                    aria-current={asama.id === a.id ? 'step' : undefined}
                    onClick={() => sec(a.id)}
                  >
                    <span className="kazu-no">{i + 1}</span>
                    <span>
                      {metin(a.id).ad}
                      {y.tamam[a.id] ? <span className="kazu-gizli">, {Y.tamam}</span> : null}
                      {s ? (
                        <small className={s.gecti ? 'kazu-sure kazu-sure--gecti' : 'kazu-sure'}>
                          {s.metin}
                        </small>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <AsamaAyrinti
          key={asama.id}
          a={asama}
          y={y}
          guncelle={guncelle}
          odak={odak}
          onSonraki={(yeni) => sec(simdiki(yeni)?.id ?? 'sonrasi')}
        />
      </div>
      <footer className="kazu-soluk kazu-yol__not">
        <p>{Y.sinir}</p>
        <p>
          {Y.not}{' '}
          <a href={YONETMELIK} target="_blank" rel="noopener noreferrer">
            {Y.kaynak}
          </a>
        </p>
      </footer>
    </>
  );
}

function AsamaAyrinti({
  a,
  y,
  odak,
  guncelle,
  onSonraki,
}: {
  a: Asama;
  y: Yolculuk;
  odak: boolean;
  guncelle: Guncelle;
  onSonraki: (y: Yolculuk) => void;
}) {
  const m = metin(a.id);
  const s = sureMetni(a, y);
  const baslikRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (odak) baslikRef.current?.focus();
    // The section is keyed by stage: this runs once for each stage that opens.
  }, []);
  const isaretle = (n: string, acik: boolean) =>
    guncelle({ ...y, isler: isaret(y.isler, `${a.id}.${n}`, acik) });
  const tamamla = () => {
    const bitti = !y.tamam[a.id];
    const yeni = { ...y, tamam: isaret(y.tamam, a.id, bitti) };
    guncelle(yeni);
    if (bitti) onSonraki(yeni);
  };
  const alanlar = Object.entries(m.alan ?? {});
  const gorev = SORULAN.find((g) => g === a.id);
  return (
    <section className="kazu-yol__asama" aria-labelledby="kazu-asama">
      <Kolaj ad={`asama-${a.id}`} className="kolaj kazu-asama__kolaj" boyut="11rem" />
      <h2 id="kazu-asama" ref={baslikRef} tabIndex={-1}>
        {m.ad}
      </h2>
      <p>{m.ne}</p>
      {s ? <p className={s.gecti ? 'kazu-sure kazu-sure--gecti' : 'kazu-sure'}>{s.metin}</p> : null}
      {a.id === 'yeterlik' || a.id === 'oneri' ? (
        <Tarih
          etiket={Y.tarih.yeterlik}
          deger={y.yeterlikTarihi}
          sonuc={oneriSonGun(y)}
          metin={Y.tarih.oneriSon}
          onDegis={(v) => guncelle({ ...y, yeterlikTarihi: v })}
        />
      ) : null}
      {a.id === 'sonrasi' ? (
        <Tarih
          etiket={Y.tarih.duzeltme}
          deger={y.duzeltmeTarihi}
          sonuc={duzeltmeSonGun(y)}
          metin={Y.tarih.duzeltmeSon}
          onDegis={(v) => guncelle({ ...y, duzeltmeTarihi: v })}
        />
      ) : null}
      <h3>{Y.isler}</h3>
      <ul className="kazu-kontrol">
        {Object.entries(m.is).map(([n, ad]) => (
          <li key={n}>
            <label>
              <input
                type="checkbox"
                checked={!!y.isler[`${a.id}.${n}`]}
                onChange={(e) => isaretle(n, e.target.checked)}
              />{' '}
              {ad}
            </label>
          </li>
        ))}
      </ul>
      {a.id === 'yazim' || a.id === 'teslim' ? (
        <Link href="/kazu" className="kazu-ikincil kazu-yol__bag">
          {Y.masayaGit}
        </Link>
      ) : null}
      {alanlar.length ? (
        <>
          <h3>{Y.calisma}</h3>
          <p className="kazu-soluk">{Y.calismaAlt}</p>
          {alanlar.map(([k, f]) => (
            <label key={k} className="kazu-alan">
              <span>{f.etiket}</span>
              <textarea
                rows={3}
                value={y.alanlar[`${a.id}.${k}`] ?? ''}
                placeholder={f.ipucu}
                onChange={(e) =>
                  guncelle({ ...y, alanlar: { ...y.alanlar, [`${a.id}.${k}`]: e.target.value } })
                }
              />
            </label>
          ))}
          {gorev ? (
            <KazuyaSor
              gorev={gorev}
              // The research question goes along, so an answer that drifts away from it can be seen.
              alanlar={[
                ...(a.id === 'konu'
                  ? []
                  : [
                      {
                        ad: 'konu.soru',
                        etiket: Y.asama.konu.alan.soru.etiket,
                        metin: y.alanlar['konu.soru'] ?? '',
                      },
                    ]),
                ...alanlar.map(([k, f]) => ({
                  ad: `${a.id}.${k}`,
                  etiket: f.etiket,
                  metin: y.alanlar[`${a.id}.${k}`] ?? '',
                })),
              ]}
              baglam={`${Y.duzey[y.duzey]}, ${y.yariyil}. yarıyıl`}
              cevap={y.yorumlar[a.id]}
              onCevap={(c) => guncelle((s) => ({ ...s, yorumlar: { ...s.yorumlar, [a.id]: c } }))}
            />
          ) : null}
          <WordIndir
            ad={m.ad}
            alanlar={alanlar.map(([k, f]) => [f.etiket, y.alanlar[`${a.id}.${k}`] ?? ''])}
          />
        </>
      ) : null}
      {a.id === 'teslim' ? <Beyan /> : null}
      <p className="kazu-soluk">{doldur(Y.dayanak, { madde: a.madde })}</p>
      <button type="button" className={y.tamam[a.id] ? 'kazu-ikincil' : 'kazu-birincil'} onClick={tamamla}>
        {y.tamam[a.id] ? Y.geriAl : Y.tamamla}
      </button>
    </section>
  );
}

function Tarih({
  etiket,
  deger,
  sonuc,
  metin: m,
  onDegis,
}: {
  etiket: string;
  deger: string;
  sonuc: string | null;
  metin: string;
  onDegis: (v: string) => void;
}) {
  return (
    <div className="kazu-yol__tarih">
      <label className="kazu-alan">
        <span>{etiket}</span>
        <input type="date" value={deger} onChange={(e) => onDegis(e.target.value)} />
      </label>
      <p role="status">{sonuc ? doldur(m, { tarih: gun(sonuc) }) : null}</p>
    </div>
  );
}

/** The filled fields of a stage as a Word document: one heading per question, one paragraph per line. */
function WordIndir({ ad, alanlar }: { ad: string; alanlar: [string, string][] }) {
  const [durum, setDurum] = useState<'bos' | 'hazirlaniyor' | 'hata'>('bos');
  const dolu = alanlar.filter(([, v]) => v.trim());
  const indir = async () => {
    setDurum('hazirlaniyor');
    try {
      const { dosyaAdi, taslakDocx } = await import('../_cekirdek/docx-aktar.ts');
      const govde: PmDugum = {
        type: 'doc',
        content: dolu.flatMap(([etiket, v]) => [
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: etiket }] },
          ...v
            .split(/\n+/)
            .filter((x) => x.trim())
            .map((x) => ({ type: 'paragraph', content: [{ type: 'text', text: x.trim() }] })),
        ]),
      };
      const bayt = await taslakDocx(govde, ad);
      const url = URL.createObjectURL(new Blob([bayt as BlobPart]));
      const bag = document.createElement('a');
      bag.href = url;
      bag.download = dosyaAdi(ad);
      bag.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setDurum('bos');
    } catch {
      setDurum('hata');
    }
  };
  return (
    <p>
      <button
        type="button"
        className="kazu-ikincil"
        disabled={!dolu.length || durum === 'hazirlaniyor'}
        onClick={() => void indir()}
      >
        {durum === 'hazirlaniyor' ? Y.hazirlaniyor : Y.word}
      </button>
      <span role="alert">{durum === 'hata' ? ` ${Y.wordHata}` : null}</span>
    </p>
  );
}
