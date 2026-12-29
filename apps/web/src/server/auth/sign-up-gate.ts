import { gosterimKipi, hukukiMetin, kazuistOrtami, type Ortam } from '@/app/(kabuk)/_hukuki/yukle';

/** Texts a new account accepts or is shown (ADR-0044); the consents table names their version. */
const signUpTexts = ['kosullar', 'aydinlatma'] as const;

/**
 * First date (front matter `date`) from which each text describes accounts; null while there is no such version. The texts
 * of the release without accounts (ADR-0049) are published too, but they say there is no account, so accepting them would
 * be accepting the wrong thing. Whoever restores the account sections (content/hukuki/README.md, "Kapalı özellikler")
 * writes the date of that version here. Dates are kept here because the front matter contract has no such field.
 */
export const accountTextsSince: Record<(typeof signUpTexts)[number], string | null> = {
  kosullar: null,
  aydinlatma: null,
};

/**
 * False while production hides one of those texts because it is not approved (ADR-0023): nobody can accept what cannot be
 * read (ADR-0033, condition 2), or while the published text is one without accounts. The closed rehearsal runs as staging, where
 * drafts are shown and sign up is open.
 */
export function signUpOpen(env: Ortam = kazuistOrtami()): boolean {
  return signUpTexts.every((slug) => {
    const text = hukukiMetin('tr', slug);
    if (env !== 'production') return true;
    const since = accountTextsSince[slug];
    return !!text && !!since && text.fm.date >= since && gosterimKipi(text, env) !== 'gizli';
  });
}
