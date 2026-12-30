import tr from '@kazuist/i18n/tr/kazu.json';
import { BOS_CALISMA, otomatikKontroller, type Calisma, type PmDugum } from '../_cekirdek/analiz.ts';
import type { Taslak } from './taslak.ts';

/** What the road map says about the desk: how much of the claim card is filled, how much the last check still misses. */
export interface MasaDurumu {
  iddia: number;
  eksik: number;
}
/** Null without a thesis on the desk: an article there says nothing about the stage of a thesis. */
export function masaDurumu(t: Taslak | null): MasaDurumu | null {
  if (t?.tur !== 'tez') return null;
  const c: Calisma = { ...BOS_CALISMA, ...t.calisma };
  const iddia = { ...BOS_CALISMA.iddia, ...(t.calisma?.iddia ?? t.iddia) };
  const govde = (t.govde ?? null) as PmDugum | null;
  const oto = otomatikKontroller(govde, t.baslik, { ...c, iddia }, Object.values(tr.iskelet.tez));
  return {
    iddia: Object.values(iddia).filter((x) => x.trim()).length,
    eksik:
      oto.filter((k) => k.durum === 'eksik').length +
      Object.keys(tr.panel.kontrol.el).filter((id) => !c.isaret[id]).length,
  };
}
/** Read when the question is on the screen, and never written. A draft that cannot be read says nothing. */
export async function masayaBak(): Promise<MasaDurumu | null> {
  try {
    const { masadakiTaslak } = await import('./yol-yedegi.ts');
    return masaDurumu((await masadakiTaslak()) as Taslak | null);
  } catch {
    return null;
  }
}
