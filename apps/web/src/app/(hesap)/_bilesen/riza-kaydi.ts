import type { ConsentKind } from '@kazuist/contracts';
import { istek, type Yanit } from './istek';

/** Rows of the consents table written by the account screens (ADR-0044). `version` is the text the reader saw. */
const yaz = (kind: ConsentKind, version: string, granted = true) =>
  istek('/api/v1/me/consents', { govde: { kind, version, granted } });

/** Terms and age are one box: the age statement goes first, so there is never an acceptance without it. */
export async function kosullariKabulEt(version: string): Promise<boolean> {
  return (await yaz('yas_beyani', version)).ok && (await yaz('kullanim_kosullari', version)).ok;
}

/** We showed the privacy notice; the reader did nothing. */
export const aydinlatmaSunuldu = (version: string) => yaz('aydinlatma_sunuldu', version);

/** The reader says the privacy notice was read and understood. */
export const aydinlatmaOkundu = (version: string) => yaz('aydinlatma_okundu', version);

/**
 * Campaign e-mail: the consent row first and then the preference, so the preference never stands without a consent.
 * `email` is the saved e-mail map; the server replaces the whole map.
 */
export async function kampanyaYaz<T>(
  version: string,
  granted: boolean,
  email: Partial<Record<string, boolean>>,
): Promise<Yanit<T>> {
  const riza = await yaz('acik_riza_pazarlama', version, granted);
  if (!riza.ok) return { ...riza, veri: null };
  return istek<T>('/api/v1/notifications/preferences', {
    method: 'PUT',
    govde: { email: { ...email, kampanya: granted } },
  });
}
