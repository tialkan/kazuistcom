'use client';

import { useState, type FormEvent } from 'react';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { Dugme, FormAlani } from '@kazuist/ui';
import styles from './hesap.module.css';
import { istek } from './istek';
import { aydinlatmaOkundu, kosullariKabulEt } from './riza-kaydi';
import { BagliMetin, KosulKutusu } from './RizaEtiketi';

const h = tr.sayfa.hesap;

/** POST /api/auth/sign-out ends this session on the server and clears the cookie, then goes home. */
export function CikisDugmesi() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function cik() {
    setBusy(true);
    setError(false);
    const r = await istek('/api/auth/sign-out', { govde: {} });
    if (r.ok) {
      window.location.assign('/');
      return;
    }
    setBusy(false);
    setError(true);
  }
  return (
    <div>
      <Dugme tur="ikincil" disabled={busy} aria-busy={busy} onClick={() => void cik()}>
        {busy ? h.cikiliyor : h.cikis}
      </Dugme>
      <div role="alert">{error ? <p className={styles.hata}>{h.cikisHata}</p> : null}</div>
    </div>
  );
}

/** Display name through PATCH /api/v1/me. */
export function ProfilFormu({ ad }: { ad: string }) {
  const [busy, setBusy] = useState(false);
  const [durum, setDurum] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setDurum(null);
    setError(null);
    const name = String(new FormData(e.currentTarget).get('name') ?? '').trim();
    const r = await istek('/api/v1/me', { method: 'PATCH', govde: { name } });
    setBusy(false);
    if (r.ok) setDurum(h.adKaydedildi);
    else setError(r.mesaj ?? tr.hata.genel);
  }
  return (
    <form className={`${styles.form} ${styles.dar}`} onSubmit={submit}>
      <FormAlani
        id="profil-ad"
        name="name"
        type="text"
        etiket={h.ad}
        autoComplete="name"
        maxLength={120}
        defaultValue={ad}
        required
      />
      <div role="status">{durum ? <p className={styles.durum}>{durum}</p> : null}</div>
      <div role="alert">{error ? <p className={styles.hata}>{error}</p> : null}</div>
      <div className={styles.eylemler}>
        <Dugme type="submit" tur="ikincil" disabled={busy} aria-busy={busy}>
          {busy ? tr.form.bekleyin : h.adKaydet}
        </Dugme>
      </div>
    </form>
  );
}

type Durum = 'idle' | 'busy' | 'done' | 'error';

/**
 * Terms reminder: accounts opened by e-mail code, Google or Apple accept the terms here for the first time, the others
 * after a new version (`degisti`). Same sentence, box and rows as the sign up form.
 */
export function KosulHatirlatma({ surum, degisti }: { surum: string; degisti: boolean }) {
  const [state, setState] = useState<Durum>('idle');
  const s = tr.sayfa.riza;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // The box is `required`, so the browser stops an unticked form before this.
    if (new FormData(e.currentTarget).get('riza') !== 'on') return;
    setState('busy');
    setState((await kosullariKabulEt(surum)) ? 'done' : 'error');
  }
  if (state === 'done')
    return (
      <p className={styles.durum} role="status">
        {s.tamam}
      </p>
    );
  return (
    <section className={`${styles.kutu} ${styles['kutu--uyari']}`} aria-labelledby="riza-baslik">
      <h2 id="riza-baslik">{degisti ? s.baslik : s.ilkBaslik}</h2>
      <p>{degisti ? s.aciklama : s.ilkAciklama}</p>
      <form onSubmit={submit}>
        <KosulKutusu />
        <div role="alert">{state === 'error' ? <p className={styles.hata}>{s.hata}</p> : null}</div>
        <Dugme type="submit" disabled={state === 'busy'} aria-busy={state === 'busy'}>
          {state === 'busy' ? tr.form.bekleyin : s.dugme}
        </Dugme>
      </form>
    </section>
  );
}

/**
 * Privacy notice: a separate section that asks for nothing. The button only records that the text was read and
 * understood; no feature depends on it (ADR-0044, KVKK decision 2026/347).
 */
export function AydinlatmaHatirlatma({ surum, degisti }: { surum: string; degisti: boolean }) {
  const [state, setState] = useState<Durum>('idle');
  const s = tr.sayfa.aydinlatma;
  async function okundu() {
    setState('busy');
    setState((await aydinlatmaOkundu(surum)).ok ? 'done' : 'error');
  }
  if (state === 'done')
    return (
      <p className={styles.durum} role="status">
        {s.tamam}
      </p>
    );
  return (
    <section className={styles.kutu} aria-labelledby="aydinlatma-baslik">
      <h2 id="aydinlatma-baslik">{degisti ? s.baslik : s.ilkBaslik}</h2>
      <p>
        <BagliMetin metin={degisti ? s.aciklama : tr.form.aydinlatma} />
      </p>
      <div role="alert">{state === 'error' ? <p className={styles.hata}>{s.hata}</p> : null}</div>
      <Dugme
        tur="ikincil"
        disabled={state === 'busy'}
        aria-busy={state === 'busy'}
        onClick={() => void okundu()}
      >
        {state === 'busy' ? tr.form.bekleyin : s.dugme}
      </Dugme>
    </section>
  );
}
