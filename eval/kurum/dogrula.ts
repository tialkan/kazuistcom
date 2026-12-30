/**
 * Checks content/kurum against the schema, the source texts and the national limits.
 *   node eval/kurum/dogrula.ts                  texts in eval/kurum/kaynak only
 *   node eval/kurum/dogrula.ts --yerel <dir>    also the texts that may not be stored in the repository
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Dayanak, Duzey, Kaynak, TumAlan, Universite } from '../../content/kurum/tipler.ts';
import { ALANLAR, DUZEYLER, duz, KIYASSIZ, sayiAlintida, TUM_ALANLAR, yokla } from './alanlar.ts';
import { degerHatalari } from './kosullar.ts';
import { universiteSemasi } from './sema.ts';

const KAYNAK = fileURLToPath(new URL('./kaynak/', import.meta.url));
const ICERIK = fileURLToPath(new URL('../../content/kurum/', import.meta.url));
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export interface Sonuc {
  hatalar: string[];
  /** The text differs from the one we read but still has every quote: usually another way of turning the file into text. */
  uyarilar: string[];
  /** Quotes found in their text, and quotes whose text is not available here. */
  bulunan: number;
  bakilamayan: number;
}

/** `metin` returns the plain text of a source, or null when it is not available here. */
export function denetle(ham: unknown, metin: (id: string) => string | null): Sonuc {
  const s: Sonuc = { hatalar: [], uyarilar: [], bulunan: 0, bakilamayan: 0 };
  const cozum = universiteSemasi.safeParse(ham);
  if (!cozum.success) {
    s.hatalar = cozum.error.issues.map((i) => `schema: ${i.path.join('.')}: ${i.message}`);
    return s;
  }
  const u = ham as Universite;
  const metinler = new Map<string, string | null>();
  const farkli: Kaynak[] = [];
  const eksik = new Set<string>();
  for (const k of u.kaynaklar) {
    const m = metin(k.id);
    if (m === null && k.metinDepoda) s.hatalar.push(`${k.id}: the text is missing from eval/kurum/kaynak`);
    if (m !== null && sha256(m) !== k.metinSha256) farkli.push(k);
    metinler.set(k.id, m === null ? null : duz(m));
  }
  const ara = (yer: string, alinti: string, kaynaklar: string[]) => {
    const m = kaynaklar.map((k) => metinler.get(k));
    if (m.some((x) => x?.includes(duz(alinti)))) s.bulunan++;
    else if (m.some((x) => x === null)) s.bakilamayan++;
    else {
      s.hatalar.push(`${yer}: quote not found in ${kaynaklar.join(', ')}`);
      for (const k of kaynaklar) eksik.add(k);
    }
  };
  const ekler = (yer: string, ds: Dayanak[] = []) => {
    for (const x of ds) ara(`${yer} dayanak ${x.madde}`, x.alinti, [x.kaynak]);
  };
  const hucreler = TUM_ALANLAR.flatMap((a) => DUZEYLER.map((d): [TumAlan, Duzey] => [a, d]));
  for (const [a, d] of hucreler) {
    const h = u.alanlar[a][d];
    if (h.durum === 'metinde-yok')
      for (const k of h.bakilan) if (!metinler.has(k)) s.hatalar.push(`${a}.${d}: unknown source ${k}`);
    if (h.durum === 'belirsiz' || h.durum === 'okunmadi') ekler(`${u.id} ${a}.${d}`, h.dayanaklar);
    if (h.durum !== 'var') continue;
    h.degerler.forEach((v, i) => {
      const yer = `${u.id} ${a}.${d}[${i}]`;
      if (!metinler.has(v.kaynak)) return void s.hatalar.push(`${yer}: unknown source ${v.kaynak}`);
      ara(yer, v.alinti, [v.kaynak]);
      if (v.uygulanir?.alinti) ara(`${yer} uygulanir`, v.uygulanir.alinti, [...metinler.keys()]);
      ekler(yer, v.dayanaklar);
      s.hatalar.push(...degerHatalari(v).map((x) => `${yer}: ${x}`));
      if (v.sayi === null || v.birim === null) return;
      for (const n of v.sayilar ?? [v.sayi])
        if (!sayiAlintida(v.alinti, n, v.birim)) s.hatalar.push(`${yer}: ${n} is not in the quote`);
      const yok = KIYASSIZ.includes(v.kod) ? null : yokla(a, d, v.sayi, v.birim);
      if (yok !== v.yok) s.hatalar.push(`${yer}: comparison is ${String(yok)}, written ${String(v.yok)}`);
      if (yok === 'daha-genis' && ALANLAR[a].kesin) s.hatalar.push(`${yer}: ${v.sayi} passes the YÖK limit`);
    });
  }
  // The hash of the text cannot tell the two apart: it changes with a line break. The file's own hash can (tazelik.ts).
  for (const k of farkli)
    if (k.metinDepoda) s.hatalar.push(`${k.id}: the stored text was edited (sha256)`);
    else if (eksik.has(k.id))
      s.hatalar.push(
        `${k.id}: the text differs and quotes are missing: the source may have changed, read it again`,
      );
    else
      s.uyarilar.push(
        `${k.id}: the text differs, every quote is in it: extracted another way, or changed elsewhere; ` +
          `compare the file itself: node eval/kurum/tazelik.ts ${u.id}`,
      );
  return s;
}

/** Reads a text from the repository, then from the local directory when one is given. */
export const dosyadan =
  (yerel?: string) =>
  (id: string): string | null => {
    for (const d of [KAYNAK, ...(yerel ? [yerel] : [])]) {
      const p = join(d, `${id}.txt`);
      if (existsSync(p)) return readFileSync(p, 'utf8');
    }
    return null;
  };

export const kuralDosyalari = (): string[] =>
  readdirSync(ICERIK).filter((f) => f.endsWith('.json') && f !== 'universiteler.json');
export const icerik = (f: string): unknown => JSON.parse(readFileSync(join(ICERIK, f), 'utf8'));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const i = process.argv.indexOf('--yerel');
  const yerel = i > 0 ? process.argv[i + 1] : undefined;
  let hata = 0;
  for (const f of kuralDosyalari()) {
    const s = denetle(icerik(f), dosyadan(yerel));
    console.log(
      `${f}: ${s.bulunan} quotes found, ${s.bakilamayan} not checked here, ${s.hatalar.length} errors, ` +
        `${s.uyarilar.length} warnings`,
    );
    for (const h of s.uyarilar) console.warn(`  warning: ${h}`);
    for (const h of s.hatalar) console.error(`  ${h}`);
    hata += s.hatalar.length;
  }
  process.exit(hata ? 1 : 0);
}
