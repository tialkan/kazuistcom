import { gosterimKipi, hukukiMetin, kazuistOrtami, type Ortam } from '@/app/(kabuk)/_hukuki/yukle';
// By path, not through a package: the rule belongs to the worker's command and the file imports nothing.
import { isRehearsalAddress } from '../../../../worker-node/src/account/rehearsal-address.ts';

/** Texts a new account accepts or is shown (ADR-0044); the consents table names their version. */
const signUpTexts = ['kosullar', 'aydinlatma'] as const;

/**
 * False while production hides one of those texts because it is not approved (ADR-0023): nobody can accept what cannot be
 * read (ADR-0033, condition 2). Opens by itself when the texts are published.
 */
export function signUpOpen(env: Ortam = kazuistOrtami()): boolean {
  return signUpTexts.every((slug) => {
    const text = hukukiMetin('tr', slug);
    return text ? gosterimKipi(text, env) !== 'gizli' : env !== 'production';
  });
}

/** Rehearsal accounts may be opened all the same; they are made up and deleted before the launch. */
export const mayOpenAccount = (email: string): boolean =>
  isRehearsalAddress(email.trim().toLowerCase()) || signUpOpen();
