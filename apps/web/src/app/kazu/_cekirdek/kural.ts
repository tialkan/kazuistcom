/**
 * The gate in front of every AI request of /kazu. A university may forbid uploading a thesis draft, and the student
 * carries the disciplinary risk, so nothing leaves the browser before the student has said what the rule is. This is
 * the only file that may call `sor`; hiding the button is not enough, because the answer can change in another tab.
 */
import { isFreeModel, restore, type ByokSettings } from '@kazuist/ai-gateway/browser';
import type { GorevId } from './istem.ts';
import { sor, type Alan, type Cevap, type Hazir } from './yorum.ts';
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

/**
 * Where thesis text is closed, two steps stay open for a question and an exam answer, and a chapter pasted there would
 * go out under the wrong name in the declaration. Characters a field may then hold: a question takes 100 to 300, the
 * reasons for it or the three nearest studies with the question of each 1.000 to 1.500, and a page of a handwritten
 * exam answer about 1.800. A thesis section begins at several pages.
 */
export const ACIK_ALAN_SINIRI = 2_000;
export const alanSinirli = (k: Kural | null, model: string, g: GorevId): boolean =>
  TASLAK_DISI[g] && (k?.cevap === 'taslak_yasak' || k?.cevap === 'bilinmiyor' || isFreeModel(model));
export const uzunAlanlar = (alanlar: readonly Alan[]): Alan[] =>
  alanlar.filter((a) => a.metin.trim().length > ACIK_ALAN_SINIRI);

/** A field of an open step holds more than a question or an answer. */
export class UzunAlanHatasi extends Error {
  constructor() {
    super('a field is too long for a step without thesis text');
    this.name = 'UzunAlanHatasi';
  }
}

/** Asks Kazu, if the rule allows it at this moment; the stored answer is read again right before the request. */
export async function kapidanSor(
  h: Hazir,
  ayar: ByokSettings,
  opt: Parameters<typeof sor>[2] = {},
): Promise<Cevap> {
  const kural = kuralOku();
  if (!gonderimAcik(kural, h.gorev)) throw new KuralKapaliHatasi();
  if (!modelAcik(ayar.model, h.gorev)) throw new UcretsizModelHatasi();
  // Counted as the student wrote it, without the mask labels; the page counts the same way.
  const yazilan = h.gonderilen.map((a) => ({ ...a, metin: restore(a.metin, h.etiketler) }));
  if (alanSinirli(kural, ayar.model, h.gorev) && uzunAlanlar(yazilan).length) throw new UzunAlanHatasi();
  return sor(h, ayar, opt);
}
