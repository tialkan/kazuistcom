import type { Alan, Birim, Duzey, TumAlan } from '../../content/kurum/tipler.ts';

export const DUZEYLER: readonly Duzey[] = ['yl', 'dr', 'drl'];

/** `sinir`: whether the national number is a most or a least. `kesin`: the regulation lets no university pass it. */
export interface AlanTanimi {
  birim: Birim | null;
  sinir?: 'en-cok' | 'en-az';
  kesin?: boolean;
  kodlar?: readonly string[];
}

export const ALANLAR: Record<TumAlan, AlanTanimi> = {
  dersSuresi: { birim: 'yariyil', sinir: 'en-cok', kesin: true },
  normalSure: { birim: 'yariyil', sinir: 'en-cok', kesin: true },
  azamiSure: { birim: 'yariyil', sinir: 'en-cok', kesin: true },
  danismanAtama: { birim: 'yariyil', sinir: 'en-cok', kesin: true },
  tezKonusu: { birim: 'yariyil', sinir: 'en-cok', kesin: true },
  tezOnerisi: { birim: 'ay', sinir: 'en-cok', kesin: true },
  seminer: { birim: null, kodlar: ['zorunlu', 'istege-bagli'] },
  kredi: { birim: 'kredi', sinir: 'en-az', kesin: true },
  dersSayisi: { birim: 'ders', sinir: 'en-az', kesin: true, kodlar: ['seminer-dahil'] },
  akts: { birim: 'akts', sinir: 'en-az', kesin: true },
  yeterlikSuresi: { birim: 'yariyil', sinir: 'en-cok', kesin: true },
  tezIzleme: { birim: 'yilda-kez', sinir: 'en-az', kesin: true },
  tezIzlemeRaporu: { birim: 'rapor', sinir: 'en-az', kesin: true },
  yayinSarti: { birim: null, kodlar: ['var', 'yok'] },
  benzerlik: { birim: 'yuzde' },
  teslimSavunma: { birim: 'ay', sinir: 'en-cok', kesin: true, kodlar: ['en-erken'] },
  juri: { birim: 'uye' },
  duzeltme: { birim: 'ay', sinir: 'en-cok', kesin: true },
  savunmaSonrasi: { birim: 'ay', sinir: 'en-cok', kesin: true },
  tezDili: { birim: null, kodlar: ['program-dili', 'turkce', 'secenekli'] },
  yapayZeka: { birim: null, kodlar: ['beyan-zorunlu', 'yasak', 'sinirli'] },
  kayitDondurma: { birim: 'yariyil' },
  herYariyil: { birim: null },
};
export const TUM_ALANLAR = Object.keys(ALANLAR) as TumAlan[];
/** The questions the readers answered. `herYariyil` is not one: duzen.ts fills it with sentences of the others. */
export const ALAN_ADLARI = TUM_ALANLAR.filter((a): a is Alan => a !== 'herYariyil');

/** Numbers of the national regulation with their article; the test looks each one up in kaynak/yok-yonetmelik.txt. */
export const YOK: Partial<Record<TumAlan, Partial<Record<Duzey, readonly [sayi: number, madde: string]>>>> = {
  dersSuresi: { yl: [4, '7/2'], dr: [4, '17/2'], drl: [6, '17/2'] },
  normalSure: { yl: [4, '7/1'], dr: [8, '17/1'], drl: [10, '17/1'] },
  azamiSure: { yl: [6, '7/1'], dr: [12, '17/1'], drl: [14, '17/1'] },
  danismanAtama: { yl: [1, '8/1'], dr: [2, '18/1'], drl: [2, '18/1'] },
  tezKonusu: { yl: [2, '8/1'] },
  tezOnerisi: { dr: [6, '21/1'], drl: [6, '21/1'] },
  kredi: { yl: [21, '6/2'], dr: [21, '15/2'], drl: [42, '15/2'] },
  dersSayisi: { yl: [7, '6/2'], dr: [7, '15/2'], drl: [14, '15/2'] },
  akts: { yl: [120, '6/2'], dr: [240, '15/2'], drl: [300, '15/2'] },
  yeterlikSuresi: { dr: [5, '19/2'], drl: [7, '19/2'] },
  tezIzleme: { dr: [2, '21/4'], drl: [2, '21/4'] },
  tezIzlemeRaporu: { dr: [3, '22/3'], drl: [3, '22/3'] },
  teslimSavunma: { yl: [1, '9/5'], dr: [1, '22/5'], drl: [1, '22/5'] },
  duzeltme: { yl: [3, '9/8'], dr: [6, '22/6'], drl: [6, '22/6'] },
  savunmaSonrasi: { yl: [1, '10/1'], dr: [1, '23/2'], drl: [1, '23/2'] },
};

const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
const SIRA: Record<string, string> = {
  bir: 'birinci|ilk',
  iki: 'ikinci',
  üç: 'üçüncü',
  dört: 'dördüncü',
  beş: 'beşinci',
  altı: 'altıncı',
  yedi: 'yedinci',
  sekiz: 'sekizinci',
};

/** Turkish spellings of a number as a regular expression source: digits, words ("yirmi bir", "yirmibir"), ordinals. */
export function sayiDeseni(n: number): string {
  const parca: string[] = [];
  const y = Math.floor(n / 100);
  if (y > 0) parca.push(y === 1 ? 'yüz' : `${BIRLER[y]}\\s?yüz`);
  if (n % 100 >= 10) parca.push(ONLAR[Math.floor((n % 100) / 10)] ?? '');
  if (n % 10 > 0) parca.push(BIRLER[n % 10] ?? '');
  const soz = parca.join('\\s?');
  return `(?<![\\p{L}\\d])(?:${[String(n), soz, SIRA[soz]].filter(Boolean).join('|')})(?![\\p{L}\\d])`;
}

const BIRIM_SOZU: Record<Birim, string> = {
  yariyil: 'yarıyıl|dönem',
  ay: 'ay(?!\\p{L}*rı)',
  gun: 'gün',
  kredi: 'kredi',
  ders: 'ders|adet',
  akts: 'AKTS|kredi',
  'yilda-kez': 'kez|defa|kere',
  rapor: 'rapor|adet|toplantı',
  yuzde: '%',
  uye: 'kişi|üye|öğretim|asıl',
};

/** True when the quote has the number next to its unit, so that a stray number in it does not count. */
export function sayiAlintida(alinti: string, sayi: number, birim: Birim): boolean {
  if (birim === 'yuzde') return new RegExp(`(?:%|yüzde)\\s?${sayi}(?!\\d)`, 'u').test(alinti);
  return new RegExp(`${sayiDeseni(sayi)}[^.]{0,75}?(?:${BIRIM_SOZU[birim]})`, 'iu').test(alinti);
}

/** Records whose number does not measure what the national number measures. */
export const KIYASSIZ: readonly (string | null)[] = ['en-erken', 'seminer-dahil'];

export type YokSonucu = 'ayni' | 'daha-siki' | 'daha-genis';
export function yokla(alan: TumAlan, duzey: Duzey, sayi: number, birim: Birim | null): YokSonucu | null {
  const t = ALANLAR[alan];
  const y = YOK[alan]?.[duzey];
  if (!y || !t.sinir) return null;
  // The regulation says "one month"; a university that says thirty days means the same limit.
  const s = birim === 'gun' ? sayi / 30 : sayi;
  if (s === y[0]) return 'ayni';
  return s < y[0] === (t.sinir === 'en-cok') ? 'daha-siki' : 'daha-genis';
}

/** Whitespace, dash kinds and hyphens at line ends differ between PDF, HTML and the reader's copy; nothing else may. */
export const duz = (s: string): string =>
  s
    .normalize('NFC')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u00ad\u200b]/g, '')
    .replace(/(\p{L})-\s*\n\s*(?=\p{Ll})/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim();
