/** The one next job on the desk, worked out from what is there. Pure, so it is tested without a browser. */
import { bolumler, bosBolumler, otomatikKontroller, type Calisma, type PmDugum } from './analiz.ts';
import type { Disiplin } from './disiplin.ts';

export type MasaAdimi = '2' | '3' | '4' | '5' | '6' | '7' | '8' | 'duzeltme';
export type MasaIsAdi =
  | 'duzeltme'
  | 'sorun'
  | 'cevap'
  | 'yakin'
  | 'katki'
  | 'kaynak'
  | 'kaynakYer'
  | 'baslik'
  | 'bolum'
  | 'alan'
  | 'itiraz'
  | 'itirazCevap'
  | 'tur'
  | 'kontrol';
export interface MasaIsi {
  adim: MasaAdimi;
  is: MasaIsAdi;
  /** Name of the section, the number of the round or of waiting requests, for the text. */
  ad?: string;
}

/** Written last, whatever their place in the text. */
const SONA = /^(?:özet|öz|giriş|sonuç)/u;
const kucuk = (s: string) => s.trim().toLocaleLowerCase('tr-TR');

/** What is left to do, the next job first. */
export function masaIsleri(o: {
  c: Calisma;
  govde: PmDugum | null;
  baslik: string;
  disiplin: Disiplin | null;
  /** Headings this kind of work starts with. */
  iskelet: readonly string[];
  /** Those of them that only hold a place ("Birinci bölüm"). */
  geciciler: readonly string[];
  /** Ids of the checks the student ticks by hand. */
  elle: readonly string[];
  bekleyen: number;
}): MasaIsi[] {
  const { c, govde } = o;
  const out: MasaIsi[] = [];
  if (o.bekleyen) out.push({ adim: 'duzeltme', is: 'duzeltme', ad: String(o.bekleyen) });
  for (const s of ['sorun', 'cevap', 'yakin', 'katki'] as const)
    if (!c.iddia[s].trim()) out.push({ adim: '2', is: s });
  if (!c.kaynaklar.some((k) => k.eser.trim())) out.push({ adim: '3', is: 'kaynak' });
  else if (c.kaynaklar.some((k) => k.eser.trim() && !k.yer.trim())) out.push({ adim: '3', is: 'kaynakYer' });
  const b = bolumler(govde);
  const gecici = b.find((x) => o.geciciler.some((g) => kucuk(g) === kucuk(x.baslik)));
  if (gecici) out.push({ adim: '4', is: 'baslik', ad: gecici.baslik });
  const bos = bosBolumler(b);
  const ilk = bos.find((x) => !SONA.test(kucuk(x.baslik))) ?? bos[0];
  if (ilk) out.push({ adim: '5', is: 'bolum', ad: ilk.baslik });
  if (!o.disiplin && !c.vakalar.length) out.push({ adim: '6', is: 'alan' });
  if (!c.itiraz.trim()) out.push({ adim: '6', is: 'itiraz' });
  else if (!c.cevap.trim()) out.push({ adim: '6', is: 'itirazCevap' });
  if (c.tur < 4) out.push({ adim: '7', is: 'tur', ad: String(c.tur) });
  if (
    o.elle.some((id) => !c.isaret[id]) ||
    otomatikKontroller(govde, o.baslik, c, o.iskelet).some((k) => k.durum === 'eksik')
  )
    out.push({ adim: '8', is: 'kontrol' });
  return out;
}
