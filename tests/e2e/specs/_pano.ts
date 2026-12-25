/**
 * Clipboard HTML for the paste specs of /kazu, and the helpers that paste it and read what was stored.
 *
 * None of this was copied out of a running word processor. WORD and WORD_SADE are written by hand after the markup Word
 * puts on the clipboard (the footnote anchors of WORD_SADE were checked against a "filtered" page saved by Word 15);
 * LIBRE is cut from the HTML that LibreOffice 26.2 exports for a test document; DOKUMANLAR follows the HTML export of
 * Google Docs. Real clipboards of the three programs have not been tried.
 */
import type { Page } from '@playwright/test';
import { kayitliMetin } from './_kazu-depo.ts';

export interface Dugum {
  type: string;
  attrs?: Record<string, unknown>;
  content?: Dugum[];
  text?: string;
  marks?: { type: string }[];
}

const dipnotBagi = (n: number) =>
  `<a style='mso-footnote-id:ftn${n}' href="#_ftn${n}" name="_ftnref${n}" title=""><span class=MsoFootnoteReference><span
style='mso-special-character:footnote'><![if !supportFootnotes]><span class=MsoFootnoteReference><span
style='font-size:12.0pt'>[${n}]</span></span><![endif]></span></span></a>`;
const dipnotGovdesi = (n: number, ic: string) =>
  `<div style='mso-element:footnote' id=ftn${n}><p class=MsoFootnoteText><a style='mso-footnote-id:ftn${n}'
href="#_ftnref${n}" name="_ftn${n}" title=""><span class=MsoFootnoteReference>[${n}]</span></a> ${ic}</p></div>`;
const listeIsareti = (m: string) =>
  `<![if !supportLists]><span style='mso-list:Ignore'>${m}<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;&nbsp;
</span></span><![endif]>`;

/** Word on Windows or the Mac: mso styles, conditional comments, a footnote list and a comment list at the end. */
export const WORD = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
xmlns:w="urn:schemas-microsoft-com:office:word" xmlns:m="http://schemas.microsoft.com/office/2004/12/omml"
xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset=utf-8><meta name=Generator content="Microsoft Word 15">
<style><!--
p.MsoNormal {margin:0cm; font-size:12.0pt;}
p.Balk2, li.Balk2, div.Balk2 {mso-style-name:"2\\. Başlık"; mso-style-next:Normal; mso-outline-level:2;}
--></style></head>
<body lang=TR>
<!--StartFragment-->
<h1>BİRİNCİ BÖLÜM</h1>
<h2>${listeIsareti('1.1.')}Kavram</h2>
<p class=Balk2>Özel stilli başlık</p>
<h3>A. Tanım</h3>
<h4>1. Öğretide</h4>
<h5>a) İlk görüş</h5>
<h6>Altıncı düzey</h6>
<p class=MsoNormal>Deney 10<sup>6</sup> çevrim sürdü ve H<span style='vertical-align:sub'>2</span>O ölçüldü.${dipnotBagi(1)}
İkinci <i>cümle</i>.${dipnotBagi(2)} Son not.<a style='mso-endnote-id:edn1' href="#_edn1" name="_ednref1"
title=""><span class=MsoEndnoteReference>[i]</span></a></p>
<p class=MsoNormal>Kalan <del cite="mailto:danisman" datetime="2026-12-01T10:00"><span>SİLİNEN ifade </span></del><span
class=msoDel>SİLİNEN ikinci </span><ins cite="mailto:danisman" datetime="2026-12-01T10:00">EKLENEN ifade</ins>.</p>
<p class=MsoNormal><a style='mso-comment-reference:AD_1;mso-comment-date:20261201T1000'>Yorumlu cümle.</a><span
class=MsoCommentReference><span style='font-size:8.0pt'><![if !supportAnnotations]><a class=msocomanchor id="_anchor_1"
onmouseover="msoCommentShow('_anchor_1','_com_1')" href="#_msocom_1" name="_msoanchor_1">[AD1]</a><![endif]><span
style='mso-special-character:comment'>&nbsp;</span></span></span></p>
<p class=MsoListParagraphCxSpFirst style='text-indent:-18.0pt;mso-list:l0 level1 lfo1'>${listeIsareti('·')}Birinci madde</p>
<table class=MsoTableGrid border=1><tr><td><p class=MsoNormal>Hücre A</p></td><td><p class=MsoNormal>Hücre B</p></td></tr></table>
<p class=MsoNormal><!--[if gte msEquation 12]><m:oMathPara><m:oMath><m:r><m:t>a</m:t></m:r></m:oMath></m:oMathPara><![endif]--><![if !msEquation]><img
width=40 height=20 src="file:///C:/Temp/denklem.png"><![endif]></p>
<p class=MsoNormal><img width=10 height=10 src="file:///C:/Temp/sekil.png"></p>
<!--EndFragment-->
<div style='mso-element:footnote-list'><![if !supportFootnotes]><br clear=all><hr align=left size=1 width="33%"><![endif]>
<div style='mso-element:footnote' id=ftn1><p class=MsoFootnoteText><a style='mso-footnote-id:ftn1' href="#_ftnref1"
name="_ftn1" title=""><span class=MsoFootnoteReference>[1]</span></a> Zürafagiller, <i>Uydurma Eser</i>, s. 1.</p>
<p class=MsoFootnoteText>İkinci paragraf.</p></div>
${dipnotGovdesi(2, 'Kaplumbağaoğlu, s. 2<sup>a</sup>.')}
</div>
<div style='mso-element:endnote-list'><br clear=all><hr align=left size=1 width="33%">
<div style='mso-element:endnote' id=edn1><p class=MsoEndnoteText><a href="#_ednref1" name="_edn1"
title=""><span class=MsoEndnoteReference>[i]</span></a> Sondaki not.</p></div></div>
<div style='mso-element:comment-list'><![if !supportAnnotations]><hr class=msocomoff align=left size=1 width="33%"><![endif]>
<div style='mso-element:comment'><![if !supportAnnotations]><div id="_com_1" class=msocomtxt language=JavaScript><![endif]>
<p class=MsoCommentText><span class=MsoCommentReference><a href="#_msoanchor_1" class=msocomoff>[AD1]</a></span>Kaynağı neden yok?</p>
<![if !supportAnnotations]></div><![endif]></div></div>
</body></html>`;

/** The same footnotes once every Word style is gone, as in a filtered page or a sanitised clipboard. */
export const WORD_SADE = `<p class=MsoNormal>Faiz indirilebilir.<a href="file:///C:/Temp/clip.htm#_ftn1" name="_ftnref1"
title=""><span class=MsoFootnoteReference><span class=MsoFootnoteReference><span>[1]</span></span></span></a></p>
<div><br clear=all><hr align=left size=1 width="33%">
<div id=ftn1><p class=MsoFootnoteText><a href="#_ftnref1" name="_ftn1" title=""><span
class=MsoFootnoteReference><i><span>[1]</span></i></span></a> Zürafagiller, s. 3.</p></div></div>`;

/** LibreOffice marks neither deletions nor the comment's place: annotations are HTML comments. */
export const LIBRE = `<!DOCTYPE html><html><head>
<meta http-equiv="content-type" content="text/html; charset=utf-8"/>
<meta name="generator" content="LibreOffice 26.2.3.2 (MacOSX)"/></head>
<body lang="tr-TR" link="#0563c1" vlink="#800000" dir="ltr"><h1>BİRİNCİ
BÖLÜM</h1>
<h2>I. Kavram</h2>
<h3>A. Tanım</h3>
<h4>1. Öğretide</h4>
<h5>a) İlk görüş</h5>
<p style="margin-bottom: 0cm; line-height: 100%">Deneme paragrafı 1:
sınama için yazılmış anlamsız bir metindir.<a class="sdfootnoteanc" name="sdfootnote1anc" href="#sdfootnote1sym"><sup>1</sup></a></p>
<p style="margin-bottom: 0cm; line-height: 100%">Deneme paragrafı 2.<a class="sdfootnoteanc" name="sdfootnote2anc" href="#sdfootnote2sym"><sup>2</sup></a></p>
<p style="margin-bottom: 0cm; line-height: 100%">Danışman yorumu
bağlanan cümle.<!-- Kaynağı neden yok? --></p>
<table width="602" cellpadding="7" cellspacing="0">
	<col width="186"/>
	<tr valign="top">
		<td width="186" style="border: 1px solid #000000; padding: 0cm 0.19cm"><p>
			A</p>
		</td>
	</tr>
</table>
<div id="sdfootnote1"><p style="margin-bottom: 0cm; line-height: 100%">
	<a class="sdfootnotesym" name="sdfootnote1sym" href="#sdfootnote1anc">1</a>Uydurma
	Yazar, Uydurma Eser (Ankara, 2020), 1.</p>
</div>
<div id="sdfootnote2"><p style="margin-bottom: 0cm; line-height: 100%">
	<a class="sdfootnotesym" name="sdfootnote2sym" href="#sdfootnote2anc">2</a>Uydurma
	Yazar, Uydurma Eser (Ankara, 2020), 2.</p>
</div>
</body>
</html>`;

export const DOKUMANLAR = `<meta charset='utf-8'><b style="font-weight:normal;" id="docs-internal-guid-1a2b">
<h1 dir="ltr" style="line-height:1.38"><span style="font-weight:400">Bölüm</span></h1>
<h2 dir="ltr"><span style="font-weight:400">Alt bölüm</span></h2>
<p dir="ltr"><span style="font-weight:400">Metin 10</span><span style="font-size:0.6em;vertical-align:super">6</span><span
style="font-weight:700"> kalın</span><sup><a href="#ftnt1" id="ftnt_ref1">[1]</a></sup><sup><a href="#cmnt1"
id="cmnt_ref1">[a]</a></sup></p>
<ul><li dir="ltr" aria-level="1"><p dir="ltr" role="presentation"><span>madde</span></p></li></ul></b>
<hr><div><p><a href="#ftnt_ref1" id="ftnt1">[1]</a><span>&nbsp;Zürafagiller, s. 4.</span></p></div>
<div><p><a href="#cmnt_ref1" id="cmnt1">[a]</a><span>Kaynağı neden yok?</span></p></div>`;

/** Pasting into the desk: the event a browser raises, with the clipboard filled by hand. */
export const yapistir = (page: Page, html: string, secici = '.kazu-metin') =>
  page.evaluate(
    ([h, s]) => {
      const veri = new DataTransfer();
      veri.setData('text/html', h as string);
      veri.setData('text/plain', 'düz metin');
      document
        .querySelector(s as string)
        ?.dispatchEvent(
          new ClipboardEvent('paste', { clipboardData: veri, bubbles: true, cancelable: true }),
        );
    },
    [html, secici] as const,
  );

/** The stored document once the autosave holds `bekle`. */
export async function kayitliBelge(page: Page, bekle: string): Promise<Dugum> {
  for (let i = 0; i < 100; i++) {
    const veri = await kayitliMetin(page);
    if (veri.includes(bekle)) return (JSON.parse(veri) as { govde: Dugum }).govde;
    await page.waitForTimeout(100);
  }
  throw new Error(`the draft never held ${bekle}`);
}

export const dugumler = (d: Dugum): Dugum[] => [d, ...(d.content ?? []).flatMap(dugumler)];
/** The words of a node; `dipnotlu` also reads the footnotes inside it. */
export const yazi = (d: Dugum, dipnotlu = false): string =>
  d.type === 'dipnot' && !dipnotlu
    ? ''
    : d.type === 'hardBreak'
      ? '\n'
      : (d.text ?? '') + (d.content ?? []).map((c) => yazi(c, dipnotlu)).join('');
export const basliklar = (d: Dugum) =>
  dugumler(d)
    .filter((x) => x.type === 'heading')
    .map((x) => `${String(x.attrs?.level)}:${yazi(x)}`);
export const dipnotMetinleri = (d: Dugum) =>
  dugumler(d)
    .filter((x) => x.type === 'dipnot')
    .map((x) => (x.content ?? []).map((c) => yazi(c, true)).join(''));
export const isaretliler = (d: Dugum, isaret: string) =>
  dugumler(d)
    .filter((x) => x.marks?.some((m) => m.type === isaret))
    .map((x) => x.text);
