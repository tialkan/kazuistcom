import type { ReactNode } from 'react';
import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import styles from './hesap.module.css';

const f = tr.form;

const bag: Record<string, ReactNode> = {
  kosullar: (
    <a href="/hukuki/kosullar" target="_blank" rel="noopener">
      {f.rizaKosullar}
    </a>
  ),
  aydinlatma: (
    <a href="/hukuki/aydinlatma" target="_blank" rel="noopener">
      {f.rizaAydinlatma}
    </a>
  ),
};

/** A sentence of hesap.json with {kosullar} and {aydinlatma} turned into links to the legal texts. */
export function BagliMetin({ metin }: { metin: string }) {
  return (
    <>
      {metin.split(/(\{\w+\})/).map((parca, i) => {
        const ad = /^\{(\w+)\}$/.exec(parca)?.[1];
        return <span key={i}>{(ad && bag[ad]) || parca}</span>;
      })}
    </>
  );
}

/** The one box for the terms and the age statement, the same on /kayit and in the reminder. Never ticked for the reader. */
export function KosulKutusu() {
  return (
    <label className={styles.secim}>
      <input type="checkbox" name="riza" required />
      <span>
        <BagliMetin metin={f.riza} />
      </span>
    </label>
  );
}
