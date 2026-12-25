/**
 * Where a student who came from Kazu goes back to, from the address of the page the link was on (Referer). Only these
 * two addresses ever come out, whatever the header says. `#devam` opens the saved draft without another click
 * (kazu/_bilesen/YazimMasasi.tsx); the journey opens by itself.
 */
export function kazuDonusu(referer: string | null): string | null {
  if (!referer || !URL.canParse(referer)) return null;
  const { pathname } = new URL(referer);
  return pathname === '/kazu' ? '/kazu#devam' : pathname === '/kazu/yol' ? '/kazu/yol' : null;
}
