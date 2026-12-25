'use client';
import t from '@kazuist/i18n/tr/hata.json';
import { Dugme, HataDurumu } from '@kazuist/ui';

/**
 * Error body shared by app/error.tsx (inside the shell) and app/global-error.tsx (own document). It never shows
 * the error message or a stack (wt.65); only the digest, the id Next.js also writes to the server log, so a
 * user can quote it to support. Every page downloads this file, so its texts are a dictionary of their own.
 */
export function HataGovdesi({ error, retry }: { error: unknown; retry: () => void }) {
  const digest =
    error && typeof error === 'object' && 'digest' in error && typeof error.digest === 'string'
      ? error.digest
      : null;
  return (
    <div className="sayfa">
      <h1 className="kz-gorunmez">{t.baslik}</h1>
      <HataDurumu
        baslik={t.baslik}
        aciklama={
          <>
            <p>{t.aciklama}</p>
            {digest ? (
              <p>
                {t.kod}: <span className="kz-mono">{digest}</span>
              </p>
            ) : null}
          </>
        }
        eylem={
          <>
            <Dugme onClick={() => retry()}>{t.yeniden}</Dugme>
            <Dugme href="/" tur="ikincil">
              {t.anaSayfaya}
            </Dugme>
          </>
        }
      />
    </div>
  );
}
