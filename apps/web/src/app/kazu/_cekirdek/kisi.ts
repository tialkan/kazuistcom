/**
 * Personal data in a student's text that the shared rules (packages/casuist names.ts and packages/ai-gateway pii.ts, which
 * /ara uses too) miss, for Kazu only: more names, names by what stands around them, birth dates, addresses and personal
 * numbers. An author, an institution, a statute, a case name or a place is left alone, since Kazu cannot comment on a
 * thesis without them. What a rule cannot decide is not masked but returned as `soru`, and the student decides before
 * anything is sent.
 */
import { nameSpans } from '@kazuist/casuist/validator';
import { ADLAR, CIFT_ANLAMLI, SOYADI_DA } from './adlar.ts';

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
/** The short ones also begin surnames ("Dağdelen"), so only an ending may follow them. */
const KISA_KURUM = /^(?:dağ|göl|ova|köy|oda|park|suç|form|test|semt|dava|karar|ilke|plan)/u;
const OKUL = /^(?:ilkokul|ortaokul|anaokul|kreş|lise|klini|merkez|hastane|huzurev|dershane|kurs)/u;
/** Words of the sentence, not of a name; when the student marks one along with a name, only the name is looked for. */
const SIRADAN = kume(
  'ben sen o biz siz onlar bana sana ona bize size onlara beni seni onu bizi sizi onları benim senin onun bizim sizin onların bu şu bunu bunun buna şunu burada orada şimdi sonra önce ardından ayrıca ancak fakat ama çünkü böylece yine hem ya da de ki ne nasıl neden hangi kim daha en çok az her hiç bazı birçok bütün tüm bir iki üç dört beş altı yedi sekiz dokuz on ilk son ikinci üçüncü diğer öbür başka yalnız sadece belki artık bugün dün yarın sabah akşam geçen gelen özel genel yeni eski büyük küçük ile ve veya ise için gibi kadar göre olan sayın bay bayan prof dr doç yrd arş gör öğr uzm av',
);
const KURUM_SOZU =
  /^(?:üniversite|enstitü|fakülte|(?:ilk|orta|ana)?okul|lise|kreş|kolej|hastane|merkez|klini[kğ]|kurs|dershane|vak[ıf]f?|derne[kğ]|müze|mahalle|sokak|cadde|şirket|holding|belediye)(?:ler|lar)?(?:s?[ıiuü])?(?:n?[dt][ae]n?|n?[ıiuü]n|n?[yae])?$/u;
/** The sentence speaks of someone who was met, not of someone who was read. */
const TANISMA =
  /(?<!\p{L})(?:bana|beni|benim|benimle|bize|bizimle|görüştü|görüşme|görüşül|konuştu|anlat|söyledi|dedi|ağla|cevapla|yanıtla|katılımcı|görüşmeci|öğrencim|danışman|hasta(?!\p{L})|yaşında|oturuyor|yaşıyor|çalışıyor|listede)/u;

const YIL = '(?:1[5-9]|20)\\d\\d';
const EK = "(?:['’]\\p{L}+)?";
const BIR_AD = `\\p{Lu}[\\p{L}.]*(?:[ \\t]\\p{Lu}[\\p{L}.]*){0,3}`;
/** "(2019)", ", 2015: 42", "ve Ali Çelik (2021)", "vd. (2020)", "ve ark. (2019)". */
const YAZAR_YIL = new RegExp(
  `^${EK}(?:(?:,| ve| &|;)[ ]${BIR_AD}${EK}){0,3}(?:,? (?:ve )?(?:vd|ark|diğ|diğerleri|arkadaşları)\\p{L}*\\.?${EK})?(?:[ ]?[(\\[]|,[ ])${YIL}(?!\\d|['’]\\p{L}| (?:yıl|sene|doğum|yaz|kış|bahar))`,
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
/** A judgement of a court, by its slash or its "v.": a single given name may stand there. */
const TARAF = /^(?: ?\/ ?\p{Lu}| v\.? \p{Lu})/u;
/** The sentence tells the life of a person: no author is spoken of so, even with a year behind the name. */
const OZEL_HAYAT =
  /(?<!\p{L})(?:bana (?!göre)|bize (?!göre)|beni |benimle|bizimle|evinde|evimde|eşi(?!t)|kocası|karısı|yaşında|doğumlu|boşan|ağla|taburcu|görüştüğüm|konuştuğum)/u;
const BAGLAC = kume('ile ve için veya ise gibi olan bir bu');

/**
 * A surname that stands alone and is on no list ("tek"): only what stands around it can tell. A reader speaks of an author
 * in the present ("savunur"); these say that somebody was met, or tell a life.
 */
const TEMAS =
  /(?<!\p{L})(?:bana(?! göre)|beni(?!m)|benimle|bize(?! göre)|bizi(?!m)|bizimle|yanımda|kendisi(?:yle|ne)?|(?:görüştü|konuştu|buluştu|tanıştı)[mk]|yaşında(?:y[dk]\p{L}+|dır)?|emekli|telefonda|numarası|(?:söyle|anlat|cevapla|yanıtla|konuş|sor|ağla|sus|iste|getir|ver|çiz|reddet|kabul et)(?:m[ae])?[dt][ıiuü])(?!\p{L})/u;
/** What only a person can be said to have done together with the student: "... ile görüştüm", "... bana verdi". */
const KISIYE =
  /^(?: (?:ile|bana|beni|benimle|bize|bizi|bizimle|dedi)(?!\p{L})|['’]y?l[ae] |['’]n?[ıiuü]n (?:oğlu|kızı|eşi|karısı|kocası|annesi|babası|kardeşi|evi)(?!\p{L}))/u;
/** Endings and halves that surnames are made of; enough at the start of a sentence, where every word is a capital. */
const SOYADI =
  /(?:o[gğ]l[ıu]|gil|soy|kan|türk|taş|alp|tekin|demir|kaya|dağ|tepe|bay|baş|ba[şs]ı|kıran|toprak|yol|yolcu|han|er|ay|gül|baz|öz|sel|gün|yurt|bulut|köse|[ck][ıiuü]|l[ıiuü])$/u;
/** Capitals that name no person: peoples, days, months, and what a questionnaire or a school is made of. */
const ADSIZ = kume(
  'pazartesi salı çarşamba perşembe cuma cumartesi pazar ocak şubat mart nisan mayıs haziran temmuz ağustos eylül ekim kasım aralık ramazan kurban nevruz alevi sünni laz çerkes ermeni rum roman boşnak müslüman hristiyan yahudi gürcü zaza yörük balkan kafkas akdeniz karadeniz ege marmara cumhuriyet kurtuluş allah tanrı google excel word zoom twitter ınstagram facebook youtube whatsapp likert cronbach bonferroni pearson spearman kürtler türkler araplar kadın erkek çocuk genç yaşlı kiracı müşteri çalışan uzman yönetici başkan patron esnaf çiftçi köylü komşu akraba anne baba kardeş nine dede eş kızı oğlu aile herkes kimse birisi biri hepsi çoğu kendisi kendileri mahkeme kurul kanun daire',
);
/** An inflected common word: "Görüşmeler", "Kahvede", "Anlatırken"; after a name these take an apostrophe. */
const CEKIMLI =
  /(?:[dt][ae]n?|[dt][ae]k[ıi]|l[ae]r[ıi]?(?:n?[dt][ae]n?|m[ıi]z?|yl[ae]|n[ıi]n?|n[ae]|[ae])?|k[ea]n|[ae]r[ae]k|[ıiuü]nc[ae]|[ıiuü]p|m[ae][ks]?|m[ae]s[ıi]|s[ıiuü]n[ıiuü]|n[ıiuü]z|[ıiuü]m[ıiuü]z?)$/u;
/** The noun of a compound: "... kıyısı", "... depremi", "... ayında"; the word before it is a place or a time. */
const BILESIK = /^\p{L}{3,}(?:s[ıiuü]|[ıiuü])(?:n[ıiuü]n?|n[dt][ae](?:n|ki)?|n[ae]|yl[ae])?$/u;
/** Not such a noun: a verb, an object ("soruyu") or a short word that only ends alike. */
const BILESIK_DEGIL =
  /(?:[dt][ıiuü]|m[ıiuü]ş|yor|[aeıioöuü]y[ıiuü])$|^(?:b[ei]n?z?i|onu|şunu|bunu|aynı|yeni|eski|şimdi|kendi|iki|yedi|altı|adlı|ünlü|yaşlı)$/u;
const COGUL = /l[ae]r(?:[ıi]?n?[dt][ae]n?|[ıi]n?)?$/u;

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
  for (const m of t.matchAll(/(\p{L}[\p{L}\p{M}]*)(['’]\p{L}+)?/gu)) {
    const s = m.index;
    const govde = m[1] ?? '';
    const once = out.at(-1);
    out.push({
      s,
      e: s + govde.length,
      k: kucult(govde.normalize('NFC')),
      buyuk: /^\p{Lu}/u.test(govde),
      ekli: !!m[2],
      bitisik: !!once && !once.ekli && /^[ \t\u00a0]+$/.test(t.slice(once.e, s)),
    });
  }
  return out;
}

/** Case endings and possessives that may follow a name without an apostrophe. */
const EKLER =
  /^(?:l[ae]r)?(?:[ıiuü]?m(?:[ıiuü]z)?|[ıiuü]?n[ıiuü]z|s?[ıiuü])?(?:n?[dt][ae](?:n|k[ıi]\p{L}{0,4})?|n?[ıiuü]n|[yn]?[ıiuüae]|y?l[ae]|c[ae])?$/u;
const kurumMu = (k: string) => {
  const kisa = KISA_KURUM.exec(k)?.[0];
  return kisa ? EKLER.test(k.slice(kisa.length)) : KURUM.test(k);
};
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
  /** In reading order; they may overlap, and the scrubber hides overlapping ones as one. */
  gizle: Parca[];
  /** Words that may name a person and are not masked, as they stand in the text, each once. */
  soru: string[];
}
/** One text, looked at by itself. */
interface Bakis {
  t: string;
  w: Soz[];
  gizle: Parca[];
  soru: Parca[];
  /** Words of the names that were masked, in lower case. */
  adlar: Set<string>;
}

/** Which places of a text are hidden; a list of spans would be read again for every word of a long text. */
const ortu = (t: string, parcalar: readonly Parca[] = []) => {
  const yer = new Uint8Array(t.length);
  const ekle = (p: Parca) => void yer.fill(1, p.start, p.end);
  parcalar.forEach(ekle);
  return { ekle, var: (p: Parca) => !yer.subarray(p.start, p.end).includes(0) };
};
/** First word of a sentence, a line or the text. */
const basta = (t: string, s: number) => !/[^\s.!?]\s*$/u.test(t.slice(Math.max(0, s - 3), s));

function bak(t: string): Bakis {
  const gizle: Parca[] = [];
  const soru: Parca[] = [];
  const gizli = ortu(t);
  const ekle = (p: Parca) => {
    if (gizli.var(p)) return;
    gizle.push(p);
    gizli.ekle(p);
  };
  const sor = (start: number, end: number) => soru.push({ start, end });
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
  /** The words of the sentence at the head of a phrase are left out of the question. */
  const sorAd = (d: readonly Soz[]) => {
    const bas = d.findIndex((y, j) => j === d.length - 1 || !SIRADAN.has(y.k));
    const ilk = d[bas];
    const son = d.at(-1);
    if (ilk && son && son.e - ilk.s > 1) sor(ilk.s, son.e);
  };
  const adlar = new Set<string>();
  const kapat = (d: Soz[]) => {
    const son = d.at(-1);
    if (!son || !d[0]) return;
    ekle({ start: d[0].s, end: son.e });
    for (const x of d) if (!SIRADAN.has(x.k)) adlar.add(x.k);
  };
  for (const p of nameSpans(t)) {
    // Only the ones behind a title: given names are looked at below, with what stands around them.
    if (!/^\p{L}+\.|^(?:Avukat|Sayın|Bay|Bayan|Hâkim|Hakim|Savcı|Bilirkişi)\s/u.test(t.slice(p.start, p.end)))
      continue;
    if (!anilan(t, p.end)) {
      ekle(p);
      for (const x of w)
        if (x.s >= p.start && x.e <= p.end && !SIRADAN.has(x.k) && !YER.has(x.k)) adlar.add(x.k);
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
        if (s?.bitisik && s.k.length > 3) sor(s.s, s.e);
      }
      continue;
    }
    if (once?.buyuk && x.bitisik && !yakin && !rol && gizli.var({ start: once.s, end: once.e })) continue;
    if ((yakin || rol) && /^\p{Lu}\.[ ]?\p{Lu}\./u.test(t.slice(x.s, x.s + 6))) {
      ekle({
        start: x.s,
        end: x.s + (/^\p{Lu}\.[ ]?\p{Lu}\./u.exec(t.slice(x.s, x.s + 6))?.[0].length ?? 0),
      });
      continue;
    }
    // A sentence may begin with the sign itself, or with a word that only looks like the first half of a name.
    if (!yakin && !rol && (YAKIN.has(x.k) || ROL.has(x.k)) && !kurumMu(w[i + 1]?.k ?? '')) continue;
    const d = dizi(i);
    const sonraki = w[i + d.length];
    const kurum = d.findIndex((y, j) => j > 0 && kurumMu(y.k));
    if (
      kurum > 0 ||
      (sonraki?.bitisik && /^(?:ilçe|mahalle|semt|köyü|cadde|soka|üniversite)/u.test(sonraki.k))
    ) {
      const son = d[kurum];
      if (son && OKUL.test(son.k) && !YER.has(x.k) && !d.some((y) => /^(?:ulusal|tez|veri|yök)$/u.test(y.k)))
        sorAd(d.slice(0, kurum + 1));
      // The words up to the noun are the name of the institution, not of a person.
      i += Math.max(kurum, 0);
      continue;
    }
    // "... İLE GÖRÜŞME" in a heading typed in capitals.
    if (BAGLAC.has(x.k)) continue;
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
      if (!kurumMu(x.k) && (ad || (x.k.length > 2 && !/^\p{Lu}{2,4}$/u.test(metin)))) kapat(kisi);
      continue;
    }
    if (hitap === 1 || hitap === 2) {
      if (ad) kapat(d.slice(0, hitap));
      else if (!kurumMu(x.k)) sorAd(d.slice(0, hitap));
      continue;
    }
    if (sonraki && ADLI.has(sonraki.k) && ROL.has(w[i + d.length + 1]?.k ?? '')) {
      if (x.k.length > 2) kapat(kisi);
      continue;
    }
    // "Rukiye (2023)" is no author: a source is cited by its surname. "KAYA, Mehmet (2015)" is one, and so is a case.
    const tekAd =
      n === 1 &&
      ADLAR.has(x.k) &&
      !SOYADI_DA.has(x.k) &&
      !(once?.buyuk && !ADLAR.has(once.k) && /^, ?$/.test(ara)) &&
      !TARAF.test(t.slice(son.e, son.e + 8));
    if (!rol && !tekAd && anilan(t, son.e)) {
      if (OZEL_HAYAT.test(cumle(t, x.s, son.e))) sorAd(kisi);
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
      else if (TANISMA.test(cumle(t, x.s, son.e))) sorAd(kisi);
      i += n - 1;
      continue;
    }
    const c = cumle(t, x.s, son.e);
    if (n === 1 && ad) {
      const tanisma = TANISMA.test(c) || (x.ekli && /^['’]y?[ae] göre/u.test(t.slice(x.e, x.e + 10)));
      if (ADLAR.has(x.k) && tanisma) kapat(kisi);
      else if (ADLAR.has(x.k) || (tanisma && (x.ekli || (!!once?.k && !/[.!?\n]/u.test(ara))))) sorAd(kisi);
      continue;
    }
    // "Görüşmeler Soma ...": the first word is the sentence's, and tekSoyadlari looks at the other.
    if (n === 2 && basta(t, x.s) && COGUL.test(x.k)) continue;
    if (n > 1 && TANISMA.test(c) && !kisi.some((y) => kurumMu(y.k))) sorAd(kisi);
    if (n > 1) i += n - 1;
  }

  return { t, w, gizle, soru, adlar };
}

/**
 * Words standing alone that may be the surname of somebody the student met. A name of the list, a place, an institution, a
 * cited author and a word that the student also writes in lower case are not asked about: every needless question teaches
 * to press "gönder" unread.
 */
function tekSoyadlari(bakislar: readonly Bakis[]): Parca[][] {
  const kucuk = new Set(bakislar.flatMap((b) => b.w.filter((x) => !x.buyuk).map((x) => x.k)));
  const yazar = new Set<string>();
  const kisi = new Set<string>();
  const yerler: { i: number; p: Parca; k: string }[] = [];
  for (const [i, { t, w }] of bakislar.entries())
    for (const [j, x] of w.entries()) {
      const once = w[j - 1];
      const sonra = w[j + 1];
      if (!x.buyuk || x.k.length < 4 || (sonra?.buyuk && sonra.bitisik)) continue;
      // "Numarasını X verdi": the first word is the sentence's.
      if (once?.buyuk && x.bitisik && !(basta(t, once.s) && (CEKIMLI.test(once.k) || SIRADAN.has(once.k))))
        continue;
      const ham = t.slice(x.s, x.e);
      if (TUMU.test(ham) || BASKA.test(ham) || listede(x.k) || kurumMu(x.k)) continue;
      if ([YER, SIRADAN, ROL, YAKIN, HITAP, ADLI, TARIHI, BAGLAC, ADSIZ].some((l) => l.has(x.k))) continue;
      if (anilan(t, x.e)) yazar.add(x.k);
      yerler.push({ i, p: { start: x.s, end: x.e }, k: x.k });
      if (kucuk.has(x.k)) continue;
      const ard = t.slice(x.e, x.e + 24);
      // "Soma'da": a place. "... kıyısında": the head of a compound.
      if (/^['’](?:[dt][ae]|y?[ae](?!\p{L}))/u.test(ard)) continue;
      // "Soma ve Kınık ilçelerinde": both of them.
      const [ve, ikinci, ad] = w.slice(j + 1, j + 4);
      const tamlanan = ve?.k === 've' && ikinci?.buyuk ? ad : sonra;
      if (!x.ekli && tamlanan?.bitisik && BILESIK.test(tamlanan.k) && !BILESIK_DEGIL.test(tamlanan.k))
        continue;
      const c = cumle(t, x.s, x.e);
      if (!basta(t, x.s) ? TEMAS.test(c) : KISIYE.test(ard) || (SOYADI.test(x.k) && TEMAS.test(c)))
        if (x.ekli || !CEKIMLI.test(x.k)) kisi.add(x.k);
    }
  const out: Parca[][] = bakislar.map(() => []);
  for (const { i, p, k } of yerler) if (kisi.has(k) && !yazar.has(k)) out[i]?.push(p);
  return out;
}

/** One spelling for a word typed with or without the Turkish letters of the capital i. */
const kat = (k: string) => k.replace(/ı/gu, 'i');
/** Where the stem ends in the text, or -1 when the token is another word. */
function kokBiter(t: string, x: Soz, kok: string): number {
  const k = kat(x.k);
  if (!k.startsWith(kok)) return -1;
  const kalan = k.slice(kok.length);
  // A capital says that it is a name; in lower case only an ending may follow ("dede", not "dedektif").
  if (kalan && !(x.buyuk || EKLER.test(kalan))) return -1;
  // Letters written with a separate accent take more than one place in the text.
  let e = Math.min(x.e, x.s + kok.length);
  while (e < x.e && kat(kucult(t.slice(x.s, e).normalize('NFC'))) !== kok) e++;
  return e;
}

/** What the student marked, as words to look for: `hep` hides the word wherever it stands, otherwise it is asked about. */
interface Aranan {
  kok: string;
  hep: boolean;
}

/** Every place where the marked words stand together, in any case and with any ending. */
function birlikte(b: Bakis, kokler: readonly string[]): Parca[] {
  const out: Parca[] = [];
  const son = kokler.length - 1;
  for (let i = 0; i + son < b.w.length; i++) {
    let e = -1;
    for (let j = 0; j <= son; j++) {
      const x = b.w[i + j] as Soz;
      const kok = kokler[j] as string;
      if (j < son ? kat(x.k) !== kok : (e = kokBiter(b.t, x, kok)) < 0) break;
      if (j && !/^\s+$/u.test(b.t.slice((b.w[i + j - 1] as Soz).e, x.s))) {
        e = -1;
        break;
      }
    }
    if (e >= 0) out.push({ start: (b.w[i] as Soz).s, end: e });
  }
  return out;
}

/**
 * The words of a marked phrase one by one, since a person is seldom called by the whole name twice. Words of the sentence
 * and the noun of an institution stay out. A word that the text also uses in lower case may be a common one that only
 * began the sentence, or a part of an institution's name: hiding it everywhere is then the student's decision.
 */
function sozleri(bakislar: readonly Bakis[], secilen: readonly string[]): Aranan[] {
  const out = new Map<string, boolean>();
  for (const s of secilen) {
    const d = sozler(s);
    const kurum = d.some((x) => KURUM_SOZU.test(x.k));
    const kokler = d.map((x) => kat(x.k));
    for (const [i, x] of d.entries()) {
      const kok = kokler[i] as string;
      if (d.length > 1) {
        if (kok.length < 2 || [SIRADAN, ROL, YAKIN, HITAP, ADLI].some((l) => l.has(x.k))) continue;
        if (KURUM_SOZU.test(x.k)) continue;
      }
      const kucuk = () => bakislar.some((b) => b.w.some((y) => !y.buyuk && kokBiter(b.t, y, kok) >= 0));
      const ilk = () =>
        i === 0 && bakislar.every((b) => birlikte(b, kokler).every((p) => basta(b.t, p.start)));
      const belirsiz =
        d.length > 1 &&
        !ADLAR.has(x.k) &&
        ((YER.has(x.k) && !CIFT_ANLAMLI.has(x.k)) || ((kurum || ilk()) && kucuk()));
      out.set(kok, !belirsiz || !!out.get(kok));
    }
  }
  return [...out].map(([kok, hep]) => ({ kok, hep }));
}

/**
 * Personal data in all fields of one request. A name that is masked in one field, and a word that the student marked, are
 * looked for in the others too. `soru` also holds what was marked, so that it can be let go again.
 */
export function kisileriBul(metinler: readonly string[], secilen: readonly string[] = []): Bulunan[] {
  const bakislar = metinler.map(bak);
  const adlar = new Set(bakislar.flatMap((b) => [...b.adlar]));
  const kucukler = new Set(bakislar.flatMap((b) => b.w.filter((x) => !x.buyuk).map((x) => x.k)));
  const arananlar = sozleri(bakislar, secilen);
  const secimler = secilen.map((s) => ({ s, kokler: sozler(s).map((x) => kat(x.k)) }));
  const tekler = tekSoyadlari(bakislar);
  return bakislar.map((b, no) => {
    const { t, w } = b;
    const gizle = [...b.gizle];
    const soru = [...b.soru, ...(tekler[no] ?? [])];
    const gizli = ortu(t, gizle);
    const sakla = (p: Parca) => {
      gizle.push(p);
      gizli.ekle(p);
    };
    /** The masked name at the head of the word: the word itself, or what stands before an ending. */
    const adi = (x: Soz): string => {
      if (adlar.has(x.k)) return x.k;
      for (let n = x.buyuk ? x.k.length - 1 : 0; n > 3; n--)
        if (adlar.has(x.k.slice(0, n)) && EKLER.test(x.k.slice(n))) return x.k.slice(0, n);
      return '';
    };
    for (const [i, x] of w.entries()) {
      // Somebody masked once is masked again when only one of the names is used, here or in another field.
      const ad = adi(x);
      const yer = { start: x.s, end: ad ? kokBiter(t, x, kat(ad)) : x.e };
      if (!ad || gizli.var(yer)) continue;
      // The whole run of capitalised words decides whether an institution or a source is named here.
      let j = i;
      while (j < i + 3 && !w[j]?.ekli && w[j + 1]?.bitisik && w[j + 1]?.buyuk) j++;
      if (w.slice(i + 1, j + 1).some((y) => kurumMu(y.k))) continue;
      const net = ADLAR.has(ad);
      const tek = j === i;
      const kaynak = anilan(t, (w[j] as Soz).e) && !(tek && net && !SOYADI_DA.has(ad));
      if (kaynak && !tek) {
        // The whole name of somebody who is masked, or an author who only shares a part of it.
        if (w.slice(i, j + 1).every((y) => adlar.has(y.k))) sakla({ start: x.s, end: (w[j] as Soz).e });
        continue;
      }
      const cift = CIFT_ANLAMLI.has(ad);
      // A surname that is a word too, at the start of a sentence, a very short one, or one that is cited: only the
      // student can tell.
      const belli =
        !(kaynak && tek) &&
        (net || (x.buyuk && ad.length > 3 && (x.ekli || !basta(t, x.s) || !(cift || kucukler.has(ad)))));
      if (belli) sakla(yer);
      else if (x.buyuk ? ad.length > 1 : ad.length > 3 && !cift) soru.push(yer);
    }
    const kendi: Parca[] = secimler.flatMap(({ kokler }) => (kokler.length > 1 ? birlikte(b, kokler) : []));
    const gecen = new Set<string>();
    for (const x of w)
      for (const { kok, hep } of arananlar) {
        const end = kokBiter(t, x, kok);
        if (end < 0) continue;
        (hep ? kendi : soru).push({ start: x.s, end });
        gecen.add(kok);
      }
    const acik = soru
      .filter((p) => !gizli.var(p))
      .sort((a, c) => a.start - c.start)
      .map((p) => t.slice(p.start, p.end));
    const isaretli = secimler
      .filter(
        ({ kokler }) => kokler.some((k) => gecen.has(k)) || (kokler.length > 1 && birlikte(b, kokler).length),
      )
      .map(({ s }) => s);
    return {
      gizle: [...gizle, ...kendi].sort((a, c) => a.start - c.start),
      soru: [...new Set([...acik, ...isaretli])],
    };
  });
}

export const kisiler = (t: string): Bulunan => kisileriBul([t])[0] as Bulunan;
