import { expect, type Page } from '@playwright/test';

/** The road map shows one thing at a time (ADR-0048); these lead a test from one view to another as a student goes. */
const kart = (page: Page, baslik: string) => page.locator('summary', { hasText: baslik });
const BITIR = 'Bu aşamayı tamamladım';
/** The student says that every permission is here in writing. */
export const izinGeldi = (page: Page) =>
  page.getByRole('checkbox', { name: /Gereken bütün izinler yazılı geldi/ });

/** To the first screen, with the single next job. */
export async function haritaya(page: Page) {
  const simdi = page.getByRole('region', { name: 'Şimdi' });
  const geri = page.getByRole('button', { name: 'Yol haritam', exact: true });
  // The journey is a download of its own: on a busy machine it takes longer than the five seconds of a check.
  await expect(simdi.or(geri).first()).toBeVisible({ timeout: 20_000 });
  if (await geri.isVisible()) await geri.click();
  await expect(simdi).toBeVisible();
}
/** The closed list of all stages on the first screen, opened. */
export async function asamalariAc(page: Page) {
  await haritaya(page);
  const nav = page.getByRole('navigation', { name: 'Aşamalar' });
  if (!(await nav.isVisible())) await kart(page, 'Bütün aşamalar').click();
  await expect(nav).toBeVisible();
  return nav;
}
/** The backup file, closed under the next job. */
export async function yedegiAc(page: Page) {
  await haritaya(page);
  await kart(page, 'Yedek ve kayıt').click();
}
/** From a question to the whole stage in one list. */
export async function listeyeGec(page: Page) {
  await kart(page, 'Bu aşamanın soruları').click();
  await page.getByRole('button', { name: 'Bütün aşamayı tek listede göster' }).click();
  await expect(page.getByRole('button', { name: 'Soruları tek tek göster' })).toBeVisible();
}
/** The next question of a stage. */
export async function soruAc(page: Page, asama: string | RegExp) {
  await (await asamalariAc(page)).getByRole('button', { name: asama }).click();
  await expect(kart(page, 'Bu aşamanın soruları')).toBeVisible();
}
/** A whole stage in one list. */
export async function asamaAc(page: Page, asama: string | RegExp) {
  await soruAc(page, asama);
  await listeyeGec(page);
}
/** The stage of the next job in one list. */
export async function simdikiAsama(page: Page) {
  await (await asamalariAc(page)).locator('[aria-current=step]').click();
  await listeyeGec(page);
}

/** Finishes the open stage of the road map; with open jobs the page asks once, and the answer here is to go on. */
export async function tamamla(page: Page) {
  const bitir = page.getByRole('button', { name: BITIR });
  const simdi = page.getByRole('region', { name: 'Şimdi' });
  await expect(bitir.or(simdi).first()).toBeVisible();
  if (await simdi.isVisible()) await simdikiAsama(page);
  await bitir.click();
  const yine = page.getByRole('button', { name: 'Yine de tamamladım' });
  if (await yine.isVisible()) await yine.click();
}

const PROGRAM = {
  yl: /^Tezli yüksek lisans/,
  dr: /^Doktora \(yüksek lisans derecesiyle\)/,
  drl: /^Doktora \(lisans derecesiyle\)/,
} as const;
export interface Kurulum {
  /** Is there a topic? */
  konu?: boolean;
  program?: keyof typeof PROGRAM;
  yariyil?: number;
  /** Asked from the second semester on. */
  sayilmayan?: number;
  alan?: string;
  /** Name as the list has it; passed by without one. */
  universite?: string;
  /** Empty: none is finished. */
  bitenler?: readonly string[];
}
const sec = (page: Page, ad: string | RegExp) => page.getByRole('button', { name: ad, exact: true }).click();
/** The first question of the setup can be answered: the page has looked for a stored journey and found none. */
export const kurHazir = (page: Page) =>
  expect(page.getByRole('button', { name: 'Evet, konum belli' })).toBeEnabled();
/** Types the name and takes it from the list. */
export async function universiteSec(page: Page, ad: string) {
  await page.getByRole('searchbox', { name: 'Üniversitenizin adını yazın' }).fill(ad);
  await sec(page, ad);
}
/** Answers the questions of the setup, one screen after the other, up to the question about finished stages. */
export async function bitenlereDek(page: Page, k: Kurulum = {}) {
  await sec(page, (k.konu ?? true) ? 'Evet, konum belli' : 'Hayır, yok ya da emin değilim');
  await sec(page, PROGRAM[k.program ?? 'yl']);
  await sec(page, `${k.yariyil ?? 1}. yarıyıl`);
  if ((k.yariyil ?? 1) > 1) await sec(page, k.sayilmayan ? `${k.sayilmayan} yarıyıl` : 'Hayır, yok');
  await sec(page, k.alan ?? 'Şimdi geç');
  await expect(page.getByRole('heading', { name: /Hangi üniversitedesiniz/ })).toBeFocused();
  if (k.universite) await universiteSec(page, k.universite);
  else await sec(page, 'Şimdi geç');
  // Only some universities have rules for single institutes.
  const bitenler = page.getByRole('heading', { name: /Hangilerini bitirdiniz/ });
  const enstitu = page.getByRole('heading', { name: /Hangi enstitüdesiniz/ });
  await expect(bitenler.or(enstitu)).toBeFocused();
  if (await enstitu.isVisible()) await sec(page, 'Şimdi geç');
  await expect(page.getByRole('heading', { name: /Hangilerini bitirdiniz/ })).toBeFocused();
}
export async function bitenleriSec(page: Page, bitenler: readonly string[] = []) {
  for (const ad of bitenler.length ? bitenler : ['Hiçbiri'])
    await page.getByRole('checkbox', { name: ad }).check();
  await sec(page, 'Devam et');
  await expect(page.getByRole('button', { name: 'Yol haritamı çıkar' })).toBeVisible();
}
/** Up to the summary, which the student may still change. */
export async function ozeteDek(page: Page, k: Kurulum = {}) {
  await bitenlereDek(page, k);
  await bitenleriSec(page, k.bitenler);
}
/** One line of the summary is put right. */
export const ozetteDegistir = (page: Page, satir: string) => sec(page, `Değiştir: ${satir}`);
export const haritayiCikar = (page: Page) => sec(page, 'Yol haritamı çıkar');
/** The whole setup, from its first question to the road map. */
export async function kurulum(page: Page, k: Kurulum = {}) {
  await ozeteDek(page, k);
  await haritayiCikar(page);
}

/** Opens Kazu at the desk: on a phone it starts as one line under the text, beside the text it is open already. */
export async function kazuyuAc(page: Page) {
  const panel = page.getByRole('complementary', { name: 'Kazu' });
  const serit = page.getByRole('button', { name: /^Sıradaki iş:/ });
  await expect(panel.or(serit)).toBeVisible();
  if (await serit.isVisible()) await serit.click();
  await expect(panel).toBeVisible();
}
