/**
 * The backup file of /kazu: the draft, the thesis journey, the topic candidates, the correction list and the AI use list, as the student's own copy and the way
 * to another device without an account. Read with the schemas of the account contract, so a file is never more
 * trusted than a stored document. No account link travels in it: a restored text is nobody's newer version.
 */
import { z } from 'zod';
import { KazuTaslakBody, KazuYolculukBody } from '@kazuist/contracts';
import type { PmDugum } from '../_cekirdek/analiz.ts';
import { listeCoz, listeYaz, type Satir } from '../_cekirdek/duzeltme.ts';
import { coz as yolculukCoz } from '../_cekirdek/yolculuk.ts';
import { konuCoz, type KonuKaydi } from '../konu/_cekirdek/konu.ts';
import { taninmayanIcerik } from './icerik.ts';

export const YEDEK_BICIMI = 'kazuist-yedek';
export const YEDEK_SURUMU = 1;
/** Far above the two megabytes an account document may hold. */
export const YEDEK_EN_COK = 20 * 1024 * 1024;

const Yedek = z.object({
  bicim: z.literal(YEDEK_BICIMI),
  surum: z.literal(YEDEK_SURUMU),
  tarih: z.string(),
  baslik: z.string().max(200),
  taslak: KazuTaslakBody.nullable(),
  yolculuk: KazuYolculukBody.nullable(),
  yz: z.array(z.unknown()).optional(),
  // Since 26 December 2026; an earlier version opens the rest of the file and leaves this out.
  duzeltme: z.unknown().optional(),
  // Since 30 December 2026, in the same way: the topic candidates, and the copies of records that could not be read.
  konu: z.unknown().optional(),
  konuAyri: z.array(z.string()).optional(),
});

export interface YedekIcerigi {
  /** The draft as the desk stores it (`baslik` inside). */
  taslak: Record<string, unknown> | null;
  yolculuk: Record<string, unknown> | null;
  yz?: unknown[];
  duzeltme?: readonly Satir[];
  konu?: KonuKaydi;
  /** Texts, as they were found; never read as a record. */
  konuAyri?: readonly string[];
}

const baglantisiz = (v: Record<string, unknown>) => {
  const kalan = { ...v };
  delete kalan.hesap;
  return kalan;
};
/** `gordugu` is a note between the tabs of one browser (yerelKopya). */
const konuTemiz = (k: KonuKaydi): KonuKaydi => {
  const kalan = baglantisiz({ ...k });
  delete kalan.gordugu;
  return kalan as unknown as KonuKaydi;
};

export function yedekOlustur(i: YedekIcerigi, an = new Date()): string {
  const { baslik, ...taslak } = i.taslak ? baglantisiz(i.taslak) : {};
  return JSON.stringify({
    bicim: YEDEK_BICIMI,
    surum: YEDEK_SURUMU,
    tarih: an.toISOString(),
    baslik: typeof baslik === 'string' ? baslik.slice(0, 200) : '',
    taslak: i.taslak ? taslak : null,
    yolculuk: i.yolculuk ? baglantisiz(i.yolculuk) : null,
    ...(i.yz?.length ? { yz: i.yz } : {}),
    ...(i.duzeltme?.length ? { duzeltme: listeYaz(i.duzeltme) } : {}),
    ...(i.konu ? { konu: konuTemiz(i.konu) } : {}),
    ...(i.konuAyri?.length ? { konuAyri: i.konuAyri } : {}),
  });
}

export const yedekAdi = (an = new Date()) =>
  `kazuist-yedek-${new Intl.DateTimeFormat('sv-SE').format(an)}.json`;

export type YedekSonucu =
  | { ok: true; yedek: YedekIcerigi; tarih: string }
  /** `bicim`: not a backup file of Kazuist. `surum`: written by another version. `tanimaz`: content named in `turler`. */
  | { ok: false; neden: 'bicim' | 'surum' | 'buyuk' }
  | { ok: false; neden: 'tanimaz'; turler: string[] };

export function yedekCoz(metin: string): YedekSonucu {
  if (metin.length > YEDEK_EN_COK) return { ok: false, neden: 'buyuk' };
  try {
    const ham = JSON.parse(metin) as { bicim?: unknown; surum?: unknown } | null;
    if (ham?.bicim !== YEDEK_BICIMI) return { ok: false, neden: 'bicim' };
    if (ham.surum !== YEDEK_SURUMU) return { ok: false, neden: 'surum' };
    const v = Yedek.safeParse(ham);
    if (!v.success) return { ok: false, neden: 'bicim' };
    const { taslak, yolculuk, baslik, yz, konuAyri } = v.data;
    const duzeltme = v.data.duzeltme === undefined ? undefined : listeCoz(v.data.duzeltme);
    // A list this version cannot read must not go missing without a word.
    if (duzeltme === null) return { ok: false, neden: 'surum' };
    const konu = v.data.konu === undefined ? undefined : konuCoz(v.data.konu);
    if (konu === null) return { ok: false, neden: 'surum' };
    if (taslak) {
      const turler = taninmayanIcerik(taslak.govde as unknown as PmDugum);
      if (turler.length) return { ok: false, neden: 'tanimaz', turler };
    }
    if (yolculuk && !yolculukCoz(JSON.stringify(yolculuk))) return { ok: false, neden: 'bicim' };
    return {
      ok: true,
      tarih: v.data.tarih,
      yedek: {
        taslak: taslak ? baglantisiz({ ...taslak, baslik }) : null,
        yolculuk: yolculuk ? baglantisiz(yolculuk) : null,
        ...(yz ? { yz } : {}),
        ...(duzeltme?.length ? { duzeltme } : {}),
        ...(konu ? { konu: konuTemiz(konu) } : {}),
        ...(konuAyri?.length ? { konuAyri } : {}),
      },
    };
  } catch {
    // unparseable JSON, or a document too broken for the schema check
    return { ok: false, neden: 'bicim' };
  }
}
