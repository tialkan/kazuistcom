'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  browserStorages,
  checkOpenRouterKey,
  clearByokSettings,
  DEFAULT_BYOK_MODEL,
  isFreeModel,
  isValidModelId,
  keyProblem,
  maskKey,
  OPENROUTER_BYOK_MODELS,
  readByokSettings,
  saveByokSettings,
  type ByokSettings,
  type KeyCheck,
} from '@kazuist/ai-gateway/browser';
import b from '@kazuist/i18n/tr/byok.json' with { type: 'json' };
import { Dugme, FormAlani } from '@kazuist/ui';
import styles from './hesap.module.css';

const DIGER = 'diger';

const doldur = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m);

const modelAdi = (id: string) => OPENROUTER_BYOK_MODELS.find((m) => m.id === id)?.name ?? id;

type Bildirim = { tur: 'durum' | 'hata'; metin: string[] } | null;

function kontrolMetni(r: KeyCheck): Bildirim {
  if (!r.ok) return { tur: 'hata', metin: [b.hata[r.kind]] };
  const metin = [b.durum.gecerli];
  if (r.freeTier) metin.push(b.durum.ucretsizKatman);
  if (!r.limited) metin.push(b.durum.sinirsiz);
  return { tur: 'durum', metin };
}

/**
 * BYOK settings (FR-84, plan 8.3, K-08). The key is read from and written to this tab's sessionStorage only; nothing
 * here sends it to Kazuist. The stored key is never put back into the input, only its masked form is
 * shown. "Anahtarı dene" asks OpenRouter directly, which also tells whether the key is on the free tier.
 * `platformYz` (server side platformAiAvailable) decides whether "no key" may mention the daily free allowance.
 * `donus` is the page of Kazu the student came from; the way back stands under the button once a key is kept.
 */
export function ByokAyarlari({ platformYz, donus }: { platformYz: boolean; donus: string | null }) {
  const [yuklendi, setYuklendi] = useState(false);
  const [kayitli, setKayitli] = useState<ByokSettings | null>(null);
  const [secim, setSecim] = useState<string>(DEFAULT_BYOK_MODEL);
  const [ozelModel, setOzelModel] = useState('');
  const [anahtar, setAnahtar] = useState('');
  const [zdr, setZdr] = useState(false);
  const [anahtarHata, setAnahtarHata] = useState('');
  const [modelHata, setModelHata] = useState('');
  const [bildirim, setBildirim] = useState<Bildirim>(null);
  const [deneniyor, setDeneniyor] = useState(false);
  // Closed until the student opens it, or a wrong model name inside keeps the form from being saved.
  const [ileri, setIleri] = useState(false);

  // The answer appears under the buttons, which may be the last thing on a small screen.
  const sonuc = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (bildirim) sonuc.current?.scrollIntoView({ block: 'nearest' });
  }, [bildirim]);

  useEffect(() => {
    const s = readByokSettings(browserStorages());
    // Web Storage exists only in the browser, so the saved state is read after hydration.
    setKayitli(s);
    if (s) {
      const bilinen = OPENROUTER_BYOK_MODELS.some((m) => m.id === s.model);
      setSecim(bilinen ? s.model : DIGER);
      if (!bilinen) setOzelModel(s.model);
      setZdr(s.zdr);
    }
    // What was typed before the scripts arrived is in the field but not yet in the state.
    setAnahtar((v) => v || document.querySelector<HTMLInputElement>('#byok-anahtar')?.value || '');
    setYuklendi(true);
  }, []);

  const model = secim === DIGER ? ozelModel.trim() : secim;

  function kaydet(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBildirim(null);
    const yeniAnahtar = anahtar.trim() || kayitli?.apiKey || '';
    const kp = keyProblem(yeniAnahtar);
    const mHata = isValidModelId(model) ? '' : b.hata.modelBicim;
    setAnahtarHata(kp === 'bos' ? b.hata.anahtarBos : kp === 'bicim' ? b.hata.anahtarBicim : '');
    setModelHata(mHata);
    if (mHata) setIleri(true);
    if (kp || mHata) return;
    const s: ByokSettings = {
      provider: 'openrouter',
      model,
      apiKey: yeniAnahtar,
      zdr,
      persistence: 'oturum',
    };
    if (!saveByokSettings(browserStorages(), s)) {
      setBildirim({ tur: 'hata', metin: [b.durum.kaydedilemedi] });
      return;
    }
    setKayitli(s);
    setAnahtar('');
    setBildirim({ tur: 'durum', metin: [b.durum.kaydedildi] });
  }

  function sil() {
    clearByokSettings(browserStorages());
    setKayitli(null);
    setAnahtar('');
    setAnahtarHata('');
    setBildirim({ tur: 'durum', metin: [b.durum.silindi] });
  }

  async function dene() {
    const k = anahtar.trim() || kayitli?.apiKey || '';
    const kp = keyProblem(k);
    if (kp) {
      setAnahtarHata(kp === 'bos' ? b.hata.anahtarBos : b.hata.anahtarBicim);
      return;
    }
    setAnahtarHata('');
    setDeneniyor(true);
    setBildirim({ tur: 'durum', metin: [b.durum.deneniyor] });
    const r = await checkOpenRouterKey(k);
    setDeneniyor(false);
    setBildirim(kontrolMetni(r));
  }

  return (
    <>
      <section aria-labelledby="byok-durum" className={styles.kutu}>
        <h2 id="byok-durum">{b.durum.baslik}</h2>
        <p data-testid="byok-durum">
          {!yuklendi
            ? b.durum.yukleniyor
            : kayitli
              ? `${doldur(b.durum.kayitli, { anahtar: maskKey(kayitli.apiKey), model: modelAdi(kayitli.model) })} ${b.durum.oturumda}`
              : platformYz
                ? b.durum.yok
                : b.durum.yokByok}
        </p>
        {kayitli ? (
          <Dugme tur="ikincil" onClick={sil}>
            {b.form.sil}
          </Dugme>
        ) : null}
      </section>

      <form
        className={`${styles.form} ${styles.dar}`}
        onSubmit={kaydet}
        noValidate
        aria-labelledby="byok-form"
      >
        <h2 id="byok-form">{b.form.baslik}</h2>
        <FormAlani
          id="byok-anahtar"
          etiket={b.form.anahtar}
          ipucu={kayitli ? b.form.anahtarKayitliIpucu : b.form.anahtarIpucu}
          type="password"
          value={anahtar}
          onChange={(e) => setAnahtar(e.target.value)}
          maxLength={400}
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="none"
          {...(anahtarHata ? { hata: anahtarHata } : {})}
        />

        <p className={styles.soluk}>{b.form.saklama}</p>

        <details className={styles.ileri} open={ileri} onToggle={(e) => setIleri(e.currentTarget.open)}>
          <summary>{b.form.ileri}</summary>
          <p className={styles.soluk}>
            {b.form.ileriNot} {b.form.saglayiciNot}
          </p>
          <fieldset className={styles.grup}>
            <legend>{b.form.model}</legend>
            <div className={styles.secenekler}>
              {OPENROUTER_BYOK_MODELS.map((m) => (
                <label key={m.id} className={styles.secim}>
                  <input
                    type="radio"
                    name="model"
                    value={m.id}
                    checked={secim === m.id}
                    onChange={() => setSecim(m.id)}
                  />
                  <span>
                    {m.name}
                    {m.id === DEFAULT_BYOK_MODEL ? ` (${b.form.onerilen})` : ''}{' '}
                    <code className={styles.soluk}>{m.id}</code>
                  </span>
                </label>
              ))}
              <label className={styles.secim}>
                <input
                  type="radio"
                  name="model"
                  value={DIGER}
                  checked={secim === DIGER}
                  onChange={() => setSecim(DIGER)}
                />
                <span>{b.form.modelDiger}</span>
              </label>
            </div>
          </fieldset>
          {secim === DIGER ? (
            <FormAlani
              id="byok-model"
              etiket={b.form.modelKimligi}
              ipucu={b.form.modelKimligiIpucu}
              value={ozelModel}
              onChange={(e) => setOzelModel(e.target.value)}
              maxLength={120}
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              {...(modelHata ? { hata: modelHata } : {})}
            />
          ) : null}
          <label className={styles.secim}>
            <input type="checkbox" checked={zdr} onChange={(e) => setZdr(e.target.checked)} />
            <span>{b.form.gizlilik}</span>
          </label>
          <p className={styles.soluk}>
            {b.form.gizlilikNot}{' '}
            <a
              href="https://openrouter.ai/docs/guides/features/zdr"
              target="_blank"
              rel="noopener noreferrer"
            >
              {b.form.gizlilikBag}
            </a>
          </p>
        </details>
        {isFreeModel(model) ? (
          <div className={`${styles.kutu} ${styles['kutu--uyari']}`} role="note">
            <h3>{b.ucretsiz.baslik}</h3>
            <p>{b.ucretsiz.metin}</p>
          </div>
        ) : null}

        <div className={styles.eylemler}>
          {/* Before hydration the browser itself would submit the form: the page reloads and the key is gone. */}
          <Dugme type="submit" disabled={!yuklendi}>
            {b.form.kaydet}
          </Dugme>
          <Dugme tur="ikincil" onClick={dene} disabled={!yuklendi || deneniyor}>
            {b.form.dene}
          </Dugme>
        </div>
        <div ref={sonuc}>
          <div role="status" aria-live="polite">
            {bildirim
              ? bildirim.metin.map((m) => (
                  <p key={m} className={bildirim.tur === 'hata' ? styles.hata : styles.durum}>
                    {m}
                  </p>
                ))
              : null}
          </div>
          {donus && kayitli ? (
            <p>
              <Dugme href={donus}>{b.kazu.don}</Dugme>
            </p>
          ) : null}
        </div>
      </form>
    </>
  );
}
