import { createRequire } from 'node:module';
import type * as Zod from 'zod';
import { ALANLAR, TUM_ALANLAR } from './alanlar.ts';

// eval is not a workspace package; zod is resolved through the web app, which already depends on it.
const { z } = createRequire(new URL('../../apps/web/package.json', import.meta.url))('zod') as typeof Zod;

const tarih = z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/);
const sha = z.string().regex(/^[0-9a-f]{64}$/);
const metin = z.string().trim().min(3);
const adres = z.url({ protocol: /^https?$/ });
const resmi = adres.refine(
  (u) => /(^|\.)(edu\.tr|yok\.gov\.tr|resmigazete\.gov\.tr)$/.test(new URL(u).hostname),
  'not an official host',
);
const katman = z.enum(['universite', 'enstitu', 'anabilim-dali']);
const birimler = z.array(metin).min(1).nullable();
const eksik = z.strictObject({ kime: metin, neden: metin });

const dayanaklar = z
  .array(z.strictObject({ kaynak: metin, madde: z.string(), alinti: metin.max(500) }))
  .min(1)
  .optional();

const deger = z
  .strictObject({
    katman,
    birimler,
    ozet: metin.max(220),
    kosullar: z.array(metin.max(160)).min(1).max(8).optional(),
    oncelikli: z.number().int().min(0).max(8).optional(),
    sonuc: z.literal('ilisik-kesilir').optional(),
    ortalama: z.number().min(1).max(4).optional(),
    dayanaklar,
    sayi: z.number().positive().nullable(),
    sayilar: z.array(z.number().positive()).min(2).optional(),
    birim: z
      .enum(['yariyil', 'ay', 'gun', 'kredi', 'ders', 'akts', 'yilda-kez', 'rapor', 'yuzde', 'uye'])
      .nullable(),
    kod: metin.nullable(),
    yok: z.enum(['ayni', 'daha-siki', 'daha-genis']).nullable(),
    uygulanir: z
      .strictObject({ kime: metin, madde: z.string().min(1).optional(), alinti: metin.optional() })
      .nullable(),
    kaynak: metin,
    madde: z.string(),
    alinti: metin.max(500),
  })
  .refine((d) => (d.sayi === null) === (d.birim === null), 'number and unit go together')
  .refine(
    (d) =>
      (d.oncelikli === undefined) === (d.kosullar === undefined) &&
      (d.oncelikli ?? 0) <= (d.kosullar?.length ?? 0),
    'oncelikli counts conditions',
  )
  .refine((d) => d.katman === 'universite' || d.birimler !== null, 'an institute rule names its institute');

const hucre = z.discriminatedUnion('durum', [
  z.strictObject({
    durum: z.literal('var'),
    degerler: z.array(deger).min(1),
    eksikler: z.array(eksik).min(1).optional(),
  }),
  z.strictObject({ durum: z.literal('metinde-yok'), bakilan: z.array(metin).min(1) }),
  z.strictObject({ durum: z.literal('belirsiz'), neden: metin, dayanaklar }),
  z.strictObject({ durum: z.literal('okunmadi'), neden: metin, dayanaklar }),
]);

const alan = (kodlar?: readonly string[]) =>
  z
    .strictObject({ yl: hucre, dr: hucre, drl: hucre })
    .refine(
      (a) =>
        Object.values(a).every(
          (h) =>
            h.durum !== 'var' || h.degerler.every((d) => d.kod === null || (kodlar ?? []).includes(d.kod)),
        ),
      'unknown code',
    );

export const universiteSemasi = z.strictObject({
  surum: z.literal(1),
  id: z.string().regex(/^[a-z-]+$/),
  ad: metin,
  okumaTarihi: tarih,
  resmiSayfa: resmi,
  tezKilavuzu: z.strictObject({ url: resmi, not: metin }).nullable(),
  duzeyNotlari: z.strictObject({ yl: metin, dr: metin, drl: metin }).partial(),
  kaynaklar: z
    .array(
      z.strictObject({
        id: metin,
        ad: metin,
        katman,
        birimler,
        url: resmi,
        okumaTarihi: tarih,
        ilkTarih: tarih.nullable(),
        sonDegisiklik: tarih.nullable(),
        guncellik: z.enum(['birlesik-metin', 'yayim-metni', 'arama', 'sayfa']),
        guncellikNotu: metin.optional(),
        hamSha256: sha.nullable(),
        metinSha256: sha,
        metinDepoda: z.boolean(),
      }),
    )
    .min(1),
  alanlar: z.strictObject(Object.fromEntries(TUM_ALANLAR.map((a) => [a, alan(ALANLAR[a].kodlar)]))),
});

const tur = z.enum(['devlet', 'vakif', 'kktc', 'vakif-myo']);
export const listeSemasi = z.strictObject({
  kaynaklar: z.array(z.strictObject({ tur, url: resmi, sayi: z.number().int().positive() })),
  okumaTarihi: tarih,
  universiteler: z.array(
    z.strictObject({
      id: z.string().regex(/^[a-z0-9]+([.-][a-z0-9]+)*$/),
      ad: metin,
      tur,
      sehir: metin,
      site: adres.nullable(),
      kural: metin.nullable(),
    }),
  ),
});
