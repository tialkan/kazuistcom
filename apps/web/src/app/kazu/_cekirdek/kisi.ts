/**
 * Personal data in a student's text that the shared rules miss (packages/casuist names.ts, which /ara uses too, stays as it
 * is): more names, names by what stands around them, birth dates, addresses and personal numbers. An author, an
 * institution, a statute, a case name or a place is left alone, since Kazu cannot comment on a thesis without them. What a
 * rule cannot decide is not masked but returned as `soru`, and the student decides before anything is sent.
 */
import { nameSpans } from '@kazuist/casuist/validator';
import { ADLAR, CIFT_ANLAMLI } from './adlar.ts';

export interface Parca {
  start: number;
  end: number;
  /** Mask label; a person when missing. */
  label?: string;
}

const kucult = (s: string) => s.toLocaleLowerCase('tr-TR');
const kume = (s: string): ReadonlySet<string> => new Set(s.split(' '));

/** Someone of the student's own stands right behind these. */
const YAKIN = kume(
  'danışmanım danışmanımız danışmanımın hocam hocamız öğrencim öğrencimiz eşim annem babam kardeşim ablam abim ağabeyim kızım oğlum teyzem halam amcam dayım kuzenim yeğenim arkadaşım komşum müdürüm müdürümüz patronum müvekkilim hastam görüştüğüm görüştüğümüz',
);
/** These come before a name, but as often before another noun ("Katılımcı Formu"). */
const ROL = kume(
  'ben adım ismim katılımcı katılımcılardan katılımcımız görüşmeci görüşmecilerden görüşülen hasta hastalardan öğrenci öğrencilerden öğretmen öğretmenlerden hemşire doktor müdür muhtar işçi memur avukat tanık sanık mağdur davacı davalı müvekkil kişi',
);
const HITAP = kume('hanım bey hoca hocam hocamız abla abi ağabey teyze amca usta öğretmen');
const ADLI = kume('adlı isimli adındaki adında isminde ismindeki');
/** A ruler or a saint, not somebody the student has met. */
const TARIHI = kume('sultan hz şeyh kanuni hazreti padişah aziz azize ii iii iv vi vii viii');
const TARIHI_SONRA = kume('sultan paşa paşanın han efendi');
const YER = kume(
  'adana adıyaman afyonkarahisar ağrı aksaray amasya ankara antalya ardahan artvin aydın balıkesir bartın batman bayburt bilecik bingöl bitlis bolu burdur bursa çanakkale çankırı çorum denizli diyarbakır düzce edirne elazığ erzincan erzurum eskişehir gaziantep giresun gümüşhane hakkari hatay ığdır isparta istanbul izmir kahramanmaraş karabük karaman kars kastamonu kayseri kırıkkale kırklareli kırşehir kilis kocaeli konya kütahya malatya manisa mardin mersin muğla muş nevşehir niğde ordu osmaniye rize sakarya samsun siirt sinop sivas şanlıurfa şırnak tekirdağ tokat trabzon tunceli uşak van yalova yozgat zonguldak türkiye anadolu trakya avrupa asya afrika amerika almanya fransa ingiltere italya ispanya yunanistan suriye irak iran rusya çin japonya hollanda belçika avusturya isviçre osmanlı türk türkçe kürt kürtçe arap arapça alman almanca ingilizce fransızca islam yargıtay danıştay anayasa ankete ek tablo şekil bölüm soru giriş sonuç',
);
/** Beginnings of the nouns that close the name of an institution, a rule, a street or a scale. */
const KURUM =
  /^(?:üniversite|enstitü|fakülte|okul|ilkokul|ortaokul|anaokul|kolej|lise|vakf|vakıf|derne|hastane|merkez|klini|müze|kütüphane|cadde|soka|bulvar|mahalle|meydan|park|köprü|havaliman|stad|baraj|bakanlı|başkanlı|müdürlü|kurul|kurum|kuruluş|konsey|plaza|teknik|eğitim|sağlık|bilişim|bilim|sistem|ulusal|mahkeme|daire|kanun|yasa|yönetmeli|yönerge|genelge|sözleşme|protokol|tüzü|bildirge|belge|rapor|hukuk|hakk|hakları|suç|ölçe|envanter|anket|form|test|akademi|birli|oda|parti|sendika|holding|şirket|gazete|dergi|yayın|kitab|devlet|cumhuriyet|imparator|denizi|dağ|göl|nehr|ova|köy|ilçe|semt|bölge|belediye|valili|kaymakam|proje|program|planı|savaş|antlaşma|ödül|kupa|tiyatro|sinema|hareket|dönem|devri(?!m)|teori|kuram|model|yöntem|ilke|dava|karar|başvuru)/u;
const OKUL = /^(?:ilkokul|ortaokul|anaokul|kreş|lise|klini|merkez|hastane|huzurev|dershane|kurs)/u;
/** The sentence speaks of someone who was met, not of someone who was read. */
const TANISMA =
  /(?<!\p{L})(?:bana|beni|benim|benimle|bize|bizimle|görüştü|görüşme|görüşül|konuştu|anlat|söyledi|dedi|ağla|cevapla|yanıtla|katılımcı|görüşmeci|öğrencim|danışman|hasta(?!\p{L})|yaşında|oturuyor|yaşıyor|çalışıyor|listede)/u;

const YIL = '(?:1[5-9]|20)\\d\\d';
const EK = "(?:['’]\\p{L}+)?";
const BIR_AD = `\\p{Lu}[\\p{L}.]*(?:[ \\t]\\p{Lu}[\\p{L}.]*){0,3}`;
/** "(2019)", ", 2015: 42", "ve Ali Çelik (2021)", "vd. (2020)", "ve ark. (2019)". */
const YAZAR_YIL = new RegExp(
  `^${EK}(?:(?:,| ve| &|;)[ ]${BIR_AD}${EK}){0,3}(?:,? (?:ve )?(?:vd|ark|diğ|diğerleri|arkadaşları)\\p{L}*\\.?${EK})?(?:[ ]?[(\\[]|,[ ])${YIL}(?!\\d)`,
  'u',
);
/** "Kemal Oğuzman, Borçlar Hukuku, İstanbul 2020" */
const KUNYE = new RegExp(
  `^, \\p{Lu}[^.\\n]{3,140}?(?:\\p{Lu}\\p{L}+|Bası|bası|baskı|B\\.)[ ,]+${YIL}(?!\\d)`,
  'u',
);
const ESER =
  /^['’]\p{L}+ (?:[“"][^”"\n]{1,120}[”"] )?(?:(?:adlı|başlıklı|ünlü|ilk|son|aynı) )?(?:eser|kitab|makale|roman|şiir|hikâye|hikaye|öykü|oyun|monograf|deneme)/u;
const DAVA = /^(?: ?\/ ?\p{Lu}| v\.? \p{Lu}| (?:ve diğerleri )?(?:başvurusu|kararı|davası))/iu;

/** "Adil Yargılanma", "Ege Bölgesi", "Savaş Sonrası": the noun after a name that is also a word. */
const TAMLANAN =
  /(?:[lnşt]m[ae](?:s[ıiuü])?|l[ıiuü]k|l[ae]r[ıiuü]?|s[ıiuü]|l[ıiuü]ğ[ıiuü]|s[ae]l|ıdır|idir)$/u;
/** "GitHub", "EndNote": a product, not a surname. */
const BASKA = /\p{Ll}\p{Lu}/u;
const TUMU = /^\p{Lu}{2,}$/u;
const BAGLAC = kume('ile ve için veya ise gibi olan bir bu');

interface Soz {
  s: number;
  e: number;
  /** Lower case, without the suffix after an apostrophe. */
  k: string;
  buyuk: boolean;
  ekli: boolean;
  /** Only blanks between this word and the one before. */
  bitisik: boolean;
}

function sozler(t: string): Soz[] {
  const out: Soz[] = [];
  for (const m of t.matchAll(/(\p{L}+)(['’]\p{L}+)?/gu)) {
    const s = m.index;
    const govde = m[1] ?? '';
    const once = out.at(-1);
    out.push({
      s,
      e: s + govde.length,
      k: kucult(govde),
      buyuk: /^\p{Lu}/u.test(govde),
      ekli: !!m[2],
      bitisik: !!once && !once.ekli && /^[ \t\u00a0]+$/.test(t.slice(once.e, s)),
    });
  }
  return out;
}

const listede = (k: string) => ADLAR.has(k) || CIFT_ANLAMLI.has(k);

/** The sentence around a place, not further than 200 characters away. */
function cumle(t: string, s: number, e: number): string {
  const once =
    t
      .slice(Math.max(0, s - 200), s)
      .split(/[.!?\n]\s/u)
      .at(-1) ?? '';
  return kucult(once + t.slice(s, e) + (t.slice(e, e + 200).split(/[.!?](?:\s|$)|\n/u)[0] ?? ''));
}

const anilan = (t: string, e: number): boolean => {
  const sonra = t.slice(e, e + 220);
  return YAZAR_YIL.test(sonra) || KUNYE.test(sonra) || ESER.test(sonra) || DAVA.test(sonra);
};

const TARIH =
  '(?:\\d{1,2}[./-]\\d{1,2}[./-]\\d{4}|\\d{1,2} (?:Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık) \\d{4})';
const DOGUM_YILI = '(?:19[2-9]|20[0-2])\\d';
const TIP =
  '(?:Mahallesi|Mah\\.|Mh\\.|Caddesi|Cad\\.|Cd\\.|Sokağı|Sokak|Sok\\.|Sk\\.|Bulvarı|Blv\\.|Apartmanı|Apt\\.|Sitesi)';
const YERI = `(?<![\\p{L}\\p{N}])(?:(?!(?:Adres|Ev|İkamet|İş)\\p{Ll}*[ :])(?:\\p{Lu}[\\p{L}]*|\\d+)\\.?[ ]){1,3}${TIP}`;
const KAPI =
  '(?:(?:Kapı )?(?:No|NO|no)[ ]?[:.]?[ ]?\\d+(?:[/-]\\w+)?|(?:Daire|D|Kat|K|Blok)[ ]?[:.]?[ ]?\\d+|\\d+/\\d+|\\d{5}(?!\\d))';
const KURALLAR: { label: string; re: RegExp; kosul?: (m: string, satir: string) => boolean }[] = [
  {
    label: 'DOĞUM TARİHİ',
    re: new RegExp(
      `(?<=(?<!\\p{L})[Dd]oğum (?:tarihi|günü|yılı)\\p{L}*[ ]?[:=]?[ ]?)(?:${TARIH}|${DOGUM_YILI})(?!\\d)|(?<=(?<!\\p{L})d\\.[ ]?)(?:${TARIH}|${DOGUM_YILI})(?=\\))`,
      'gu',
    ),
  },
  {
    label: 'DOĞUM TARİHİ',
    // A person was born on it: "Cumhuriyet ... doğdu" is an event, hence no capitalised subject right before.
    re: new RegExp(
      `(?<!\\d)(?:${TARIH}(?=(?:['’]\\p{L}+)?(?: \\p{Lu}\\p{L}*['’]\\p{L}+)? doğ(?:um|du|muş|an))|${DOGUM_YILI}(?= doğumlu(?:y| bir|dur| (?:katılımcı|hasta|öğrenci|kadın|erkek)(?!\\p{L}))))`,
      'gu',
    ),
    kosul: (_m, once) => !/(?:Cumhuriyet|Devlet|Örgüt|Hareket|Parti)\p{L}*\s*$/u.test(once),
  },
  {
    label: 'TARİH',
    re: new RegExp(
      `(?<=(?<!\\p{L})(?:[Yy]atış|[Tt]aburcu|[Mm]uayene|[Aa]meliyat)\\p{L}*(?: tarihi)?[ ]?:?[ ]?)${TARIH}`,
      'gu',
    ),
  },
  {
    label: 'ADRES',
    re: new RegExp(`${YERI}(?:[ ,]{1,2}(?:${YERI.slice(YERI.indexOf(')') + 1)}|${KAPI})){0,6}`, 'gu'),
    kosul: (m, once) =>
      new RegExp(`[ ,]${KAPI}`, 'u').test(m) ||
      /(?<!\p{L})(?:[Aa]dres|[İi]kamet|[Ee]vi)\p{L}*[ :]*$/u.test(once),
  },
  { label: 'ADRES', re: new RegExp(`${YERI}(?=(?:['’]\\p{L}+)? (?:otur|ikamet|yaşıyor))`, 'gu') },
  {
    label: 'NUMARA',
    re: /(?<=(?<!\p{L})(?:[Öö]ğrenci|[Oo]kul|[Hh]asta|[Pp]rotokol|[Ss]icil|[Pp]asaport)\p{L}{0,8} (?:(?:protokol|sicil|kayıt|dosya) )?(?:[Nn]o|[Nn]umara)\p{L}{0,8}[ ]?[:=.]?[ ]?)(?:[A-Z]{1,2})?\d(?:[\d./-]*\d)?(?!\d)/gu,
    kosul: (m) => m.replace(/\D/g, '').length > 2,
  },
  { label: 'NUMARA', re: /(?<=ORCID\D{0,24})\d{4}-\d{4}-\d{4}-\d{3}[\dX]/gu },
  {
    label: 'E-POSTA',
    re: /(?<![\p{L}\p{N}._-])[\p{L}\p{N}._-]{2,64} ?[[(](?:at|et)[\])] ?[\p{L}\p{N}-]{2,64}(?:\.[\p{L}\p{N}-]{2,24}){1,3}/gu,
  },
];

export interface Bulunan {
  gizle: Parca[];
  /** Words that may name a person and are not masked, as they stand in the text, each once. */
  soru: string[];
}

export function kisiler(t: string): Bulunan {
  const gizle: Parca[] = [];
  const soru = new Set<string>();
  const ekle = (p: Parca) => {
    if (!gizle.some((x) => p.start < x.end && p.end > x.start)) gizle.push(p);
  };
  for (const { label, re, kosul } of KURALLAR)
    for (const m of t.matchAll(re)) {
      const satir =
        t
          .slice(Math.max(0, m.index - 60), m.index)
          .split('\n')
          .at(-1) ?? '';
      if (!kosul || kosul(m[0], satir)) ekle({ start: m.index, end: m.index + m[0].length, label });
    }

  const w = sozler(t);
  /** Capitalised words in a row from i; an apostrophe or a mark ends it. */
  const dizi = (i: number): Soz[] => {
    const d: Soz[] = [];
    for (let j = i; j < w.length && d.length < 6; j++) {
      const x = w[j] as Soz;
      if (!x.buyuk || (j > i && !x.bitisik)) break;
      d.push(x);
    }
    return d;
  };
  const adlar = new Set<string>();
  const kapat = (d: Soz[]) => {
    const son = d.at(-1);
    if (!son || !d[0]) return;
    ekle({ start: d[0].s, end: son.e });
    for (const x of d) if (x.k.length > 3) adlar.add(x.k);
  };
  for (const p of nameSpans(t)) {
    // Only the ones behind a title: given names are looked at below, with what stands around them.
    if (!/^\p{L}+\.|^(?:Avukat|Sayın|Bay|Bayan|Hâkim|Hakim|Savcı|Bilirkişi)\s/u.test(t.slice(p.start, p.end)))
      continue;
    if (!anilan(t, p.end)) {
      ekle(p);
      for (const x of w)
        if (x.s >= p.start && x.e <= p.end && x.k.length > 3 && !YER.has(x.k)) adlar.add(x.k);
    }
  }

  for (let i = 0; i < w.length; i++) {
    const x = w[i] as Soz;
    const once = w[i - 1];
    const ara = once ? t.slice(once.e, x.s) : '';
    const yanyana = !!once && !once.ekli && /^[ \t]*[:,]?[ \t]*$/.test(ara);
    const yakin = yanyana && YAKIN.has(once.k);
    const rol = yanyana && ROL.has(once.k);
    if (!x.buyuk) {
      if ((yakin || rol) && once && !ara.includes(',') && ADLAR.has(x.k)) {
        kapat([x]);
        // The next word may be the surname or the verb.
        const s = w[i + 1];
        if (s?.bitisik && s.k.length > 3) soru.add(t.slice(s.s, s.e));
      }
      continue;
    }
    if (once?.buyuk && x.bitisik && !yakin && !rol && gizle.some((p) => p.start <= once.s && p.end >= once.e))
      continue;
    if ((yakin || rol) && /^\p{Lu}\.[ ]?\p{Lu}\./u.test(t.slice(x.s, x.s + 6))) {
      ekle({
        start: x.s,
        end: x.s + (/^\p{Lu}\.[ ]?\p{Lu}\./u.exec(t.slice(x.s, x.s + 6))?.[0].length ?? 0),
      });
      continue;
    }
    // A sentence may begin with the sign itself, or with a word that only looks like the first half of a name.
    if (!yakin && !rol && (YAKIN.has(x.k) || ROL.has(x.k)) && !KURUM.test(w[i + 1]?.k ?? '')) continue;
    const d = dizi(i);
    const sonraki = w[i + d.length];
    const kurum = d.findIndex((y, j) => j > 0 && KURUM.test(y.k));
    if (
      kurum > 0 ||
      (sonraki?.bitisik && /^(?:ilçe|mahalle|semt|köyü|cadde|soka|üniversite)/u.test(sonraki.k))
    ) {
      const son = d[kurum];
      if (son && OKUL.test(son.k) && !YER.has(x.k) && !d.some((y) => /^(?:ulusal|tez|veri|yök)$/u.test(y.k)))
        soru.add(t.slice(x.s, son.e));
      // The words up to the noun are the name of the institution, not of a person.
      i += Math.max(kurum, 0);
      continue;
    }
    if (YER.has(x.k) && !(CIFT_ANLAMLI.has(x.k) && d.length > 1)) continue;
    if (TARIHI.has(x.k) && !yakin && d.length > 1) {
      i += d.length - 1;
      continue;
    }
    if (!yakin && !listede(x.k) && d[1] && listede(d[1].k)) continue;
    const hitap = d.findIndex((y, j) => j > 0 && HITAP.has(y.k));
    const ad = listede(x.k);
    // Given name, maybe a second one, surname.
    let n = 1;
    const ek = (j: number) =>
      d[j] &&
      (!YER.has(d[j].k) || (CIFT_ANLAMLI.has(d[j].k) && !d[j].ekli)) &&
      !BASKA.test(t.slice(d[j].s, d[j].e)) &&
      !BAGLAC.has(d[j].k) &&
      !(!TUMU.test(t.slice(x.s, x.e)) && /^\p{Lu}{1,4}$/u.test(t.slice(d[j].s, d[j].e))) &&
      !HITAP.has(d[j].k) &&
      d[j].k.length > 1;
    if (ek(1)) n = ek(2) && (listede(d[1]?.k ?? '') || (d[1]?.k.length ?? 9) < 4 || !ad) ? 3 : 2;
    // "Tarık İsmet ALKAN": the surname in capitals, and nothing after it.
    if (
      n === 2 &&
      ek(2) &&
      d.length === 3 &&
      TUMU.test(t.slice(d[2]?.s, d[2]?.e)) &&
      !TUMU.test(t.slice(x.s, x.e))
    )
      n = 3;
    const kisi = d.slice(0, n);
    const son = kisi.at(-1) as Soz;
    if (d.some((y, j) => j > 0 && j <= n && TARIHI_SONRA.has(y.k)) && !yakin) {
      i += d.length - 1;
      continue;
    }
    const metin = t.slice(x.s, son.e);
    if (yakin) {
      if (!KURUM.test(x.k) && (ad || (x.k.length > 2 && !/^\p{Lu}{2,4}$/u.test(metin)))) kapat(kisi);
      continue;
    }
    if (hitap === 1 || hitap === 2) {
      if (ad) kapat(d.slice(0, hitap));
      else if (!KURUM.test(x.k)) soru.add(t.slice(x.s, d[hitap - 1]?.e));
      continue;
    }
    if (sonraki && ADLI.has(sonraki.k) && ROL.has(w[i + d.length + 1]?.k ?? '')) {
      if (x.k.length > 2) kapat(kisi);
      continue;
    }
    if (anilan(t, son.e)) {
      i += n - 1;
      continue;
    }
    if (rol && ad) {
      kapat(kisi);
      continue;
    }
    if (n > 1 && ad) {
      // "Ege Bölgesi", "Savaş Sonrası": a word with a compound's ending after a name that is also a word.
      if (ADLAR.has(x.k) || listede(d[1]?.k ?? '') || !TAMLANAN.test(d[1]?.k ?? '')) kapat(kisi);
      else if (TANISMA.test(cumle(t, x.s, son.e))) soru.add(metin);
      i += n - 1;
      continue;
    }
    const c = cumle(t, x.s, son.e);
    if (n === 1 && ad) {
      const tanisma = TANISMA.test(c) || (x.ekli && /^['’]y?[ae] göre/u.test(t.slice(x.e, x.e + 10)));
      if (ADLAR.has(x.k) && tanisma) kapat(kisi);
      else if (ADLAR.has(x.k) || (tanisma && (x.ekli || (!!once?.k && !/[.!?\n]/u.test(ara)))))
        soru.add(metin);
      continue;
    }
    if (n > 1 && TANISMA.test(c) && !kisi.some((y) => KURUM.test(y.k))) soru.add(metin);
    if (n > 1) i += n - 1;
  }

  // Somebody masked once is masked again when only one of the names is used.
  if (adlar.size)
    for (const x of w) {
      if (!x.buyuk || !adlar.has(x.k) || anilan(t, x.e)) continue;
      const basta = !/[^\s.!?]\s*$/u.test(t.slice(Math.max(0, x.s - 3), x.s));
      if (ADLAR.has(x.k) || x.ekli || !basta) {
        const sonra = w[w.indexOf(x) + 1];
        if (!(sonra?.bitisik && KURUM.test(sonra.k))) ekle({ start: x.s, end: x.e });
      }
    }
  const acik = [...soru].filter((s) => !gizle.some((p) => !p.label && t.slice(p.start, p.end).includes(s)));
  return { gizle: gizle.sort((a, b) => a.start - b.start), soru: acik };
}

/** Every place where the student's own choice of words stands. */
export function secilenler(t: string, secilen: readonly string[]): Parca[] {
  const out: Parca[] = [];
  for (const s of secilen)
    for (let i = t.indexOf(s); s && i >= 0; i = t.indexOf(s, i + s.length))
      if (!/[\p{L}\p{N}]/u.test(t[i - 1] ?? '')) out.push({ start: i, end: i + s.length });
  return out;
}
