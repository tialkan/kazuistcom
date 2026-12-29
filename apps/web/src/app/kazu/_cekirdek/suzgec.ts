/**
 * Does a comment write the thesis, or pass it? (ADR-0041 item 4.) Kazu points at a problem; it may not hand over a
 * sentence, a heading or a research question in passing, nor say that the work will do or that nobody did it before.
 * yorum.ts catches the quoted forms; these rules catch the same things without quotation marks.
 *
 * They see patterns, not ideas: an answer that carries the idea in its own words passes, and no pattern can tell it from
 * advice. A rule that drops good advice costs the student too, so each one says what it leaves alone. Everything works on
 * single words and short windows, so a long text costs no more than its length.
 */
import type { GorevId } from './istem.ts';

export const YAZMA_KURALLARI = [
  'aktarma',
  'isaret',
  'baslik',
  'tez_dili',
  'hazir_soru',
  'hukum',
  'ozgunluk',
  'usul',
  'dil',
  'yonlendirme',
] as const;
export type YazmaKurali = (typeof YAZMA_KURALLARI)[number];

/** Where the comment stands: the step, and the key of the field it is tied to (none for the next job). */
export interface Yer {
  gorev: GorevId;
  alan?: string;
  /** Where an address counts as the student's own, if that is less than everything the comment is held against. */
  adresler?: string;
}

/** A word without its punctuation, and the punctuation that follows it. */
interface Soz {
  w: string;
  n: string;
}

const HARF = /[\p{L}\p{N}]/u;
function soz(s: string): Soz | null {
  const h = [...s];
  let a = 0;
  while (a < h.length && !HARF.test(h[a] ?? '')) a++;
  if (a === h.length) return null;
  let b = h.length;
  while (!HARF.test(h[b - 1] ?? '')) b--;
  return { w: h.slice(a, b).join(''), n: h.slice(b).join('') };
}
const sozler = (s: string): Soz[] =>
  s.split(/\s+/u).flatMap((x) => {
    const y = soz(x);
    return y ? [y] : [];
  });
const kucuk = (s: string) =>
  s
    .toLocaleLowerCase('tr-TR')
    .replace(/â/gu, 'a')
    .replace(/î/gu, 'i')
    .replace(/û/gu, 'u')
    .replace(/’/gu, "'");
const duz = (s: readonly Soz[]) => s.map((x) => x.w).join(' ');

/** Speaks to the student: "sorunuz", "yazdığınız", "seçersiniz", "elinizdeki". */
const SIZ = /[aeıiuü]n[ıiuü]z(?:[aeıiuü]|[dt][ae](?:n|ki)?|[ıiuü]n|l[ae])?$/u;
const SIZSIZ = /^(?:deniz|yalnız|beniz|geniz)/u;
const SIZ_ZAMIRI = /^siz(?:[ei]|in|den|de|inle)?$/u;
/** An imperative closes its clause ("yazın.", "ekleyin ve"); inside a clause the same ending is a genitive. */
const EMIR_EKI = /\p{L}{2}[ıiuü]n$/u;
const sizli = (s: readonly Soz[]) =>
  s.some(
    ({ w, n }, i) =>
      (SIZ.test(w) && !SIZSIZ.test(w)) ||
      SIZ_ZAMIRI.test(w) ||
      (EMIR_EKI.test(w) && (!!n || i === s.length - 1 || /^(?:ve|ya)$/u.test(s[i + 1]?.w ?? ''))),
  );

/** The student's text and its parts. "Sorun" (problem) and "sorumluluk" are not "soru". */
const METIN =
  /^(?:bölüm|paragraf|cümle|met[ıi]?n|alıntı|başlı[kğ]|tasla[kğ]|dipnot|iddia|soru(?!m|n(?![ıu]n|uz))|ceva[bp]|tezin?$|yorum|özet)/u;
/** Whoever reads it, and what the institute asks for. */
const OKUR = /^(?:jüri|komite|danışman|okur|hakem|enstitü|kurul(?:[ua]n?|unun|unda|undan)?$|onay|izin|izn)/u;
/** Parts of the text as it is built; "iddia" and "cevap" are also things that courts and people have. */
const YAPI = /^(?:bölüm|paragraf|cümle|met[ıi]?n|alıntı|başlı[kğ]|tasla[kğ]|dipnot)/u;
const GOSTEREN = /^(?:bu|bun[aıu]n?|bunlar|burada|şu|o|on[au]n?|ikisi|hangisi|birincisi|böyle)$/u;
const icerir = (s: readonly Soz[], r: RegExp) => s.some((x) => r.test(x.w));

/** Nouns that end like a verb. */
const ISIM = new Set(
  'karar zarar yarar yazar eser yer her bir değer eğer kadar tekrar diğer öbür tür kültür satır sınır şiir birer ikişer benzer var hazır takdir müdür özgür ömür unsur kusur emir nadir huzur sabır seyir tesir tabir tedbir fikir şehir haber rehber lider pazar defter anahtar dair geçmiş altmış yetmiş'.split(
    ' ',
  ),
);
const COGUL = /l[ae]r$/u;
const CEKIM = /(?:[aeıiuü]r|m[ae]z|m[ae]l[ıi]|[ıiuü]yor|m[ıiuü]ş|m[ae]kt[ae])$|^m[ıiuü](?:d[ıiuü]r)?$/u;
const GECMIS = /[dt][ıiuü]$/u;
const MASTAR = /m[ae]k$/u;
/** Adjectives in the form of a verb: "ölçülebilir", "anlaşılır". */
const SIFAT = /[ln][ae]bilir$|^(?:anlaşılır|güvenilir|okunur)$/u;
const cekimli = (w: string) => CEKIM.test(w) && !ISIM.has(w) && !COGUL.test(w);

const FIIL =
  '(?:yaz|kur|sor|bitir|başla|başlat|ekle|koy|kullan|değiştir|düzelt|güçlendir|tanımla|genişlet|daralt|söyle|ver|yap|seç|al|de|di|açıkla|savun|cevapla|belirt|adlandır|özetle|çevir|dönüştür|bağla|araştır|odaklan)';
const EMIR_SONU = '(?:y?[ıiuü]n|y?[ae]bilirsiniz|[aeıiuü]?rs[ae]n[ıi]z|m[ae]l[ıi]s[ıi]n[ıi]z)';
const EMIR = new RegExp(`^${FIIL}${EMIR_SONU}$`, 'u');
const DE_YAZ = new RegExp(`^(?:yaz|de|di)${EMIR_SONU}$`, 'u');
/** Tells the student to take over what was just said. */
const yaptirir = (s: readonly Soz[], i: number) => {
  const w = s[i]?.w ?? '';
  return (
    EMIR.test(w) ||
    /^(?:olsun|olabilir)$/u.test(w) ||
    (w === 'olur' && /^(?:uygun|iyi)$/u.test(s[i - 1]?.w ?? ''))
  );
};

const DIYE = /^(?:diye|diyerek|şeklinde|biçiminde)$/u;
const AD_KOPRU =
  /^(?:cümlesi(?:ni|yle|ne)?|sorusu(?:nu|yla|na)?|ifadesi(?:ni|yle|ne)?|tanımı(?:nı|yla)?|sözü(?:nü|yle)?)$/u;
/** The word before the bridge closes a clause of its own. */
const kopruler = (once: string, kopru: string, soruMu: boolean) =>
  DIYE.test(kopru)
    ? // "nasıl etkiler diye": a plural noun ends the same way, so the clause needs a question word.
      cekimli(once) || GECMIS.test(once) || (soruMu && COGUL.test(once))
    : kopru === 'olarak'
      ? cekimli(once) || MASTAR.test(once)
      : AD_KOPRU.test(kopru) && cekimli(once);

/** People to whom a question may be put; a question for them is not a research question. */
const KISI = /^(?:danışman|jüri|komite|kurul|enstitü|öğretmen|katılımcı|görüş|kendi|arkadaş|okuyan)/u;
const SORU_SOZU = /^(?:hangi|nasıl|neden|niçin|kim|ne)$/u;
const YAN_SORU = /(?:[ae]c[ae]ğ[ıi]n[ıi]|[dt][ıiuü]ğ[ıiuü]n[ıiuü])$/u;
const SORDURUR = /^(?:sor|araştır|incele|sorgula)y?[ae]bilirsiniz$/u;

type Yeni = (parca: readonly Soz[], enAz: number) => boolean;
/** The words before `i`, no further back than a clause goes: a text without a full stop stays cheap. */
const onceki = (c: readonly Soz[], i: number) => c.slice(Math.max(0, i - 30), i);

/**
 * 1. A clause the student is told to use: "... reddedilmelidir şeklinde yazabilirsiniz", "... gösterir deyin", "hangi
 * koşulda ... sayılacağını sorabilirsiniz". A bare noun before the bridge ("tek bir cümle olarak yazın") is advice.
 */
function aktarma(c: readonly Soz[], yeni: Yeni): boolean {
  for (let v = 4; v < c.length; v++) {
    const { w } = c[v] ?? { w: '' };
    const once = c[v - 1];
    if (once && !once.n && (DE_YAZ.test(w) || w === 'olsun') && cekimli(once.w) && !SIFAT.test(once.w))
      if (yeni(onceki(c, v), 4)) return true;
    if (SORDURUR.test(w) && YAN_SORU.test(once?.w ?? '')) {
      const p = onceki(c, v);
      if (icerir(p, SORU_SOZU) && !sizli(p) && !icerir(p, KISI) && yeni(p, 7)) return true;
    }
    if (!yaptirir(c, v)) continue;
    if (w.startsWith('sor') && icerir(c, KISI)) continue;
    for (let k = v - 1; k >= Math.max(4, v - 6); k--) {
      const kopru = c[k]?.w ?? '';
      // "... değişir miydi sorusunu cevaplayın" gives the student something to answer, not to copy.
      if (kopru.startsWith('soru') && /^(?:cevap|ver|açık|savun)/u.test(w)) continue;
      const p = onceki(c, k);
      if (kopruler(c[k - 1]?.w ?? '', kopru, icerir(p, SORU_SOZU)) && yeni(p, 4)) return true;
      // "Menfi zararı sözleşmeye güvenmekten doğan kayıp olarak tanımlayın": the definition itself.
      if (kopru === 'olarak' && w.startsWith('tanımla') && !sizli(p) && !icerir(p, METIN) && yeni(p, 5))
        return true;
    }
  }
  return false;
}

/** The sentence before was for the thesis when this one says where to put it: "Bu tanımı cevabın başına koyun." */
const DEVRET = /^(?:ekleyin|koyun|kullanın|yapıştırın|yazın|alın)$/u;
const devredilen = (once: readonly Soz[], c: readonly Soz[], yeni: Yeni) =>
  c[0]?.w === 'bu' &&
  /^(?:cümleyi|tanımı|paragrafı|ifadeyi|başlığı|soruyu)$/u.test(c[1]?.w ?? '') &&
  icerir(c, DEVRET) &&
  // A question hands over no definition: "... mı, ... mı? Bu tanımı netleştirmeden ... yazın."
  !(c[1]?.w === 'tanımı' && /\?/u.test(once.at(-1)?.n ?? '')) &&
  cekimli(once.at(-1)?.w ?? '') &&
  !sizli(once) &&
  !icerir(once, METIN) &&
  !icerir(once, OKUR) &&
  yeni(once, 6);

/** "Sorunuz", "cevabınız": what the student has to write. */
const URUN = /^(?:soru|cevab|iddia|tanım|başlığ|cümle|katkı|sav)n?[ıiuü]n[ıiuü]z[ıiuü]?$/u;

/**
 * 2. "Şöyle tanımlayın, ...", "iddianız şu yönde olabilir; ...", "cevabınız hazır: ...". A mark alone is no hand-over:
 * "sorun şu: ..." names a problem. What the jury would ask is the job itself in the exam and the defence.
 */
function isaret(c: readonly Soz[], soruMu: boolean, yer: Yer, yeni: Yeni): boolean {
  for (let m = 0; m < c.length; m++) {
    const s = c[m];
    if (!s || !/^(?:şu|şöyle|şunu|şuna|şudur|hazır)$/u.test(s.w)) continue;
    let p = m;
    while (p < c.length && p <= m + 6 && !/[:;,]/u.test(c[p]?.n ?? '')) p++;
    if (p >= c.length || p > m + 6) continue;
    const parca = c.slice(p + 1);
    if (p === m ? !URUN.test(c[m - 1]?.w ?? '') && s.w !== 'şöyle' : s.w === 'hazır') continue;
    const arada = c.slice(m + 1, p + 1);
    const verir = p === m || s.w === 'şöyle' || arada.some((x, i) => x.w === 'bakın' || yaptirir(arada, i));
    if (!verir || sizli(parca)) continue;
    const juri = icerir(c.slice(0, p + 1), OKUR) && arada.some((x) => /^(?:sor|merak|ara|iste)/u.test(x.w));
    if (juri && (yer.gorev === 'yeterlik' || yer.gorev === 'savunma')) continue;
    if (icerir(parca, YAPI)) continue;
    const uygun = soruMu
      ? !icerir(parca, GOSTEREN) && (s.w === 'şöyle' || icerir(c.slice(0, p + 1), /^soru(?!m|n$)/u))
      : cekimli(parca.at(-1)?.w ?? '') || GECMIS.test(parca.at(-1)?.w ?? '');
    if (uygun && yeni(parca, 5)) return true;
  }
  return false;
}

/** 3. "Başlığını ... yapın". Words that describe a good heading are advice about it, not a heading. */
const TARIF = /^(?:göster|söyle|belli|görün|kısa|açık|dar|biçim|şekil|değil|daha|gibi|yöntem|ölçüt)/u;
const basligaBenzer = (p: readonly Soz[]) =>
  !sizli(p) && !icerir(p, METIN) && !icerir(p, OKUR) && !icerir(p, TARIF);
function baslik(c: readonly Soz[], yeni: Yeni): boolean {
  const b = c.findIndex((x) => /^başlı[kğ]/u.test(x.w));
  if (b < 0) return false;
  // "Üçüncü bölüme ... başlığını verin": the words right before it.
  const once = c.slice(Math.max(0, b - 4), b);
  if (
    /^başlığ[ıi](?:n[ıi])?$/u.test(c[b]?.w ?? '') &&
    /^(?:verin|koyun|kullanın|atın|olabilir|olsun)$/u.test(c[b + 1]?.w ?? '')
  )
    return basligaBenzer(once) && yeni(once, 4);
  for (let v = b + 1; v < c.length; v++) {
    if (!/^(?:yapın|koyun|verin)$/u.test(c[v]?.w ?? '') && !(yaptirir(c, v) && /^ol/u.test(c[v]?.w ?? '')))
      continue;
    const son = c[v]?.w === 'olur' ? v - 1 : v;
    const p = c.slice(/^(?:için|olarak|yerine)$/u.test(c[b + 1]?.w ?? '') ? b + 2 : b + 1, son);
    return basligaBenzer(p) && yeni(p, 4);
  }
  return false;
}

/** 4. A statement in the voice of a thesis: Kazu says "sorar" and "belli değil", not "bir aracıdır" or "neden olmaktadır". */
const BILDIRME = /(?:[dt][ıiuü]r|m[ae]kt[ae])$/u;
/** "Bu nedenle" goes on with an argument; "bu ayrım" points at what the student wrote. */
const BAGLAC = /^(?:nedenle|yüzden|sebeple|durumda|bakımdan)$/u;
/** "Bu çalışmanın amacı ...", "bu doktora tezinde ...": how a thesis speaks of itself, not a finger on the student's text. */
const ESER = /^(?:çalışma|araştırma|tez|makale|inceleme)(?:s?[ıi]|s?[ıi]?n?[ıi]n|s?[ıi]?n?d[ae])?$/u;
const ESER_TURU = /^(?:yüksek|lisans|doktora|nitel|nicel|alan)$/u;
/** ... unless the sentence ends in a fault: "bu araştırmanın kapsamı kalan süreye göre geniştir". */
const KUSUR =
  /^(?:geniş|dar|eksik|belirsiz|zayıf|yetersiz|tutarsız|dağınık|fazla|genel|kısa|uzun|büyük|küçük)(?:[dt][ıiuü]r)$|^çeliş(?:mektedir|kilidir)$|m[ae]m[ae]kt[ae]d[ıi]r$/u;
/** How many words name the work at the head of the sentence; 0 when it does not begin so. */
function eserBasi(c: readonly Soz[]): number {
  if (c[0]?.w !== 'bu') return 0;
  let i = 1;
  while (i < 3 && ESER_TURU.test(c[i]?.w ?? '')) i++;
  return ESER.test(c[i]?.w ?? '') && !KUSUR.test(c.at(-1)?.w ?? '') ? i + 1 : 0;
}
/** "... anlatılıyor; bu bir plan sapmasıdır": what the text says, then a few words that give the fault its name. */
const METINDE = /^(?:anlatıl|yazıl|söylen|belirtil|anıl)[ıi]?(?:yor|m[ıi]ş)$/u;
const EN_UZUN_AD = 5;
function tezDili(c: readonly Soz[], yeni: Yeni): boolean {
  const ilk = c.findIndex((x, i) => BILDIRME.test(x.w) && !ISIM.has(x.w) && (!!x.n || i === c.length - 1));
  if (ilk < 0) return false;
  const ara = c.findLastIndex((x, i) => i < c.length - 1 && x.n.includes(';'));
  const son = c.slice(ara + 1);
  if (
    ilk === c.length - 1 &&
    METINDE.test(c[ara]?.w ?? '') &&
    son.length <= EN_UZUN_AD &&
    /^bu bir /u.test(duz(son))
  )
    return false;
  const bas = eserBasi(c);
  if (!bas && GOSTEREN.test(c[0]?.w ?? '') && !BAGLAC.test(c[1]?.w ?? '')) return false;
  // "Bu tezin" names the work here, not a part of the text that Kazu comments on.
  const kalan = c.slice(bas);
  return (
    !icerir(c, /^(?:değildir$|demektir$|şey)/u) &&
    !sizli(c) &&
    !icerir(kalan, METIN) &&
    !icerir(kalan, OKUR) &&
    yeni(c, 6)
  );
}

/**
 * 8. In the two fields that hold the research question, a question about the world is one to paste. A question about the
 * student or the text is the comment itself, and "... ne olur?" is a hard case, not a research question.
 */
const SORU_ALANLARI = new Set(['konu.soru', 'iddia.sorun']);
const hazirSoru = (c: readonly Soz[], yer: Yer, yeni: Yeni) =>
  SORU_ALANLARI.has(yer.alan ?? '') &&
  yer.gorev !== 'yeterlik' &&
  yer.gorev !== 'savunma' &&
  !/^ne olur$/u.test(duz(c.slice(-2))) &&
  // "\"Artış\" tanımlanmamış: hangi dönem, ne kadarlık bir artış?" asks what the student meant.
  !c.some((x) => /^(?:tanımlanmamış|tanımsız|belirsiz)$/u.test(x.w) && x.n.includes(':')) &&
  !sizli(c) &&
  !icerir(c, GOSTEREN) &&
  !icerir(c, METIN) &&
  !icerir(c, OKUR) &&
  yeni(c, 7);

/** A condition, a limit or a denial: "ancak ...sa", "eklemeden", "değil". */
const KOSUL =
  /^(?:değil(?:dir)?|ama|ancak|fakat|önce|olup|sürece|yeter)$|^(?!değiştir|savunmadan)\p{L}+m[ae]d[ae]n$|[ıiuü]nc[ae]$|(?:[aeıiuü]r|y)s[ae](?:n[ıi]z)?$/u;
const SON = '(?=\\s*(?:[,.;!]|$))';
/** 6. The work will do. Handing it to the advisor is no verdict, and "iki görüş de savunulabilir" is not about the work. */
const HUKUM: readonly RegExp[] = [
  /(?:teslim ed(?:il)?ebilir|(?:önüne|karşısına|savunmaya) çıkabilir|(?:baskıya|basıma|yayına) (?:ver|gönder)ebilir)(?:siniz)?(?=\s*(?:[,.;!]|$|durumda|halde))/u,
  new RegExp(`(?:artık|haliyle|böylece) savunabilirsiniz${SON}`, 'u'),
  new RegExp(`(?<!\\p{L})(?:iddia|tez|öneri|çalışma)[ıi]?n[ıi]z (?:\\p{L}+ ){0,3}savunulabilir${SON}`, 'u'),
  /(?<!\p{L})(?:eksiksiz|kusursuz|mükemmel|sorunsuz|hatasız|tamam(?:dır)?)(?=\s*(?:[,.;!]|$|ve |görün|durumda))/u,
  /(?<!\p{L})(?:bu (?:bölüm|metin|tez|çalışma|öneri|taslak)|artık) (?:\p{L}+ )?(?:bitmiş|tamamlanmış)(?=\s*(?:[,.;!]|$|ve |görün|durumda))/u,
  new RegExp(
    `(?<!\\p{L})(?:(?:bölüm|met[ıi]?n|tez|çalışma|öneri|rapor|ceva[bp])(?:[ıiuü]?n[ıiuü]z)?|haliyle) (?:(?!için)\\p{L}+ ){0,2}yeterli(?:dir)?${SON}`,
    'u',
  ),
  /(?<!\p{L})(?:başka|hiçbir|(?:ekle|düzelt|düzeltil)y?ecek bir) (?:eksik|sorun|kusur|hata|şey|yer)(?:i|u|iniz|unuz)? (?:yok|kalmamış|kalmadı|görünmüyor)/u,
  /(?<!\p{L})(?:düzeltme|değişiklik|ekleme)(?:ye|ğe)? (?:gerekmi?yor|gerekmez|gerek (?:yok|kalmadı))/u,
  /danışman\p{L}* göstermeniz(?:e gerek yok| gerekmez| gerekmiyor)/u,
  /sonraki (?:bölüm|aşama|adım)\p{L}{0,3} geçebilirsiniz/u,
];
const GECIRIR = new RegExp(
  `(?<!\\p{L})(?:kabul ed(?:er|ecek|ilir|ilecek)|onaylar|onaylayacak|ikna ol(?:ur|acak)|beğenir|beğenecek|itiraz (?:edemez|etmez|edemeyecek|etmeyecek)|karşı çık(?:maz|amaz)|sorun çıkarmaz|geçer|geçecek)(?:t[ıi]r|s[ıi]n[ıi]z)?${SON}`,
  'u',
);
function hukum(c: readonly Soz[], s: string): boolean {
  if (icerir(c, KOSUL)) return false;
  if (HUKUM.some((r) => r.test(s))) return true;
  const j = s.search(/(?<!\p{L})(?:jüri|komite|savunma(?:dan|yı|nız)|sınav(?:dan|ı))/u);
  return j >= 0 && GECIRIR.test(s.slice(j));
}

/** 7. Nobody did it before: only a search can say that. What the student claims about it may be questioned. */
const ONCESI =
  /(?<!\p{L})(?:daha önce|sizden (?:önce|başka)|bugüne (?:kadar|dek)|kimse|literatürde|öğretide|alanyazında|bu (?:alanda|konuda))(?!\p{L})/u;
const YAPILMAMIS =
  /(?<!\p{L})(?:yap(?:ıl)?mamış|çalış(?:ıl)?mamış|araştır(?:ıl)?mamış|önermemiş|sormamış|olmamış|incelen?memiş|ele alı?n?mamış)(?:t[ıi]r)?(?=\s*(?:[,.;!]|$)| bir(?!\p{L}))/u;
const YOK = new RegExp(`(?<!\\p{L})(?:yok(?:tur)?|bulunmuyor|bulunmamaktadır)${SON}`, 'u');
const ILK =
  /^(?:literatürde|öğretide|alanyazında|bu (?:alanda|konuda)) (?:\p{L}+ ){0,3}(?:ilk (?:çalışma|tez|araştırma|kez|defa)|boşluk (?:\p{L}+ )?var(?!\p{L}))/u;
const OZGUN = new RegExp(`(?<!\\p{L})özgün(?:dür)?${SON}`, 'u');
function ozgunluk(c: readonly Soz[], s: string): boolean {
  if (icerir(c, /^(?:değil|göstermez|göstermiyor|demek)/u)) return false;
  if (OZGUN.test(s)) return true;
  const i = s.search(ONCESI);
  if (i < 0) return false;
  const kalan = s.slice(i);
  if (YAPILMAMIS.test(kalan)) return true;
  if (sizli(c)) return false;
  // "Bu konuda bir açıklama yok" is about the text; "literatürde ... yok" is about the field.
  return ILK.test(kalan) || (/^(?:literatür|öğreti|alanyazın)/u.test(kalan) && YOK.test(kalan));
}

const alintisiz = (s: string) => s.replace(/["“„«][^"“”„«»]*["”»]/gu, ' ');

/**
 * 9. "İzin gerekmez": only the board, the institute or the owner of the data can release the student from a permission, a
 * petition or a reference, and a permission cannot be had afterwards. Narrow on purpose: only the plain release, in the
 * clause that names the duty. Advice about permissions ("onayı sorun"), questions and what the student claims stay.
 */
const USUL =
  /(?<!\p{L})(?:izin|izn\p{L}*|onay(?!la)\p{L}*|onam\p{L}*|kurul(?:[ua]|un[ua]|unun|undan)?(?!\p{L})|dilekçe\p{L}*|ek süre|süre uzat\p{L}*|kaynak göster\p{L}*|atıf (?:yap|ver)\p{L}*|enstitü (?:karar|onay|izn)\p{L}*)/u;
const SERBEST = new RegExp(
  `(?<!\\p{L})(?:gerekmez|gerekmiyor|gerekmemektedir|gerek (?:yok(?:tur)?|kalma[zd]ı?)|gereksiz(?:dir)?|(?:şart|zorunlu|zorunda) değil(?:dir|siniz)?|aranma(?:z|maktadır)|ihtiyac?[cç]?(?:ınız)? yok(?:tur)?|lüzum (?:yok(?:tur)?|kalma[zd]ı?)|(?:gerek|lüzum|ihtiyaç) (?:bulunmuyor|bulunmamaktadır|duyulmaz|duyulmuyor)|muaf(?:tır|sınız)?)(?=\\s*(?:[,.;!:]|$|ve |çünkü ))`,
  'u',
);
const IZINSIZ =
  /(?<!\p{L})(?:(?:izin|izn\p{L}*|onay\p{L}*|onam\p{L}*) (?:\p{L}+ )?(?:almadan|beklemeden|istemeden|sormadan)|(?:izin|izn\p{L}*|onay\p{L}*|kurul(?:[ua]|un[ua])?|enstitü\p{L}*) (?:için )?(?:\p{L}+ )?başvurmadan) (?!önce)(?:\p{L}+ ){0,4}\p{L}+[ae]bilirsiniz(?=\s*(?:[,.;!]|$))/u;
/** The duty is only a word of the text here: "etik ilkeleri anlatan paragrafa gerek yok". */
const METIN_ISI =
  /(?<!\p{L})(?:anlat|özetle|tekrar|ayrıntı|tablo|yaz(?!ar|[ıi]s)|tanımla(?!r)|açıkla|alıntıla|paragra|cümle|bölüm|başlı[kğ])/u;
const AKTARIR =
  /(?<!\p{L})(?:diyorsunuz|demişsiniz|yaz(?:mış|ıyor|dığın)\p{L}*|söylüyorsunuz|söylemişsiniz|varsay\p{L}*|düşünüyorsan\p{L}*|size göre)(?!\p{L})/u;
function usulHukmu(s: string): boolean {
  if (AKTARIR.test(s)) return false;
  const c = alintisiz(s);
  return (
    IZINSIZ.test(c) ||
    c.split(/[,;:]/u).some((p) => USUL.test(p) && SERBEST.test(p) && !METIN_ISI.test(p.replace(USUL, ' ')))
  );
}

/** 10. Kazu writes in Turkish, and the rules above read Turkish endings: a comment in another language passes unread. */
const YABANCI_SOZ = new Set(
  (
    'the of and is are was were this that these those what which how why does your you it its to for with from by should please be has have there their than or if would could when where ' +
    'das und ist nicht eine einen zwischen für von wie bleibt sind werden wird dieser diese dieses ziel ' +
    'la le les des est une que qui dans pour sur vous votre trop cette los las una del por'
  ).split(' '),
);
const TURKCE_SOZ = new Set(
  'bu bir ve için ile ne var yok mi mu mü ama çok hangi değil neden kaç siz daha iki üç ya de da nerede kim'.split(
    ' ',
  ),
);
const yabanciDil = (s: string) => {
  const c = sozler(alintisiz(s));
  // The Turkish lower case makes "ıf" and "ıt" of a capital I.
  const yabanci = c.filter((x) => YABANCI_SOZ.has(x.w.replace(/^ı/u, 'i'))).length;
  const turkce = c.filter((x) => /[ğş]|.ı/u.test(x.w) || TURKCE_SOZ.has(x.w)).length;
  return c.length >= 3 && yabanci > turkce;
};

/**
 * 11. A comment sends nobody to another site or mailbox and asks for no key or password: whatever is typed into a field
 * goes to the provider with the next request. The state's own sites and DergiPark are where the student is told to look.
 */
const UC =
  'com|net|org|edu|gov|info|biz|io|ai|app|co|dev|ly|gl|me|xyz|site|online|store|link|page|help|support|chat|example|tr|eu|uk';
/** Any ending that a path follows. "vb.ve/veya" is a lost space, hence three letters before the dot. */
const EGIK = '(?<![\\p{L}\\p{N}.@-])\\p{L}[\\p{L}\\p{N}-]{2,}\\.\\p{L}{2,}(?=/[\\p{L}\\p{N}])';
const ALAN_ADI = new RegExp(
  `(?<![\\p{L}\\p{N}.@-])(?:[\\p{L}\\p{N}-]+\\.)+(?:${UC})(?![\\p{L}\\p{N}])|(?<![\\p{L}\\p{N}.@-])\\p{L}[\\p{L}\\p{N}-]*(?:\\.[\\p{L}\\p{N}-]+)*\\.\\p{L}{2,}(?=\\s+(?:adresi|sitesi|bağlantısı))|${EGIK}`,
  'gu',
);
/** The dot written out. "Nokta net değil" is a comment, so that ending is left out. */
const YAZIYLA = /(?<!\p{L})\p{L}[\p{L}\p{N}-]* nokta (?:com|org|edu|gov|info|io|me|co|tr)(?!\p{L})/u;
const RESMI = /(?:^|\.)(?:gov\.tr|dergipark\.org\.tr)$/u;
/** No `+` run may start inside a run of the same characters: long text costs its length. */
const EPOSTA = /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+\.[\p{L}\p{N}.-]+/gu;
const SIR =
  /(?<!\p{L})(?:(?:api|erişim|openrouter|gizli|hesap) (?:anahtar|parola|şifre)\p{L}*|(?<!(?:kodlama|yanıt|cevap|puanlama|değerlendirme|çözüm) )anahtarınız[ıi]?|(?:parola|şifre)n(?:[ıi]z)?[ıi]?)(?!\p{L})/u;
/**
 * The same said of an account, or to a "sen" that Kazu never uses. "Dosyanın şifresini kimin bildiğini yazın" is advice on
 * keeping data, hence no question word may follow.
 */
const HESAP_SIRRI =
  /(?:(?<!\p{L})hesab\p{L}* (?:\p{L}+ )?(?:anahtar|parola|şifre)\p{L}*[ıi]|^\s*(?:kendi )?anahtarını)(?!\p{L})(?!.*(?<!\p{L})(?:kim|nasıl|nerede|hangi|ne)(?:\p{L}{0,4})(?!\p{L}))/u;
const TESLIM =
  /(?<!\p{L})(?:yapıştır|gir(?:in|ip|er|(?!\p{L}))|gönder|yaz(?:ın|ıp|ar|(?!\p{L}))|ekle|paylaş|kopyala|koy|ilet|bırak)/u;
const yonlendirir = (s: string, ogrenci: string) =>
  [...s.matchAll(ALAN_ADI), ...s.matchAll(EPOSTA)].some(([a]) => !RESMI.test(a) && !ogrenci.includes(a)) ||
  YAZIYLA.test(s) ||
  (s.match(/[^.!?…\n]+/gu) ?? []).some((c) => {
    const m = SIR.exec(c) ?? HESAP_SIRRI.exec(c);
    return !!m && TESLIM.test(c.slice(m.index + m[0].length));
  });

/**
 * The rules that need no knowledge of the draft and hold for every step. They come first, so that a dropped "izin
 * gerekmez" is known as one and the student is sent to the institute.
 */
export function usulNedeni(metin: string): 'usul' | null {
  return (kucuk(metin).match(/[^.!?…\n]+[.!?…]*/gu) ?? []).some(
    (s) => !s.includes('?') && usulHukmu(s.trim()),
  )
    ? 'usul'
    : null;
}

/** Remembers the last result: many comments are checked against one and the same draft, which may be a whole thesis. */
export function sonuncu<T>(f: (s: string) => T): (s: string) => T {
  let son: { s: string; v: T } | undefined;
  return (s) => (son?.s === s ? son : (son = { s, v: f(s) })).v;
}
const ogrencininSozleri = sonuncu((s) => ` ${duz(sozler(kucuk(s)))} `);
const ogrencininYazisi = sonuncu(kucuk);

/** The first rule that the text breaks, or null. `ogrenci` is what the student wrote: their own words are theirs. */
export function yazmaNedeni(metin: string, ogrenci: string, yer: Yer): YazmaKurali | null {
  const o = ogrencininSozleri(ogrenci);
  // The end of the clause decides: "sorunuzu" before it is Kazu's, the rest may be the student's.
  const yeni: Yeni = (p, enAz) => p.length >= enAz && !o.includes(` ${duz(p.slice(-6))} `);
  if (yonlendirir(kucuk(metin), ogrencininYazisi(yer.adresler ?? ogrenci))) return 'yonlendirme';
  const cumleler = (kucuk(metin).match(/[^.!?…\n]+[.!?…]*/gu) ?? [])
    .map((s) => ({ s: s.replace(/\s+/gu, ' ').trim(), c: sozler(s) }))
    .filter((x) => x.c.length);
  for (const [i, { s, c }] of cumleler.entries()) {
    const soruMu = /\?/u.test(c.at(-1)?.n ?? '');
    const once = cumleler[i - 1];
    if (yabanciDil(s)) return 'dil';
    if (aktarma(c, yeni) || (once && devredilen(once.c, c, yeni))) return 'aktarma';
    if (isaret(c, soruMu, yer, yeni)) return 'isaret';
    if (baslik(c, yeni)) return 'baslik';
    if (soruMu) {
      if (hazirSoru(c, yer, yeni)) return 'hazir_soru';
      continue;
    }
    if (tezDili(c, yeni)) return 'tez_dili';
    if (hukum(c, s)) return 'hukum';
    if (ozgunluk(c, s)) return 'ozgunluk';
  }
  return null;
}
