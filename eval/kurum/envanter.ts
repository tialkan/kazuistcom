/**
 * Inventory of obligations, read from the text to the cells: for every paragraph of every source, what the student has
 * to do, may not do, by when and with what consequence. Each row is shown in a cell or says why it is not. The rows were
 * written by a reader who did not see the sentences shown; somebody else connected them to the cells.
 *   node eval/kurum/envanter.ts --metin <kaynak> [directory]            prints the paragraphs with their keys
 *   node eval/kurum/envanter.ts --okuma <id> <inventory> [directory]    what the reader still has to account for
 * acik.ts checks the whole of a university, with the cells.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { TumAlan, Deger, Duzey, Hucre, Universite } from '../../content/kurum/tipler.ts';
import { DUZEYLER, duz, sayiDeseni } from './alanlar.ts';
import { dosyadan } from './dogrula.ts';
import { hucreCumleleri } from './duzen.ts';
import { okunanSayilar } from './kosullar.ts';

export interface Satir {
  kaynak: string;
  /** Key of the paragraph, from parcalar(). */
  parca: string;
  duzey: Duzey[];
  /** What the student has to do, may not do, may ask for, or what happens to them. */
  tur: 'yapmali' | 'yapamaz' | 'hak' | 'sonuc';
  ne: string;
  sure?: string;
  sonuc?: string;
  kime?: string;
  alinti: string;
  hucre?: string[];
  gosterilmiyor?: string;
}
export interface Envanter {
  /** Paragraphs without a rule for a student of these programmes: source, then "*", article or paragraph, then why. */
  disi: Record<string, Record<string, string>>;
  /** Sentences that look like an obligation and are not one for this student. */
  cumle: { kaynak: string; parca: string; bas: string; neden: string }[];
  satirlar: Satir[];
}
export interface Parca {
  ad: string;
  metin: string;
}

const MADDE = /^[“"]?\s*(?:.{0,80}?\s)?(MADDE)\s+(\d+)\s*(?:[-–.]|\()/u;
/** Paragraphs of a text: articles and their numbered paragraphs; a text without articles is cut at blank lines and headings. */
export function parcalar(ham: string): Parca[] {
  const satirlar = ham.normalize('NFC').split('\n');
  const maddeli = satirlar.filter((s) => MADDE.test(s)).length >= 3;
  const sonuc: Parca[] = [];
  const say = new Map<string, number>();
  const ac = (ad: string, s: string) => {
    const n = (say.get(ad) ?? 0) + 1;
    say.set(ad, n);
    sonuc.push({ ad: n === 1 ? ad : `${ad}#${n}`, metin: s });
  };
  let madde = maddeli ? 'bas' : 'p';
  let sira = 0;
  for (const s of satirlar) {
    const son = sonuc.at(-1);
    if (!maddeli) {
      if (!son || son.metin.length > 700 || /^\d+(?:\.\d+)*\.? \p{Lu}/u.test(s)) ac(`p${++sira}`, s);
      else son.metin += `\n${s}`;
      continue;
    }
    const m = MADDE.exec(s);
    const f = /^\s*[“"]?\((\d{1,2})\)(?! AKTS)/u.exec(s);
    if (m && !/^\s*[a-zçğıöşü]/u.test(s)) {
      madde = `${/GEÇİCİ\s+MADDE/u.test(s) ? 'GM' : /EK\s+MADDE/u.test(s) ? 'EK' : ''}${m[2] ?? ''}`;
      const ilk = /MADDE\s+\d+\s*[-–.]*\s*(?:\([^)\d][^)]*\)\s*)?\((\d+)\)/u.exec(s);
      ac(ilk ? `${madde}/${ilk[1] ?? ''}` : madde, s);
    } else if (f) ac(`${madde}/${f[1] ?? ''}`, s);
    else if (son) son.metin += `\n${s}`;
    else ac(madde, s);
  }
  return sonuc.map((p) => ({ ad: p.ad, metin: duz(p.metin) })).filter((p) => p.metin.length > 0);
}

export const cumlelere = (metin: string): string[] =>
  metin
    .split(/(?<=[.;:])\s+(?=[(\p{Lu}“"]|\p{Ll}\)\s)/u)
    .map((c) => c.trim())
    .filter(Boolean);

const KIPLI =
  /zorunda|zorunlu|gerek(?:ir|mekte|li)|şart(?:tır|ı aranır)|mecbur|yükümlü|sorumlu|\p{L}[ae]maz(?![\p{L}])|kesilir|silinir|kaybeder|say[ıi]l(?:maz|ır)|(?:ver|ed)ilmez|(?:al|yap|kull)?[ıa]n?[ıl]*lmaz|mümkün değil|iç(?:inde|erisinde)|kadar|teslim ed|sunar|sunul|başvur|bildir|girer|savunur|yenile|alınır|uzat|dondur/u;
/** Sentences that speak of the student and of a duty, a limit or a loss: each one needs a row or a reason. */
export function yukumlulukCumleleri(p: Parca): string[] {
  return cumlelere(p.metin).filter((c) => {
    const t = c.toLocaleLowerCase('tr-TR');
    return c.length > 25 && /öğrenci|aday/u.test(t) && KIPLI.test(t);
  });
}

const ayrac =
  /(?<!\p{L})(?:veya|ya da|ancak|hariç|şu kadar ki|dışında|kaydıyla|şartıyla|koşuluyla)(?!\p{L})/iu;
const devam = /^(?:\(\d+\)\s*)?(?:Ancak|Şu kadar ki|Bu (?:şart|koşul|durum|sınav|süre)|Aksi)/u;
/** Where a quote stops although the paragraph goes on with an alternative or an exception that no other quote of the record has. */
export function kesikler(
  v: Pick<Deger, 'kaynak' | 'alinti' | 'dayanaklar'>,
  metin: string,
  parca: Parca[],
): { sonra: string; bas: string }[] {
  const alintilar = [{ kaynak: v.kaynak, alinti: v.alinti }, ...(v.dayanaklar ?? [])].filter(
    (a) => a.kaynak === metin,
  );
  const bulunan = new Map<string, string>();
  for (const { alinti } of alintilar) {
    const a = duz(alinti);
    const p = parca.find((x) => x.metin.includes(a));
    if (!p) continue;
    const son = p.metin.indexOf(a) + a.length;
    const kapali = (c: string) =>
      alintilar.some((x) => {
        const y = duz(x.alinti);
        return y.includes(c.slice(0, 60)) || c.includes(y);
      });
    const [ilk = '', ...sonrakiler] = /[.;:]$/u.test(a)
      ? ['', ...cumlelere(p.metin.slice(son))]
      : cumlelere(p.metin.slice(son));
    if (ayrac.test(ilk) && !kapali(ilk.trim())) bulunan.set(ilk.trim(), a);
    for (const c of sonrakiler) if (devam.test(c) && !kapali(c)) bulunan.set(c, a);
  }
  return [...bulunan].map(([sonra, a]) => ({ sonra, bas: a.slice(-60) }));
}

/** What the student reads in a cell, record by record, and the quotes behind it. */
const kayitlari = (h: Hucre | undefined) =>
  h?.durum === 'var'
    ? h.degerler.map((v) => ({
        okunan: [v.ozet, ...(v.kosullar ?? []), v.uygulanir?.kime ?? ''].join(' '),
        alintilar: [
          { kaynak: v.kaynak, alinti: v.alinti },
          ...(v.dayanaklar ?? []),
          ...(v.uygulanir?.alinti ? [{ kaynak: v.kaynak, alinti: v.uygulanir.alinti }] : []),
        ],
      }))
    : h && h.durum !== 'metinde-yok'
      ? [{ okunan: h.neden, alintilar: h.dayanaklar ?? [] }]
      : [];

/** True when the two quotes share text in the paragraph. */
function ortusur(p: Parca, x: string, y: string): boolean {
  const [a, b] = [duz(x), duz(y)];
  if (a.includes(b) || b.includes(a)) return true;
  const [i, j] = [p.metin.indexOf(a), p.metin.indexOf(b)];
  // Without the text here (README, "Telif") the paragraph is only the row's quote: look for a shared piece.
  if (i < 0 || j < 0) {
    for (let n = 0; n + 40 <= a.length; n++) if (b.includes(a.slice(n, n + 40))) return true;
    return false;
  }
  return i < j + b.length && j < i + a.length;
}

type Metin = (id: string) => string | null;
const dolu = (s: string | undefined, en = 10) => (s?.trim().length ?? 0) >= en;

/** The reader's part: every paragraph and every sentence about a duty is accounted for, and the quotes exist. */
export function okumaHatalari(kaynaklar: string[], e: Envanter, metin: Metin): string[] {
  const h: string[] = [];
  for (const k of kaynaklar) {
    const ham = metin(k);
    if (ham === null) continue;
    const ps = parcalar(ham);
    const adlar = new Set(ps.map((p) => p.ad));
    const disi = e.disi[k] ?? {};
    for (const ad of Object.keys(disi))
      if (ad !== '*' && !adlar.has(ad) && !ps.some((p) => p.ad.startsWith(`${ad}/`)))
        h.push(`${k} ${ad}: no such paragraph`);
    for (const p of ps) {
      const satirlar = e.satirlar.filter((s) => s.kaynak === k && s.parca === p.ad);
      for (const s of satirlar)
        if (!p.metin.includes(duz(s.alinti)))
          h.push(`${k} ${p.ad}: quote not in the paragraph: ${s.alinti.slice(0, 60)}`);
      const neden = disi[p.ad] ?? disi[p.ad.split('/')[0] ?? ''] ?? disi['*'];
      if (satirlar.length === 0) {
        if (!dolu(neden, 5)) h.push(`${k} ${p.ad}: paragraph not accounted for`);
        continue;
      }
      for (const c of yukumlulukCumleleri(p)) {
        const satirda = satirlar.some((s) => ortusur(p, s.alinti, c));
        const ayrik = e.cumle.some(
          (x) => x.kaynak === k && x.parca === p.ad && c.startsWith(duz(x.bas)) && dolu(x.neden, 5),
        );
        if (!satirda && !ayrik) h.push(`${k} ${p.ad}: sentence not accounted for: ${c.slice(0, 110)}`);
      }
    }
    for (const s of e.satirlar)
      if (s.kaynak === k && !adlar.has(s.parca)) h.push(`${k} ${s.parca}: no such paragraph`);
  }
  for (const s of e.satirlar) {
    if (!kaynaklar.includes(s.kaynak)) h.push(`unknown source ${s.kaynak}`);
    if (s.alinti.length > 300) h.push(`${s.kaynak} ${s.parca}: quote longer than 300`);
    if (s.duzey.length === 0) h.push(`${s.kaynak} ${s.parca}: no level`);
  }
  return h;
}

/** The other person's part: each row is in a cell of each of its levels, with a quote of that paragraph, or says why not. */
export function baglantiHatalari(u: Universite, e: Envanter, metin: Metin): string[] {
  const h: string[] = [];
  const parca = new Map<string, Parca | undefined>();
  const bul = (s: Satir) => {
    const ad = `${s.kaynak} ${s.parca}`;
    if (!parca.has(ad)) {
      const ham = metin(s.kaynak);
      parca.set(
        ad,
        ham === null ? { ad: s.parca, metin: duz(s.alinti) } : parcalar(ham).find((p) => p.ad === s.parca),
      );
    }
    return parca.get(ad);
  };
  for (const s of e.satirlar) {
    const yer = `${s.kaynak} ${s.parca} "${s.ne.slice(0, 70)}"`;
    for (const d of s.duzey) {
      const hucreler = (s.hucre ?? []).filter((x) => x.endsWith(`.${d}`));
      if (hucreler.length === 0 && !dolu(s.gosterilmiyor)) h.push(`${yer}: not connected for ${d}`);
      for (const x of hucreler) {
        const p = bul(s);
        const kayit = kayitlari(u.alanlar[x.split('.')[0] as TumAlan]?.[d]).filter((r) =>
          r.alintilar.some((a) => p && a.kaynak === s.kaynak && ortusur(p, a.alinti, s.alinti)),
        );
        if (kayit.length === 0) h.push(`${yer}: ${x} has no quote of this rule`);
        else if (s.sure) {
          const eksik = okunanSayilar(s.sure).filter(
            (n) => !kayit.some((r) => okunanSayilar(r.okunan).includes(n)),
          );
          if (eksik.length > 0) h.push(`${yer}: ${x} does not say ${eksik.join(', ')}`);
        }
      }
    }
    for (const x of s.hucre ?? [])
      if (!s.duzey.includes(x.split('.')[1] as Duzey)) h.push(`${yer}: ${x} is not one of its levels`);
  }
  return h;
}

/** A rule some levels are shown and the others are not, and why (duzey-farki.json). */
export interface DuzeyFarki {
  kaynak: string;
  parca: string;
  ne: string;
  var: Duzey[];
  yok: Duzey[];
  neden: string;
}
/**
 * Every row that leaves out a level: one that is connected at some of its levels only, and one written for fewer levels
 * than the other rows of its article. The second kind is where a rule of both doctorates is read as a rule of one.
 */
export function duzeyFarklari(e: Envanter): Omit<DuzeyFarki, 'neden'>[] {
  const madde = (s: Satir) => `${s.kaynak} ${s.parca.split('/')[0]}`;
  const topla = (anahtar: (s: Satir) => string) => {
    const m = new Map<string, Set<Duzey>>();
    for (const s of e.satirlar) m.set(anahtar(s), new Set([...(m.get(anahtar(s)) ?? []), ...s.duzey]));
    return m;
  };
  const ayniAlinti = (s: Satir) => `${s.kaynak} ${s.parca} ${s.alinti}`;
  const [maddede, alintida] = [topla(madde), topla(ayniAlinti)];
  return e.satirlar.flatMap((s) => {
    const bagli = new Set((s.hucre ?? []).map((x) => x.split('.')[1] as Duzey));
    const yarim = bagli.size > 0 ? s.duzey.filter((d) => !bagli.has(d)) : [];
    const kapsanan = alintida.get(ayniAlinti(s));
    const disarida = [...(maddede.get(madde(s)) ?? [])].filter((d) => !kapsanan?.has(d));
    const yok = DUZEYLER.filter((d) => yarim.includes(d) || disarida.includes(d));
    if (yok.length === 0) return [];
    const gosterilen = s.duzey.filter((d) => !yarim.includes(d));
    return [{ kaynak: s.kaynak, parca: s.parca, ne: s.ne, var: gosterilen, yok }];
  });
}

/** The records of a cell; for a cell without a value, the quotes of one source behind its explanation. */
function alintiliKayitlar(h: Hucre, kaynak: string): Pick<Deger, 'kaynak' | 'alinti' | 'dayanaklar'>[] {
  if (h.durum === 'var') return h.degerler;
  if (h.durum === 'metinde-yok') return [];
  const ds = (h.dayanaklar ?? []).filter((d) => d.kaynak === kaynak);
  return ds[0] ? [{ kaynak, alinti: ds[0].alinti, dayanaklar: ds }] : [];
}

/** A cell without a value still tells the student numbers and dismissals: the same rules as for a record. */
export function nedenHatalari(u: Universite): string[] {
  const h: string[] = [];
  for (const [a, x] of Object.entries(u.alanlar) as [TumAlan, Record<Duzey, Hucre>][])
    for (const [d, c] of Object.entries(x)) {
      if (c.durum === 'var' || c.durum === 'metinde-yok') continue;
      const alintilar = duz((c.dayanaklar ?? []).map((q) => q.alinti).join(' '));
      for (const cumle of c.neden.replace(/\([^()]*\)/gu, '').split(/(?<=[.;])\s+/)) {
        // The national regulation is not a source of the university; its numbers have their own test.
        if (/YÖK/u.test(cumle)) continue;
        for (const n of okunanSayilar(cumle))
          if (!new RegExp(sayiDeseni(n), 'iu').test(alintilar))
            h.push(`${a}.${d}: ${n} is in no quote: ${cumle}`);
        if (
          /[iİ]lişiğiniz (?:\p{L}+ )?kesil/u.test(cumle) &&
          !KOSUL_KIPI.test(cumle.split(/[iİ]lişiğiniz/u)[0] ?? '')
        )
          h.push(`${a}.${d}: the dismissal does not name its cause: ${cumle}`);
      }
    }
  return h;
}

/** A quote that stops before "or", "but" or "except" needs the rest as a quote too, or a reason. */
export function kesikHatalari(
  u: Universite,
  kararlar: { alan: TumAlan; bas: string; neden: string }[],
  metin: Metin,
): string[] {
  const h = new Set<string>();
  const kullanilan = new Set<object>();
  for (const k of u.kaynaklar) {
    const ham = metin(k.id);
    if (ham === null) continue;
    const ps = parcalar(ham);
    for (const [a, x] of Object.entries(u.alanlar) as [TumAlan, Record<Duzey, Hucre>][])
      for (const [d, c] of Object.entries(x))
        for (const v of alintiliKayitlar(c, k.id))
          for (const { sonra, bas } of kesikler(v, k.id, ps)) {
            const karar = kararlar.find(
              (r) => (r.alan === a || a === 'herYariyil') && sonra.startsWith(r.bas) && dolu(r.neden),
            );
            if (karar) kullanilan.add(karar);
            else
              h.add(`${a}.${d} ${k.id}: quote "...${bas.slice(-40)}" stops before "${sonra.slice(0, 160)}"`);
          }
  }
  if (u.kaynaklar.every((k) => metin(k.id) !== null))
    for (const r of kararlar) if (!kullanilan.has(r)) h.add(`kesik ${r.alan} "${r.bas}": nothing to explain`);
  return [...h];
}

/** An obligation that sends the reader to another article: what that article says is in a sentence, or why it is not. */
export interface Gonderme {
  kaynak: string;
  madde: string;
  gonderilen: string[];
  /** Each of these stands in a cell the obligation is connected to. */
  cumlede?: string[];
  neden?: string;
}
export const gondermeDosyasi = () =>
  JSON.parse(readFileSync(new URL('./gondermeler.json', import.meta.url), 'utf8')) as Record<
    string,
    Gonderme[]
  >;
const GONDERME =
  /(?<!\d)(\d+)\s*(?:[ıiuü]?n[cç][ıiuü]|[ıiuü]nc[ıiuü])\s+(?:ve\s+\d+\s*\S+\s+)?madde|(?<!\p{L})madde\s+(\d+)/giu;
export const gonderilenler = (alinti: string): string[] =>
  [...new Set([...alinti.matchAll(GONDERME)].map((m) => m[1] ?? m[2] ?? ''))].sort();

export function gondermeHatalari(u: Universite, e: Envanter, liste: Gonderme[]): string[] {
  const h: string[] = [];
  const kalan = new Set(liste);
  const kumeler = new Map<string, Satir[]>();
  for (const s of e.satirlar) {
    const g = gonderilenler(s.alinti);
    const k = `${s.kaynak} ${s.parca} -> ${g.join(',')}`;
    if (g.length > 0) kumeler.set(k, [...(kumeler.get(k) ?? []), s]);
  }
  for (const [k, satirlar] of kumeler) {
    const g = liste.find((x) => `${x.kaynak} ${x.madde} -> ${x.gonderilen.join(',')}` === k);
    if (!g) {
      h.push(`${k}: nobody said what the other article decides`);
      continue;
    }
    kalan.delete(g);
    if (!g.cumlede?.length && !dolu(g.neden)) h.push(`${k}: neither a sentence nor a reason`);
    const okunan = satirlar
      .flatMap((s) => s.hucre ?? [])
      .flatMap((x) => {
        const [a, d] = x.split('.') as [TumAlan, Duzey];
        return hucreCumleleri(u.alanlar[a][d]);
      })
      .join('\n');
    for (const c of g.cumlede ?? []) if (!okunan.includes(c)) h.push(`${k}: "${c}" is in no connected cell`);
  }
  for (const g of kalan) h.push(`${g.kaynak} ${g.madde} -> ${g.gonderilen.join(',')}: no such reference`);
  return h;
}

const KOSUL_KIPI =
  /\p{L}s[ae](?:n[ıi]z)?(?!\p{L})|(?<!\p{L})(?:ise|dolunca|dolduğunda|halinde|hâlinde)(?!\p{L})/u;
/** Sentences: a dismissal names its own cause, and a hint for everybody is given once per level. */
export function dilHatalari(u: Universite): string[] {
  const h: string[] = [];
  for (const d of ['yl', 'dr', 'drl'] as const) {
    const gecen: Record<string, Set<string>> = { hazırlık: new Set(), tezsiz: new Set() };
    for (const [a, x] of Object.entries(u.alanlar) as [TumAlan, Record<Duzey, Hucre>][])
      for (const v of x[d].durum === 'var' ? x[d].degerler : [])
        for (const s of [v.ozet, ...(v.kosullar ?? [])]) {
          if (/hazırlığa alın|hazırlık programına alın|hazırlıktaysanız/iu.test(s)) gecen.hazırlık?.add(a);
          if (/tezsiz(?: yüksek lisans)? diploma/iu.test(s)) gecen.tezsiz?.add(a);
          if (/(?<!\p{L})A?GA?NO(?!\p{L})|, sorun\./u.test(s)) h.push(`${a}.${d}: unexplained wording: ${s}`);
          for (const c of s.split(/(?<=\.)\s+/))
            if (
              /[iİ]lişiğiniz (?:\p{L}+ )?kesil/u.test(c) &&
              !KOSUL_KIPI.test(c.split(/[iİ]lişiğiniz/u)[0] ?? '')
            )
              h.push(`${a}.${d}: the dismissal does not name its cause: ${c}`);
        }
    for (const [a, x] of Object.entries(u.alanlar) as [TumAlan, Record<Duzey, Hucre>][])
      for (const v of x[d].durum === 'var' ? x[d].degerler : [])
        if (
          v.sonuc &&
          ![v.ozet, ...(v.kosullar ?? [])].some((s) => /[iİ]lişiğiniz (?:\p{L}+ )?kesil/u.test(s))
        )
          h.push(`${a}.${d}: "sonuc" is not explained in a sentence of the record: ${v.madde}`);
    for (const [ne, s] of Object.entries(gecen))
      if (s.size > 1) h.push(`${d}: the ${ne} sentence is in more than one cell: ${[...s].join(', ')}`);
  }
  return h;
}

export const duzeyFarkiDosyasi = (): Record<string, DuzeyFarki[]> =>
  JSON.parse(readFileSync(fileURLToPath(new URL('./duzey-farki.json', import.meta.url)), 'utf8')) as Record<
    string,
    DuzeyFarki[]
  >;
export const envanterDosyasi = (id: string): Envanter =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`./envanter/${id}.json`, import.meta.url)), 'utf8'),
  ) as Envanter;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [a = '', b = '', c] = process.argv.slice(2);
  if (a === '--metin') {
    for (const p of parcalar(dosyadan(c)(b) ?? '')) console.log(`[${p.ad}] ${p.metin}\n`);
  } else if (a === '--okuma') {
    // Reader's check: --okuma <id> <inventory file> [directory]
    const kunye = JSON.parse(
      readFileSync(fileURLToPath(new URL('./kunye.json', import.meta.url)), 'utf8'),
    ) as Universite[];
    const u = kunye.find((x) => x.id === b);
    if (!u || !c || !existsSync(c)) throw new Error('usage: --okuma <id> <file> [directory]');
    const h = okumaHatalari(
      u.kaynaklar.map((k) => k.id),
      JSON.parse(readFileSync(c, 'utf8')) as Envanter,
      dosyadan(process.argv[5]),
    );
    console.log(`${h.join('\n')}\n${h.length} open.`);
  }
}
