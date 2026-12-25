/**
 * Rewrites the HTML of a paste from Word, LibreOffice or Google Docs before the editor reads it: footnotes become
 * footnote nodes, "Heading 1" stays the top heading, deleted text and comments stay out, and whatever the editor
 * cannot hold is counted so that the student hears of it.
 *
 * The clipboard is untrusted. It is only ever parsed into an inert document (no script runs, nothing is fetched), and
 * what leaves here is read again by the editor's schema, which keeps nothing it does not know.
 */
import { dusenler } from './yapistirma.ts';

export interface PanoRaporu {
  /* Could not come along. */
  tablo: number;
  gorsel: number;
  formul: number;
  kutu: number;
  /* Left out on purpose. */
  yorum: number;
  silinen: number;
  /* Came along changed. */
  liste: number;
  sonNot: number;
  derinBaslik: number;
  bosDipnot: number;
  /** LibreOffice hands over deleted text without marking it, so it can only be warned about. */
  libre: boolean;
}

export const bosRapor = (): PanoRaporu => ({
  tablo: 0,
  gorsel: 0,
  formul: 0,
  kutu: 0,
  yorum: 0,
  silinen: 0,
  liste: 0,
  sonNot: 0,
  derinBaslik: 0,
  bosDipnot: 0,
  libre: false,
});

/** The fragment a footnote reference points to: Word, Word endnote, LibreOffice and Google Docs. */
const NOT_BAGI = /^(?:_(?:ftn|edn)\d+|sd(?:foot|end)note\d+sym|ftnt\d+)$/;
const SON_NOT = /^(?:_edn|sdendnote)/;
/** What a reference shows: "[1]", "1", "iv", "*", or nothing. */
const NOT_ISARETI = /^\[?(?:\d{1,4}|[ivxlc]{1,8}|[*†‡]{1,4})?\]?$/i;
const RESIM = 'img, svg, object, embed, video, canvas';
const ATILAN = 'img, svg, object, embed, video, canvas, iframe, script, style, input, hr';
const BLOK = /^(?:P|DIV|LI|UL|OL|H[1-6]|BLOCKQUOTE|PRE|TABLE|THEAD|TBODY|TR|TD|TH|DL|DT|DD)$/;

const parca = (a: Element) => {
  const h = a.getAttribute('href') ?? '';
  const i = h.lastIndexOf('#');
  return i < 0 ? '' : h.slice(i + 1);
};
const notBagiMi = (a: Element) => NOT_BAGI.test(parca(a)) && NOT_ISARETI.test((a.textContent ?? '').trim());
const stil = (e: Element) => e.getAttribute('style') ?? '';
const hepsi = (kok: ParentNode, secici: string) => [...kok.querySelectorAll(secici)];
/** Removes the elements that are not inside one already removed, and says how many that were. */
function sil(es: Element[], kok: Element): number {
  let n = 0;
  for (const e of es)
    if (kok.contains(e)) {
      e.remove();
      n++;
    }
  return n;
}

function yorumlar(doc: Document, govde: Element, libre: boolean, r: PanoRaporu, notlar: Comment[]) {
  const word = hepsi(govde, '*').filter((e) => /mso-element\s*:\s*comment(?!-list)/i.test(stil(e)));
  const capa = hepsi(govde, 'a.msocomanchor').length;
  const kutular = hepsi(govde, '.msocomtxt').length;
  // Google Docs: a "[a]" after the words and the comment itself at the end of the document.
  const docs = hepsi(govde, 'a[id]').filter((a) => /^cmnt\d+$/.test(a.id));
  r.yorum = Math.max(word.length, capa, kutular) + docs.length;
  if (libre) r.yorum += notlar.filter((n) => !/^\s*(?:\[|StartFragment|EndFragment)/.test(n.data)).length;
  for (const a of docs) (a.closest('div') ?? a.closest('p') ?? a).remove();
  const isaretler = hepsi(
    govde,
    '.MsoCommentReference, a.msocomanchor, a[href*="#_msocom_"], a[href*="#_msoanchor_"], .msocomtxt, [id^="_com_"], ' +
      'hr.msocomoff',
  );
  isaretler.push(...hepsi(govde, 'a[href]').filter((a) => /^#cmnt\d+$/.test(a.getAttribute('href') ?? '')));
  for (const e of isaretler) {
    const ust = e.parentElement;
    e.remove();
    if (ust && ust !== doc.body && ust.tagName === 'SUP' && !ust.textContent?.trim()) ust.remove();
  }
  sil(
    hepsi(govde, '*').filter((e) =>
      /mso-element\s*:\s*comment|mso-special-character\s*:\s*comment/i.test(stil(e)),
    ),
    govde,
  );
}

/** Tracked deletions. Returns the footnotes that were referred to from inside them. */
function silinenler(govde: Element, ofis: boolean, r: PanoRaporu): Set<string> {
  // A struck word on a web page is text; in Word and Writer, or with the marks of an edit, it was deleted.
  const es = hepsi(govde, '.msoDel, del').filter(
    (e) => e.tagName !== 'DEL' || ofis || e.hasAttribute('cite') || e.hasAttribute('datetime'),
  );
  const notlar = new Set(es.flatMap((e) => hepsi(e, 'a[href]').filter(notBagiMi).map(parca)));
  r.silinen = sil(es, govde);
  return notlar;
}

/** The text and inline formatting of a footnote, its paragraphs joined by line breaks. */
function notIcerigi(tanim: Element, hedef: HTMLElement) {
  const doc = hedef.ownerDocument;
  let yeniSatir = false;
  const ekle = (n: Node) => {
    if (yeniSatir && hedef.textContent?.trim()) hedef.append(doc.createElement('br'));
    yeniSatir = false;
    hedef.append(n);
  };
  const gez = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) {
      if (n.textContent?.trim() || (!yeniSatir && hedef.hasChildNodes())) ekle(n.cloneNode());
      return;
    }
    if (!(n instanceof Element) || n.matches(ATILAN)) return;
    if (BLOK.test(n.tagName)) {
      yeniSatir = true;
      n.childNodes.forEach(gez);
      yeniSatir = true;
    } else if (n.tagName === 'BR') ekle(doc.createElement('br'));
    else if (n.textContent) {
      const kopya = n.cloneNode(true) as Element;
      sil(hepsi(kopya, ATILAN), kopya);
      ekle(kopya);
    }
  };
  tanim.childNodes.forEach(gez);
  // The space Word and Docs leave after the number of the note.
  const ilk = doc.createTreeWalker(hedef, NodeFilter.SHOW_TEXT);
  for (let n = ilk.nextNode(); n; n = ilk.nextNode()) {
    n.textContent = (n.textContent ?? '').replace(/^\s+/u, '');
    if (n.textContent) break;
  }
}

/** Removes a footnote's definition with the separator line and the boxes that held only it. */
function tanimiSil(tanim: Element, govde: Element) {
  let e: Element = tanim;
  for (;;) {
    for (let k = e.previousSibling; k; k = e.previousSibling) {
      if (k instanceof Element && /^(?:HR|BR)$/.test(k.tagName)) k.remove();
      else if (k.nodeType === Node.COMMENT_NODE || (k.nodeType === Node.TEXT_NODE && !k.textContent?.trim()))
        k.remove();
      else break;
    }
    const ust = e.parentElement;
    e.remove();
    if (!ust || ust === govde || ust.textContent?.trim() || ust.querySelector('img, table, [data-dipnot]'))
      return;
    e = ust;
  }
}

function dipnotlar(govde: Element, silinmis: Set<string>, r: PanoRaporu) {
  const kimlikli = new Map<string, Element>();
  for (const e of hepsi(govde, '[id]')) if (!kimlikli.has(e.id)) kimlikli.set(e.id, e);
  const capalar = new Map<string, Element>();
  for (const a of hepsi(govde, 'a[name], a[id]')) {
    const ad = a.getAttribute('name') || a.id;
    if (NOT_BAGI.test(ad) && !capalar.has(ad)) capalar.set(ad, a);
  }
  const baglar = hepsi(govde, 'a[href]').filter(notBagiMi);
  const bagKumesi = new Set(baglar);
  const bagTasir = (e: Element) => hepsi(e, 'a[href]').some((a) => bagKumesi.has(a));
  const geriBaglar = new Set(capalar.values());

  const tanimBul = (ad: string): Element | null => {
    const id = ad.startsWith('_') ? ad.slice(1) : ad.replace(/sym$/, '');
    const kutu = id === ad ? undefined : kimlikli.get(id);
    if (kutu && kutu.tagName !== 'A') return bagTasir(kutu) ? null : kutu;
    const geri = capalar.get(ad);
    let e = geri?.closest('p, li, div') ?? null;
    if (!e || bagTasir(e)) return null;
    // A note of several paragraphs: take the box, as long as it holds this note and no reference.
    while (
      e.parentElement &&
      e.parentElement !== govde &&
      e.parentElement.tagName === 'DIV' &&
      !bagTasir(e.parentElement) &&
      hepsi(e.parentElement, 'a[name], a[id]').filter((a) => geriBaglar.has(a)).length === 1
    )
      e = e.parentElement;
    return e;
  };

  const kullanilan = new Map<string, Element>();
  for (const ad of silinmis) {
    const t = tanimBul(ad);
    if (t) kullanilan.set(ad, t);
  }
  for (const a of baglar) {
    if (!govde.contains(a)) continue;
    const ad = parca(a);
    const tanim = kullanilan.get(ad) ?? tanimBul(ad);
    const not = govde.ownerDocument.createElement('span');
    not.setAttribute('data-dipnot', '');
    if (tanim) {
      kullanilan.set(ad, tanim);
      const kopya = tanim.cloneNode(true) as Element;
      // the link back to the text, with the number around it
      for (const g of hepsi(kopya, 'a[href]'))
        if (
          /#(?:_(?:ftn|edn)ref\d+|sd(?:foot|end)note\d+anc|ftnt_ref\d+)$/.test(g.getAttribute('href') ?? '')
        )
          g.remove();
      notIcerigi(kopya, not);
    } else r.bosDipnot++;
    if (SON_NOT.test(ad)) r.sonNot++;
    // The raised figure around a reference goes with it, or the footnote itself would be raised.
    let yer: Element = a;
    while (
      yer.parentElement &&
      /^(?:SUP|SUB|SPAN|FONT|B|I|U|EM|STRONG)$/.test(yer.parentElement.tagName) &&
      yer.parentElement.textContent?.trim() === a.textContent?.trim()
    )
      yer = yer.parentElement;
    yer.replaceWith(not);
  }
  for (const t of kullanilan.values()) if (govde.contains(t)) tanimiSil(t, govde);
  // Word's separator above its notes and comments.
  sil(hepsi(govde, 'hr[width="33%"]'), govde);
}

/** Heading styles of the student's own making carry their level in Word's style sheet, not in the tag. */
function duzeyler(doc: Document): Map<string, number> {
  const out = new Map<string, number>();
  const css = hepsi(doc, 'style')
    .map((s) => s.textContent ?? '')
    .join('\n');
  for (const [, secici = '', kural = ''] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const n = /mso-outline-level\s*:\s*([1-9])/i.exec(kural)?.[1];
    if (n) for (const [, sinif = ''] of secici.matchAll(/\.([\w-]+)/g)) out.set(sinif, Number(n));
  }
  return out;
}

/** Word's "Heading 1" is the desk's "Başlık 1", stored as level 2. */
function basliklar(govde: Element, stiller: Map<string, number>, r: PanoRaporu) {
  for (const e of hepsi(govde, 'h1, h2, h3, h4, h5, h6, p')) {
    const n =
      e.tagName === 'P'
        ? Number(/mso-outline-level\s*:\s*([1-9])/i.exec(stil(e))?.[1]) ||
          [...e.classList].map((s) => stiller.get(s)).find(Boolean)
        : Number(e.tagName.slice(1));
    if (!n) continue;
    if (n > 5) r.derinBaslik++;
    const h = govde.ownerDocument.createElement(`h${Math.min(n + 1, 6)}`);
    h.append(...e.childNodes);
    e.replaceWith(h);
  }
}

/** Word writes list and heading numbers as text behind a marker; lists arrive as plain paragraphs. */
function listeler(govde: Element, r: PanoRaporu) {
  for (const e of hepsi(govde, '[style]').filter((x) => /mso-list\s*:\s*Ignore/i.test(stil(x)))) {
    const m = (e.textContent ?? '').replace(/\s+/gu, '');
    const sayi = /^\(?(?:\d+(?:\.\d+)*|\p{L}{1,4})[.)]$|^\d+(?:\.\d+)+$/u.test(m);
    if (!e.closest('h1, h2, h3, h4, h5, h6')) r.liste++;
    e.replaceWith(govde.ownerDocument.createTextNode(sayi ? `${m} ` : '• '));
  }
}

function yorumDugumleri(kok: Node): Comment[] {
  const gez = (kok.ownerDocument ?? (kok as Document)).createTreeWalker(kok, NodeFilter.SHOW_COMMENT);
  const out: Comment[] = [];
  for (let n = gez.nextNode(); n; n = gez.nextNode()) out.push(n as Comment);
  return out;
}

/** Formulas and text boxes live in conditional comments, with a picture as the fallback. */
function formuller(govde: Element, notlar: Comment[], r: PanoRaporu) {
  for (const n of notlar) {
    if (/^\[if gte msEquation/.test(n.data)) r.formul++;
    if (/<v:textbox/i.test(n.data)) r.kutu++;
    if (n.data !== '[if !msEquation]') continue;
    for (let k = n.nextSibling; k; k = n.nextSibling) {
      if (k instanceof Comment && k.data === '[endif]') break;
      k.remove();
    }
  }
  r.formul += sil(
    hepsi(govde, '*').filter((e) => /^(?:math|m:omathpara|m:omath)$/i.test(e.tagName)),
    govde,
  );
}

function cevir(html: string): { html: string; rapor: PanoRaporu } {
  const r = bosRapor();
  r.libre = /<meta[^>]+generator[^>]+(?:LibreOffice|OpenOffice)/i.test(html);
  const word = /urn:schemas-microsoft-com|class=["']?Mso|mso-/i.test(html);
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const govde = doc.body;
  const stiller = duzeyler(doc);
  const notlar = yorumDugumleri(govde);
  // Deleted text first, so that nothing inside it is counted.
  const silinmisNotlar = silinenler(govde, word || r.libre, r);
  yorumlar(doc, govde, r.libre, r, notlar);
  formuller(govde, yorumDugumleri(govde), r);
  dipnotlar(govde, silinmisNotlar, r);
  basliklar(govde, stiller, r);
  listeler(govde, r);
  r.tablo = hepsi(govde, 'table').length;
  r.gorsel = sil(hepsi(govde, RESIM), govde);
  sil(hepsi(govde, 'script, style, iframe'), govde);
  return { html: govde.innerHTML, rapor: r };
}

/** The HTML the editor should read, and what to tell the student. Never throws: a paste is never lost to this. */
export function panoyuCevir(html: string): { html: string; rapor: PanoRaporu } {
  // Copied from the desk itself, the editor knows its own markup. Other editors built on ProseMirror mark their copies
  // the same way, so what the desk never writes (a first level heading) is rewritten, and tables are still counted.
  if (/\sdata-pm-slice=/.test(html) && !/<h1[\s/>]/i.test(html))
    return { html, rapor: { ...bosRapor(), ...dusenler(html) } };
  try {
    return cevir(html);
  } catch {
    return { html, rapor: { ...bosRapor(), ...dusenler(html) } };
  }
}
