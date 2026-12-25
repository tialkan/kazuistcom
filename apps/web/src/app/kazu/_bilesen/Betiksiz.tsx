import tr from '@kazuist/i18n/tr/kazu.json';

/** Said only where scripts are off: the pages read without them, writing does not work. */
export const Betiksiz = () => (
  <noscript>
    <p className="kazu-betiksiz">{tr.giris.betiksiz}</p>
  </noscript>
);
