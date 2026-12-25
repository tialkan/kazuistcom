'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { Dugme, FormAlani } from '@kazuist/ui';
import styles from './hesap.module.css';
import { doldur, istek } from './istek';

const s = tr.sayfa.eposta;
const ayni = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Address check after sign up (/kayit) and on /hesap/eposta. The code goes to the address of the account
 * (/email-otp/verify-email) or, when the reader corrects a typing mistake, to the new address, which replaces the
 * old one only with its code (/email-otp/change-email). Both run in the reader's own session, so the password stays
 * (server/auth/unproven.ts). Nothing is sent when the page opens; `ilkGonder` belongs to the sign up button.
 */
export function EpostaDogrulama({
  eposta,
  sonra,
  ilkGonder = false,
}: {
  eposta: string;
  sonra: string;
  ilkGonder?: boolean;
}) {
  const [adim, setAdim] = useState<'basla' | 'kod' | 'adres' | 'tamam'>('basla');
  const [hedef, setHedef] = useState(eposta);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const baslik = useRef<HTMLHeadingElement>(null);
  const ilk = useRef(ilkGonder);

  const gonder = useCallback(
    async (adres: string) => {
      setBusy(true);
      setError(null);
      const r = ayni(adres, eposta)
        ? await istek('/api/auth/email-otp/send-verification-otp', {
            govde: { email: adres, type: 'email-verification' },
          })
        : await istek('/api/auth/email-otp/request-email-change', { govde: { newEmail: adres } });
      setBusy(false);
      if (!r.ok) return setError(r.mesaj ?? tr.hata.genel);
      setHedef(adres);
      setAdim('kod');
    },
    [eposta],
  );

  useEffect(() => {
    if (!ilk.current) return;
    ilk.current = false;
    // The sign up form is gone; the reader continues at this heading.
    baslik.current?.focus();
    void gonder(eposta);
  }, [eposta, gonder]);

  async function dogrula(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const otp = String(new FormData(e.currentTarget).get('otp') ?? '');
    const r = ayni(hedef, eposta)
      ? await istek('/api/auth/email-otp/verify-email', { govde: { email: hedef, otp } })
      : await istek('/api/auth/email-otp/change-email', { govde: { newEmail: hedef, otp } });
    setBusy(false);
    if (r.ok) setAdim('tamam');
    else setError(r.mesaj ?? tr.hata.kodHatali);
  }

  function adresGonder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void gonder(String(new FormData(e.currentTarget).get('email') ?? '').trim());
  }

  const hata = <div role="alert">{error ? <p className={styles.hata}>{error}</p> : null}</div>;
  const duzelt = (
    <Dugme
      tur="ikincil"
      disabled={busy}
      onClick={() => {
        setError(null);
        setAdim('adres');
      }}
    >
      {s.duzelt}
    </Dugme>
  );

  return (
    <section className={styles.dar} aria-labelledby="eposta-dogrulama">
      {ilkGonder ? (
        // After sign up this is the whole page; /hesap/eposta has its own h1.
        <header className="sayfa-ust">
          <h1 id="eposta-dogrulama" ref={baslik} tabIndex={-1}>
            {s.altBaslik}
          </h1>
          {adim === 'tamam' ? null : <p className="sayfa-ust__giris">{s.hesapHazir}</p>}
        </header>
      ) : (
        <h2 id="eposta-dogrulama">{s.altBaslik}</h2>
      )}
      {adim === 'tamam' ? (
        <>
          <p className={styles.durum} role="status">
            {doldur(s.tamam, { adres: hedef })}
          </p>
          <Dugme href={sonra}>{s.devam}</Dugme>
        </>
      ) : adim === 'adres' ? (
        <form className={styles.form} onSubmit={adresGonder}>
          <FormAlani
            id="eposta-yeni"
            name="email"
            type="email"
            etiket={s.dogruAdres}
            ipucu={s.dogruAdresIpucu}
            autoComplete="email"
            defaultValue={hedef}
            required
          />
          {hata}
          <div className={styles.eylemler}>
            <Dugme type="submit" disabled={busy} aria-busy={busy}>
              {busy ? tr.form.bekleyin : s.buAdreseGonder}
            </Dugme>
            <Dugme
              tur="sessiz"
              disabled={busy}
              onClick={() => {
                setError(null);
                setAdim('basla');
              }}
            >
              {s.vazgec}
            </Dugme>
          </div>
        </form>
      ) : adim === 'kod' ? (
        <form className={styles.form} onSubmit={dogrula}>
          <p className={styles.durum} role="status">
            {doldur(ayni(hedef, eposta) ? s.gonderildi : s.yeniAdreseGonderildi, { adres: hedef })}
          </p>
          <p>{s.gelmediyse}</p>
          <FormAlani
            id="eposta-kod"
            name="otp"
            etiket={s.kod}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
          />
          {hata}
          <div className={styles.eylemler}>
            <Dugme type="submit" disabled={busy} aria-busy={busy}>
              {busy ? tr.form.bekleyin : s.dogrula}
            </Dugme>
            <Dugme tur="ikincil" disabled={busy} onClick={() => void gonder(hedef)}>
              {s.yenidenGonder}
            </Dugme>
            {duzelt}
          </div>
        </form>
      ) : (
        <div className={styles.form}>
          <p>{doldur(s.neden, { adres: hedef })}</p>
          {hata}
          <div className={styles.eylemler}>
            <Dugme disabled={busy} aria-busy={busy} onClick={() => void gonder(hedef)}>
              {busy ? tr.form.bekleyin : s.kodGonder}
            </Dugme>
            {duzelt}
          </div>
        </div>
      )}
      {adim === 'tamam' ? null : (
        <p className={styles['alt-bag']}>
          <a href={sonra}>{s.sonra}</a> {s.sonraNot}
        </p>
      )}
    </section>
  );
}
