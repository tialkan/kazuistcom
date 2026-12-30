/**
 * All university rules in one package. Import it as a whole (one dynamic import is fine): a request per university
 * would tell the server which one the student chose (ADR-0050, decision 6).
 */
import anadolu from './anadolu.json' with { type: 'json' };
import ankara from './ankara.json' with { type: 'json' };
import asbu from './asbu.json' with { type: 'json' };
import ataturk from './ataturk.json' with { type: 'json' };
import bau from './bau.json' with { type: 'json' };
import deu from './deu.json' with { type: 'json' };
import ege from './ege.json' with { type: 'json' };
import erciyes from './erciyes.json' with { type: 'json' };
import gazi from './gazi.json' with { type: 'json' };
import hacettepe from './hacettepe.json' with { type: 'json' };
import istanbul from './istanbul.json' with { type: 'json' };
import itu from './itu.json' with { type: 'json' };
import kocaeli from './kocaeli.json' with { type: 'json' };
import marmara from './marmara.json' with { type: 'json' };
import neu from './neu.json' with { type: 'json' };
import odtu from './odtu.json' with { type: 'json' };
import sakarya from './sakarya.json' with { type: 'json' };
import selcuk from './selcuk.json' with { type: 'json' };
import uludag from './uludag.json' with { type: 'json' };
import ytu from './ytu.json' with { type: 'json' };
import liste from './universiteler.json' with { type: 'json' };
import type { Alan, Duzey, Hucre, Liste, Universite } from './tipler';

export type * from './tipler';

export const LISTE = liste as Liste;
export const KURALLAR = {
  anadolu,
  ankara,
  asbu,
  ataturk,
  bau,
  deu,
  ege,
  erciyes,
  gazi,
  hacettepe,
  istanbul,
  itu,
  kocaeli,
  marmara,
  neu,
  odtu,
  sakarya,
  selcuk,
  uludag,
  ytu,
} as unknown as Readonly<Record<string, Universite>>;

/**
 * The rule cell as one student should see it. Rules of other institutes are left out. `enstitu` null means that the
 * student has not chosen one, or that it is not among those we read: only university wide rules remain. `eksikler`
 * then names the institutes with a rule of their own; a cell that had nothing else comes back as `okunmadi`.
 */
export function kural(u: Universite, alan: Alan, duzey: Duzey, enstitu: string | null): Hucre {
  const h = u.alanlar[alan][duzey];
  if (h.durum !== 'var') return h;
  const degerler = h.degerler.filter(
    (d) => !d.birimler || (enstitu !== null && d.birimler.includes(enstitu)),
  );
  if (degerler.length > 0) {
    const gizli = [
      ...new Set(h.degerler.filter((d) => !degerler.includes(d)).flatMap((d) => d.birimler ?? [])),
    ];
    const ayri =
      enstitu === null && gizli.length > 0
        ? [
            {
              kime: gizli.join(', '),
              neden: 'Bu enstitülerin ayrı ya da ek bir kuralı var; enstitünüzü seçin.',
            },
          ]
        : [];
    const eksikler = [...ayri, ...(h.eksikler ?? [])];
    return { ...h, degerler, ...(eksikler.length > 0 ? { eksikler } : {}) };
  }
  return { durum: 'okunmadi', neden: 'Bu kural yalnız bazı enstitüler için okundu; enstitünüze sorun.' };
}

/** Institutes named by at least one rule. Offer these and "another institute". */
export const enstituler = (u: Universite): string[] =>
  [
    ...new Set(
      Object.values(u.alanlar)
        .flatMap((a) => Object.values(a))
        .flatMap((h) => (h.durum === 'var' ? h.degerler.flatMap((d) => d.birimler ?? []) : [])),
    ),
  ].sort((a, b) => a.localeCompare(b, 'tr'));
