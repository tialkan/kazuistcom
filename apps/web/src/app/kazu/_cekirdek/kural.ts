/**
 * The gate in front of every AI request of /kazu. A university may forbid uploading a thesis draft, and the student
 * carries the disciplinary risk, so nothing leaves the browser before the student has said what the rule is. This is
 * the only file that may call `sor`; hiding the button is not enough, because the answer can change in another tab.
 */
import { isFreeModel, type ByokSettings } from '@kazuist/ai-gateway/browser';
import type { GorevId } from './istem.ts';
import { sor, type Cevap, type Hazir } from './yorum.ts';
import { kuralOku, type Kural } from './yz-kayit.ts';

/**
 * Steps that stay open when drafts may not be uploaded or the rule is unknown: the research question and the
 * preparation for the qualifying exam. Everything that is thesis text, or a summary of it, stays closed: the claim card,
 * and the answers for the defence, which tell the contribution, the method and the limits of an unpublished thesis
 * (docs/kararlar.md, 26 December 2026). A new step has to be decided here to compile.
 */
const TASLAK_DISI: Record<GorevId, boolean> = {
  konu: true,
  yeterlik: true,
  savunma: false,
  iddia: false,
  oneri: false,
  izleme: false,
  yapi: false,
  vaka: false,
  bolum1: false,
  bolum2: false,
  bolum3: false,
  bolum4: false,
};

export function gonderimAcik(k: Kural | null, g: GorevId): boolean {
  if (!k || k.cevap === 'yok') return false;
  return k.cevap === 'izin' || k.cevap === 'beyan' || TASLAK_DISI[g];
}

/** The university's rule, as the student gave it, does not allow this request. */
export class KuralKapaliHatasi extends Error {
  constructor() {
    super('closed by the university rule');
    this.name = 'KuralKapaliHatasi';
  }
}

/**
 * A free model may run on terms the student has not read, so unpublished thesis text never goes to one, whatever the
 * student agreed to earlier (roadmap, section 7, decision 2). The question and the exam answers may.
 */
export const modelAcik = (model: string, g: GorevId): boolean => TASLAK_DISI[g] || !isFreeModel(model);

/** The chosen model is free and this step sends thesis text. */
export class UcretsizModelHatasi extends Error {
  constructor() {
    super('thesis text is closed to free models');
    this.name = 'UcretsizModelHatasi';
  }
}

/** Asks Kazu, if the rule allows it at this moment; the stored answer is read again right before the request. */
export async function kapidanSor(
  h: Hazir,
  ayar: ByokSettings,
  opt: Parameters<typeof sor>[2] = {},
): Promise<Cevap> {
  if (!gonderimAcik(kuralOku(), h.gorev)) throw new KuralKapaliHatasi();
  if (!modelAcik(ayar.model, h.gorev)) throw new UcretsizModelHatasi();
  return sor(h, ayar, opt);
}
