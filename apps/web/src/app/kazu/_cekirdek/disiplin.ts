/**
 * The student's field of study. It changes the questions Kazu starts with and, outside law, puts a rival explanation in
 * the place of the hard case (docs/uzmanlik/tez-danismani.md, section 8). A fixed list, never free text: its name goes to
 * the model unmasked.
 */
export const DISIPLINLER = ['hukuk', 'sosyal', 'saglik', 'fen', 'egitim', 'beseri'] as const;
export type Disiplin = (typeof DISIPLINLER)[number];

/** Null when nothing usable is stored; the page then behaves as it did before the question existed. */
export const disiplinCoz = (v: unknown): Disiplin | null => DISIPLINLER.find((d) => d === v) ?? null;

export const hukukDisi = (d: Disiplin | null): boolean => d !== null && d !== 'hukuk';
