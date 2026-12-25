'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { Dugme, FormAlani } from '@kazuist/ui';
import { EpostaDogrulama } from './EpostaDogrulama';
import styles from './hesap.module.css';
import { istek } from './istek';
import { restoreHeader } from '@/server/auth/restore-header';
import { hatirlaBasligi, passkeyDestekleniyor, passkeyIleGiris } from './passkey';
import { aydinlatmaSunuldu, kampanyaYaz, kosullariKabulEt } from './riza-kaydi';
import { BagliMetin, KosulKutusu } from './RizaEtiketi';

const f = tr.form;

/** Version of each text shown on /kayit (content/hukuki front matter, read by the server page). */
export interface KayitSurumleri {
  kosullar: string;
  aydinlatma: string;
  /** Null while campaign consent is closed (server/auth/kampanya.ts): the box is not shown. */
  acikRiza: string | null;
}

type Kip = 'parola' | 'kod' | 'totp';

/**
 * Sign up and sign in for /kayit and /giris. Calls Better Auth on our own origin; the session cookie is
 * HttpOnly and set by the server. Sign in offers password, a one time e-mail code and a passkey; a
 * password sign in of an account with TOTP continues with the second step. Without
 * "Beni hatırla" every one of them opens a session that ends with the browser (server/auth/remember-me.ts). Sign up
 * asks for the terms and age in one box, shows the privacy notice without asking anything, offers campaign e-mail in
 * an optional box while that consent is open, and records each separately (ADR-0044); the address check follows and can be skipped.
 * `ust` is the heading of /kayit: it asks to create an account, so the address check replaces it.
 */
export function HesapFormu(
  props:
    | { kind: 'giris'; sonra: string }
    | { kind: 'kayit'; sonra: string; surumler: KayitSurumleri; ust: ReactNode },
) {
  const { kind, sonra } = props;
  const ust = props.kind === 'kayit' ? props.ust : null;
  const [kip, setKip] = useState<Kip>('parola');
  const [eposta, setEposta] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<string | null>(null);
  const [rizaHata, setRizaHata] = useState(false);
  const [kampanyaHata, setKampanyaHata] = useState(false);
  const [dogrulanacak, setDogrulanacak] = useState<string | null>(null);
  const [hatirla, setHatirla] = useState(false);
  /** The code of a closed account that can still be opened again (server/auth/restore.ts). */
  const [kapali, setKapali] = useState<{ otp: string; mesaj: string } | null>(null);

  const git = () => window.location.assign(sonra);

  async function kayit(data: FormData) {
    if (props.kind !== 'kayit') return;
    if (data.get('riza') !== 'on') {
      setError(f.rizaGerekli);
      return;
    }
    const email = String(data.get('email') ?? '');
    const r = await istek('/api/auth/sign-up/email', {
      govde: {
        email,
        password: String(data.get('password') ?? ''),
        name: String(data.get('name') ?? '').trim() || email.split('@')[0],
        rememberMe: false,
      },
    });
    if (!r.ok) {
      setError(r.mesaj ?? f.kayitHata);
      return;
    }
    const { surumler } = props;
    // Each row on its own: a notice row that is not written brings back the notice section on /hesap.
    const kabul = await kosullariKabulEt(surumler.kosullar);
    await aydinlatmaSunuldu(surumler.aydinlatma);
    if (surumler.acikRiza && data.get('acik_riza_pazarlama') === 'on')
      setKampanyaHata(!(await kampanyaYaz(surumler.acikRiza, true, {})).ok);
    if (kabul) setDogrulanacak(email);
    else setRizaHata(true);
  }

  async function parolaIleGiris(data: FormData) {
    const r = await istek<{ twoFactorRedirect?: boolean }>('/api/auth/sign-in/email', {
      govde: {
        email: String(data.get('email') ?? ''),
        password: String(data.get('password') ?? ''),
        rememberMe: hatirla,
      },
    });
    if (!r.ok) {
      setError(r.mesaj ?? f.girisHata);
      return;
    }
    if (r.veri?.twoFactorRedirect) {
      setKip('totp');
      return;
    }
    git();
  }

  async function kodIste() {
    setError(null);
    setBilgi(null);
    const input = document.getElementById('hesap-eposta') as HTMLInputElement | null;
    if (!input?.reportValidity()) return;
    setBusy(true);
    const r = await istek('/api/auth/email-otp/send-verification-otp', {
      govde: { email: eposta, type: 'sign-in' },
    });
    setBusy(false);
    if (!r.ok) {
      setError(r.mesaj ?? tr.hata.genel);
      return;
    }
    setKip('kod');
    setBilgi(f.kodGonderildi);
  }

  async function kodIleGiris(otp: string, geriAc = false) {
    const r = await istek('/api/auth/sign-in/email-otp', {
      govde: { email: eposta, otp },
      basliklar: { ...hatirlaBasligi(hatirla), ...(geriAc ? { [restoreHeader]: '1' } : {}) },
    });
    if (r.ok) git();
    else if (r.kod === 'hesap_geri_acilabilir' && r.mesaj) setKapali({ otp, mesaj: r.mesaj });
    else {
      setKapali(null);
      setError(r.mesaj ?? f.kodHata);
    }
  }

  async function geriAc(otp: string) {
    setBusy(true);
    await kodIleGiris(otp, true);
    setBusy(false);
  }

  async function ikinciAdim(data: FormData) {
    const r = await istek('/api/auth/two-factor/verify-totp', {
      govde: { code: String(data.get('totp') ?? '') },
    });
    if (r.ok) git();
    else setError(r.mesaj ?? f.totpHata);
  }

  async function passkey() {
    setError(null);
    if (!passkeyDestekleniyor()) {
      setError(tr.sayfa.guvenlik.passkey.desteklenmiyor);
      return;
    }
    setBusy(true);
    const hata = await passkeyIleGiris(hatirla).catch(() => f.passkeyHata);
    setBusy(false);
    if (hata) setError(hata);
    else git();
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const data = new FormData(e.currentTarget);
    try {
      if (kind === 'kayit') await kayit(data);
      else if (kip === 'kod') await kodIleGiris(String(data.get('otp') ?? ''));
      else if (kip === 'totp') await ikinciAdim(data);
      else await parolaIleGiris(data);
    } finally {
      setBusy(false);
    }
  }

  const kampanyaNotu = kampanyaHata ? (
    <p className={`${styles.hata} ${styles.dar}`} role="alert">
      {f.kampanyaKayitHata}
    </p>
  ) : null;

  if (dogrulanacak)
    return (
      <>
        {kampanyaNotu}
        <EpostaDogrulama eposta={dogrulanacak} sonra={sonra} ilkGonder />
      </>
    );

  if (rizaHata)
    return (
      <>
        {ust}
        <div className={styles.dar}>
          <p className={styles.hata} role="alert">
            {f.rizaKayitHata}
          </p>
          {kampanyaNotu}
          <Dugme href="/hesap">{tr.sayfa.hesap.baslik}</Dugme>
        </div>
      </>
    );

  // The alert region exists from the first render so a new error is announced.
  const hataKutusu = (
    <div role="alert">
      {error ? (
        <p id="hesap-hata" className={styles.hata}>
          {error}
        </p>
      ) : null}
    </div>
  );

  if (kapali)
    return (
      <section className={styles.dar} aria-labelledby="hesap-kapali">
        <h2 id="hesap-kapali">{f.geriAcBaslik}</h2>
        <p role="status">{kapali.mesaj}</p>
        <div className={styles.eylemler}>
          <Dugme disabled={busy} aria-busy={busy} onClick={() => void geriAc(kapali.otp)}>
            {busy ? f.bekleyin : f.geriAc}
          </Dugme>
          <Dugme
            tur="ikincil"
            disabled={busy}
            onClick={() => {
              setKapali(null);
              setKip('parola');
              setBilgi(f.geriAcVazgecildi);
            }}
          >
            {f.geriAcmaktanVazgec}
          </Dugme>
        </div>
      </section>
    );

  if (kip === 'totp')
    return (
      <form className={`${styles.form} ${styles.dar}`} onSubmit={submit}>
        <h2>{f.ikinciAdimBaslik}</h2>
        <p>{f.ikinciAdimAciklama}</p>
        <FormAlani
          id="hesap-totp"
          name="totp"
          etiket={f.totpKod}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
        />
        {hataKutusu}
        <div className={styles.eylemler}>
          <Dugme type="submit" disabled={busy} aria-busy={busy}>
            {busy ? f.bekleyin : f.totpDugme}
          </Dugme>
        </div>
      </form>
    );

  return (
    <>
      {ust}
      <div className={styles.dar}>
        <form className={styles.form} onSubmit={submit} aria-describedby={error ? 'hesap-hata' : undefined}>
          {kind === 'kayit' && (
            <FormAlani
              id="hesap-ad"
              name="name"
              type="text"
              etiket={f.ad}
              autoComplete="name"
              maxLength={120}
            />
          )}
          <FormAlani
            id="hesap-eposta"
            name="email"
            type="email"
            etiket={f.eposta}
            autoComplete="email"
            value={eposta}
            onChange={(e) => setEposta(e.target.value)}
            required
          />
          {kip === 'kod' ? (
            <FormAlani
              id="hesap-kod"
              name="otp"
              etiket={f.kod}
              ipucu={f.kodIpucu}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
            />
          ) : (
            <FormAlani
              id="hesap-parola"
              name="password"
              type="password"
              etiket={f.parola}
              ipucu={kind === 'kayit' ? f.parolaIpucu : undefined}
              autoComplete={kind === 'kayit' ? 'new-password' : 'current-password'}
              minLength={kind === 'kayit' ? 10 : undefined}
              maxLength={128}
              required
            />
          )}
          {props.kind === 'kayit' && (
            <>
              <KosulKutusu />
              {props.surumler.acikRiza ? (
                <fieldset className={styles.grup}>
                  <legend>{f.kampanya}</legend>
                  <label className={styles.secim}>
                    <input type="checkbox" name="acik_riza_pazarlama" />
                    <span>{tr.sayfa.bildirimler.ticari.onay}</span>
                  </label>
                  <a href="/hukuki/acik-riza" target="_blank" rel="noopener">
                    {tr.sayfa.bildirimler.ticari.metin}
                  </a>
                </fieldset>
              ) : null}
              <p id="kayit-aydinlatma">
                <BagliMetin metin={f.aydinlatma} />
              </p>
            </>
          )}
          {kind === 'giris' && (
            <label className={styles.secim}>
              <input
                type="checkbox"
                name="hatirla"
                checked={hatirla}
                onChange={(e) => setHatirla(e.target.checked)}
              />
              <span>{f.hatirla}</span>
            </label>
          )}
          {bilgi ? (
            <p className={styles.durum} role="status">
              {bilgi}
            </p>
          ) : null}
          {hataKutusu}
          <div className={styles.eylemler}>
            <Dugme type="submit" disabled={busy} aria-busy={busy}>
              {busy
                ? f.bekleyin
                : kind === 'kayit'
                  ? f.kayitDugme
                  : kip === 'kod'
                    ? f.kodDugme
                    : f.girisDugme}
            </Dugme>
            {kind === 'giris' && kip === 'parola' && <a href="/parola-sifirla">{f.parolaUnuttum}</a>}
          </div>
        </form>
        {kind === 'giris' && (
          <section aria-labelledby="hesap-diger">
            <h2 id="hesap-diger">{f.digerYollar}</h2>
            {/* The e-mail code opens a new account for an unknown address, so the notice stands here too. */}
            <p id="giris-aydinlatma">
              <BagliMetin metin={f.aydinlatma} />
            </p>
            <div className={styles.eylemler}>
              {kip === 'kod' ? (
                <Dugme
                  tur="ikincil"
                  onClick={() => {
                    setKip('parola');
                    setBilgi(null);
                    setError(null);
                  }}
                >
                  {f.parolaylaDevam}
                </Dugme>
              ) : (
                <Dugme tur="ikincil" disabled={busy} onClick={() => void kodIste()}>
                  {f.kodlaDevam}
                </Dugme>
              )}
              <Dugme tur="ikincil" disabled={busy} onClick={() => void passkey()}>
                {f.passkeyDugme}
              </Dugme>
            </div>
          </section>
        )}
        <p className={styles['alt-bag']}>
          <a href={kind === 'kayit' ? '/giris' : '/kayit'}>
            {kind === 'kayit' ? f.girisBaglanti : f.kayitBaglanti}
          </a>
        </p>
      </div>
    </>
  );
}
