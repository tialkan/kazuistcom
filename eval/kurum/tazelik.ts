/**
 * Lists the sources whose file is no longer the one we read. Run by hand: node eval/kurum/tazelik.ts [id ...]
 * It downloads each source once, compares its sha256 with the stored one and changes nothing in the repository.
 * Two servers (İTÜ, Selçuk) send an incomplete certificate chain; Node refuses them, and they are looked at by hand.
 * A plain client that says what it is; robots.txt is followed; one request per host every two seconds.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { Kaynak, Universite } from '../../content/kurum/tipler.ts';

const ISTEMCI = 'regulation-reader/1.0';
const ARALIK_MS = 2_000;
const ZAMAN_ASIMI_MS = 60_000;

export type Durum = 'ayni' | 'degisti' | 'sayfa' | 'ozetsiz' | 'izin-yok' | 'acilmadi';
export interface Satir {
  universite: string;
  kaynak: string;
  url: string;
  durum: Durum;
  not?: string;
}
type Yanit = { status: number; govde: Uint8Array };
type Getir = (url: string, izle?: boolean) => Promise<Yanit>;

/** The rule of robots.txt for our client: our own group, else the group of every client; the longest match wins. */
export function robotsIzin(robots: string, yol: string): boolean {
  const gruplar: { ajanlar: string[]; kurallar: [boolean, string][] }[] = [];
  let kuralda = true;
  for (const ham of robots.split(/\r?\n/)) {
    const m = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(ham.replace(/#.*/, ''));
    if (!m) continue;
    const [ad, deger] = [(m[1] ?? '').toLowerCase(), m[2] ?? ''];
    if (ad === 'user-agent') {
      if (kuralda) gruplar.push({ ajanlar: [], kurallar: [] });
      kuralda = false;
      gruplar.at(-1)?.ajanlar.push(deger.toLowerCase());
    } else if (ad === 'allow' || ad === 'disallow') {
      kuralda = true;
      if (deger) gruplar.at(-1)?.kurallar.push([ad === 'allow', deger]);
    }
  }
  const biz = ISTEMCI.split('/')[0] ?? '';
  const kendi = gruplar.filter((g) => g.ajanlar.includes(biz));
  const gecerli = kendi.length > 0 ? kendi : gruplar.filter((g) => g.ajanlar.includes('*'));
  let sonuc: [boolean, number] = [true, -1];
  for (const [izin, desen] of gecerli.flatMap((g) => g.kurallar)) {
    const kalip = desen.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    if (!new RegExp(`^${kalip}`).test(yol)) continue;
    if (desen.length > sonuc[1] || (desen.length === sonuc[1] && izin)) sonuc = [izin, desen.length];
  }
  return sonuc[0];
}

const hataMetni = (e: unknown): string =>
  e instanceof Error
    ? e.cause instanceof Error
      ? `${e.message}: ${e.cause.message}`
      : e.message
    : String(e);
const ozet = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

/** Compares one source. A web page carries counters and menus, so its hash changes without the rule changing. */
export function karsilastir(k: Pick<Kaynak, 'hamSha256' | 'guncellik'>, y: Yanit): [Durum, string?] {
  if (y.status !== 200) return ['acilmadi', `HTTP ${y.status}`];
  if (ozet(y.govde) === k.hamSha256) return ['ayni'];
  return k.guncellik === 'sayfa' ? ['sayfa', 'özet farklı; sayfayı gözle okuyun'] : ['degisti'];
}

/** Hosts run side by side, requests to one host one after the other. */
export async function denetle(
  universiteler: Pick<Universite, 'id' | 'kaynaklar'>[],
  getir: Getir,
  bekle: () => Promise<void>,
): Promise<Satir[]> {
  const isler = universiteler.flatMap((u) => u.kaynaklar.map((k) => ({ u: u.id, k })));
  const alanlar = Map.groupBy(isler, (i) => new URL(i.k.url).origin);
  const sonuc = await Promise.all(
    [...alanlar].map(async ([origin, liste]) => {
      const satirlar: Satir[] = [];
      const yaz = (i: (typeof liste)[number], durum: Durum, not?: string) =>
        satirlar.push({
          universite: i.u,
          kaynak: i.k.id,
          url: i.k.url,
          durum,
          ...(not === undefined ? {} : { not }),
        });
      let robots: string | null;
      let robotsHatasi: string;
      try {
        const r = await getir(`${origin}/robots.txt`, true);
        // No file means no rule. Any other answer is not a permission.
        robots =
          r.status === 200 ? new TextDecoder().decode(r.govde) : [404, 410].includes(r.status) ? '' : null;
        robotsHatasi = `HTTP ${r.status}`;
      } catch (e) {
        robots = null;
        robotsHatasi = hataMetni(e);
      }
      for (const i of liste) {
        const { pathname, search } = new URL(i.k.url);
        if (i.k.hamSha256 === null) yaz(i, 'ozetsiz', 'ilk okumada ham dosya alınmadı');
        else if (robots === null) yaz(i, 'izin-yok', `robots.txt okunamadı (${robotsHatasi})`);
        else if (!robotsIzin(robots, pathname + search)) yaz(i, 'izin-yok', 'robots.txt kapatıyor');
        else {
          await bekle();
          try {
            yaz(i, ...karsilastir(i.k, await getir(i.k.url)));
          } catch (e) {
            yaz(i, 'acilmadi', hataMetni(e));
          }
        }
      }
      return satirlar;
    }),
  );
  return sonuc.flat();
}

const agdan: Getir = async (url, izle = false) => {
  const r = await fetch(url, {
    headers: { 'user-agent': ISTEMCI },
    // A moved file is reported, not followed: the stored address has to be corrected by hand. robots.txt may move.
    redirect: izle ? 'follow' : 'manual',
    signal: AbortSignal.timeout(ZAMAN_ASIMI_MS),
  });
  return { status: r.status, govde: new Uint8Array(await r.arrayBuffer()) };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const secim = process.argv.slice(2);
  const kunye = JSON.parse(readFileSync(new URL('./kunye.json', import.meta.url), 'utf8')) as Universite[];
  const bilinmeyen = secim.filter((s) => !kunye.some((u) => u.id === s));
  if (bilinmeyen.length > 0) throw new Error(`unknown university: ${bilinmeyen.join(', ')}`);
  const satirlar = await denetle(
    kunye.filter((u) => secim.length === 0 || secim.includes(u.id)),
    agdan,
    () => new Promise((r) => setTimeout(r, ARALIK_MS)),
  );
  for (const s of satirlar)
    if (s.durum !== 'ayni')
      console.log(`${s.durum}\t${s.universite}\t${s.kaynak}\t${s.not ?? ''}\n\t${s.url}`);
  const say = (d: Durum) => satirlar.filter((s) => s.durum === d).length;
  console.log(
    `${satirlar.length} sources: ${say('ayni')} same, ${say('degisti')} changed, ${say('sayfa')} pages to look at, ` +
      `${say('ozetsiz')} without a hash, ${say('izin-yok')} not allowed, ${say('acilmadi')} not opened.`,
  );
  process.exit(say('degisti') > 0 ? 1 : 0);
}
