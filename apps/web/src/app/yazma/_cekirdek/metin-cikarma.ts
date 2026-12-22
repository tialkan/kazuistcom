import { strFromU8, unzipSync } from 'fflate';

/**
 * Text extraction for the upload step of plan 10.5/1: PDF, DOCX and TXT up to 20 MB. The file is read from
 * memory, its type is decided from the content (not the name alone), and nothing is written to disk. Text under
 * 200 characters raises the "may be a scanned PDF" notice (SRS 6.1). Used by the guide upload and, in the
 * browser, by the abbreviation list.
 */

export const AZAMI_BAYT = 20 * 1024 * 1024;
export const TARANMIS_ESIGI = 200;
export const AZAMI_PDF_SAYFA = 600;
export const AZAMI_KARAKTER = 4_000_000;
const ZIP_GIRDI_SINIRI = 2000;
const DOCUMENT_XML_SINIRI = 60 * 1024 * 1024;
const PDF_ZAMAN_ASIMI_MS = 30_000;

export type DosyaTuru = 'pdf' | 'docx' | 'txt';

export type YuklemeHatasiKodu =
  | 'bos'
  | 'cok_buyuk'
  | 'tur_desteklenmiyor'
  | 'tur_uyusmuyor'
  | 'bozuk'
  | 'sifreli'
  | 'zip_bomba'
  | 'zaman_asimi'
  | 'cok_sayfa';

export class YuklemeHatasi extends Error {
  readonly kod: YuklemeHatasiKodu;
  // No parameter property: Node's type stripping (used by eval/rules) does not support it.
  constructor(kod: YuklemeHatasiKodu, cause?: unknown) {
    super(kod, cause === undefined ? undefined : { cause });
    this.name = 'YuklemeHatasi';
    this.kod = kod;
  }
}

export interface MetinSayfasi {
  /** 1 based page number; null when the format has no reliable pages (TXT, DOCX without page marks). */
  sayfa: number | null;
  metin: string;
}

export type MetinUyarisi = 'taranmis_olabilir' | 'metin_az';

export interface CikarilanMetin {
  tur: DosyaTuru;
  sayfalar: MetinSayfasi[];
  karakter: number;
  uyarilar: MetinUyarisi[];
}

const UZANTI: Record<string, DosyaTuru> = { pdf: 'pdf', docx: 'docx', txt: 'txt' };

export function uzantidanTur(ad: string): DosyaTuru | null {
  const m = /\.([A-Za-z0-9]{1,8})$/.exec(ad.trim());
  return m?.[1] ? (UZANTI[m[1].toLowerCase()] ?? null) : null;
}

/** File type from the first bytes. TXT has no signature: it is text without NUL bytes. */
export function icerikTuru(bayt: Uint8Array): DosyaTuru | null {
  const bas = bayt.subarray(0, 1024);
  const ascii = (a: Uint8Array) => String.fromCharCode(...a);
  if (ascii(bas).includes('%PDF-')) return 'pdf';
  if (bayt.length > 3 && bayt[0] === 0x50 && bayt[1] === 0x4b && bayt[2] === 0x03 && bayt[3] === 0x04)
    return 'docx';
  if (bayt.subarray(0, 8192).includes(0)) return null;
  return 'txt';
}

const VARLIKLAR: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
/** A reference that is not a Unicode character (NUL, a lone surrogate, over U+10FFFF) becomes U+FFFD. */
const kodNoktasi = (n: number) =>
  n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '\uFFFD';
const varlikCoz = (s: string) =>
  s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_m, v: string) => {
    if (v.startsWith('#x')) return kodNoktasi(parseInt(v.slice(2), 16));
    if (v.startsWith('#')) return kodNoktasi(parseInt(v.slice(1), 10));
    return VARLIKLAR[v] ?? '';
  });

const PARCA =
  /<(\/?)mc:Fallback(?:\s[^<>]*)?>|<w:p(?:\s[^<>]*)?>|<\/w:p>|<w:pageBreakBefore\s*\/>|<w:t(?:\s[^<>]*)?>([^<]*)<\/w:t>|<w:tab\s*\/>|<w:br(?:\s[^<>]*)?\/>|<w:lastRenderedPageBreak\s*\/>/g;

/**
 * document.xml to text, split at page marks. No XML parser: entities are never expanded beyond the five. The marks
 * are read one after the other, so a paragraph goes on after a text box inside it and the time is linear.
 */
export function docxXmlMetni(xml: string): MetinSayfasi[] {
  const sayfalar: string[] = [''];
  let isaret = false;
  let yedek = false; // inside mc:Fallback, the second copy of a text box for old versions of Word
  const ekle = (s: string) => {
    sayfalar[sayfalar.length - 1] += s;
  };
  const yeniSayfa = () => {
    sayfalar.push('');
    isaret = true;
  };
  for (const m of xml.matchAll(PARCA)) {
    const par = m[0];
    if (m[1] !== undefined) yedek = m[1] === '' && !par.endsWith('/>');
    else if (yedek) continue;
    else if (m[2] !== undefined) ekle(varlikCoz(m[2]));
    else if (par === '</w:p>') ekle('\n');
    else if (par.startsWith('<w:p>') || /^<w:p\s/.test(par)) {
      const son = sayfalar[sayfalar.length - 1];
      if (son && !son.endsWith('\n')) ekle('\n');
    } else if (par.startsWith('<w:tab')) ekle(' ');
    else if (par.startsWith('<w:br') && !/w:type="page"/.test(par)) ekle('\n');
    else yeniSayfa();
  }
  const dolu = sayfalar.map((metin, i) => ({ sayfa: isaret ? i + 1 : null, metin }));
  return isaret ? dolu.filter((s) => s.metin.trim()) : [{ sayfa: null, metin: sayfalar.join('') }];
}

function docxMetni(bayt: Uint8Array): MetinSayfasi[] {
  let girdi = 0;
  let bulundu = false;
  let dosyalar: Record<string, Uint8Array>;
  try {
    dosyalar = unzipSync(bayt, {
      filter: (f) => {
        girdi += 1;
        if (girdi > ZIP_GIRDI_SINIRI) throw new YuklemeHatasi('zip_bomba');
        if (f.name !== 'word/document.xml') return false;
        // The same name twice would inflate the same data again and again.
        if (bulundu || f.originalSize > DOCUMENT_XML_SINIRI) throw new YuklemeHatasi('zip_bomba');
        bulundu = true;
        return true;
      },
    });
  } catch (e) {
    if (e instanceof YuklemeHatasi) throw e;
    throw new YuklemeHatasi('bozuk');
  }
  const belge = dosyalar['word/document.xml'];
  if (!belge) throw new YuklemeHatasi('bozuk');
  // The declared size can lie; the inflated length decides.
  if (belge.length > DOCUMENT_XML_SINIRI) throw new YuklemeHatasi('zip_bomba');
  return docxXmlMetni(strFromU8(belge));
}

function duzMetin(bayt: Uint8Array): MetinSayfasi[] {
  let metin: string;
  try {
    metin = new TextDecoder('utf-8', { fatal: true }).decode(bayt);
  } catch {
    metin = new TextDecoder('windows-1254').decode(bayt);
  }
  metin = metin.replace(/^\uFEFF/, '');
  if (!metin.includes('\f')) return [{ sayfa: null, metin }];
  return metin.split('\f').map((m, i) => ({ sayfa: i + 1, metin: m }));
}

async function pdfMetni(bayt: Uint8Array): Promise<MetinSayfasi[]> {
  const { getDocumentProxy, extractText } = await import('unpdf');
  const is = (async () => {
    // pdf.js transfers the buffer; hand it a copy so the caller's bytes stay usable.
    const belge = await getDocumentProxy(bayt.slice());
    const kapat = async () => {
      // The document proxy has no destroy(); its loading task owns the worker and the memory.
      await (
        belge as unknown as { loadingTask?: { destroy?: () => Promise<void> } }
      ).loadingTask?.destroy?.();
    };
    if (belge.numPages > AZAMI_PDF_SAYFA) {
      await kapat();
      throw new YuklemeHatasi('cok_sayfa');
    }
    try {
      const { text } = await extractText(belge, { mergePages: false });
      return text.map((metin, i) => ({ sayfa: i + 1, metin }));
    } finally {
      await kapat();
    }
  })();
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const sure = new Promise<never>((_, red) => {
    zamanlayici = setTimeout(() => red(new YuklemeHatasi('zaman_asimi')), PDF_ZAMAN_ASIMI_MS);
  });
  try {
    return await Promise.race([is, sure]);
  } catch (e) {
    if (e instanceof YuklemeHatasi) throw e;
    if (e instanceof Error && e.name === 'PasswordException') throw new YuklemeHatasi('sifreli');
    throw new YuklemeHatasi('bozuk', e);
  } finally {
    clearTimeout(zamanlayici);
  }
}

const TOPLAM_ACILMIS_SINIRI = 600 * 1024 * 1024;

/**
 * Structural check of a DOCX before any work is queued: entry count, declared expanded sizes and entry names
 * (zip slip). Nothing is inflated; the central directory is read only. Throws YuklemeHatasi.
 */
export function docxYapisiniDogrula(bayt: Uint8Array): void {
  let girdi = 0;
  let toplam = 0;
  let belge = false;
  try {
    unzipSync(bayt, {
      filter: (f) => {
        girdi += 1;
        if (girdi > ZIP_GIRDI_SINIRI) throw new YuklemeHatasi('zip_bomba');
        toplam += f.originalSize;
        if (toplam > TOPLAM_ACILMIS_SINIRI) throw new YuklemeHatasi('zip_bomba');
        if (f.name === 'word/document.xml') {
          if (belge || f.originalSize > DOCUMENT_XML_SINIRI) throw new YuklemeHatasi('zip_bomba');
          belge = true;
        }
        if (f.name.includes('..') || f.name.startsWith('/') || f.name.includes('\\'))
          throw new YuklemeHatasi('bozuk');
        return false;
      },
    });
  } catch (e) {
    if (e instanceof YuklemeHatasi) throw e;
    throw new YuklemeHatasi('bozuk');
  }
  if (!belge) throw new YuklemeHatasi('bozuk');
}

/** Extract the text of an uploaded file. Throws YuklemeHatasi; its code never carries file content. */
export async function metinCikar(bayt: Uint8Array, dosyaAdi: string): Promise<CikarilanMetin> {
  if (bayt.length === 0) throw new YuklemeHatasi('bos');
  if (bayt.length > AZAMI_BAYT) throw new YuklemeHatasi('cok_buyuk');
  const ad = uzantidanTur(dosyaAdi);
  if (!ad) throw new YuklemeHatasi('tur_desteklenmiyor');
  const icerik = icerikTuru(bayt);
  if (icerik !== ad) throw new YuklemeHatasi('tur_uyusmuyor');
  const sayfalar = ad === 'pdf' ? await pdfMetni(bayt) : ad === 'docx' ? docxMetni(bayt) : duzMetin(bayt);
  const karakter = sayfalar.reduce((n, s) => n + s.metin.trim().length, 0);
  if (karakter > AZAMI_KARAKTER) throw new YuklemeHatasi('cok_buyuk');
  const uyarilar: MetinUyarisi[] = [];
  if (karakter < TARANMIS_ESIGI) uyarilar.push(ad === 'pdf' ? 'taranmis_olabilir' : 'metin_az');
  return { tur: ad, sayfalar, karakter, uyarilar };
}

/** Whole text with page markers, the shape the extraction prompt reads. */
export function sayfaliMetin(m: CikarilanMetin): string {
  return m.sayfalar.map((s) => (s.sayfa === null ? s.metin : `[[SAYFA ${s.sayfa}]]\n${s.metin}`)).join('\n');
}
