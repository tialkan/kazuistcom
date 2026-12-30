import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import { enstituler, KURALLAR, LISTE } from '../../../../../../content/kurum/index.ts';
import {
  ayrimTurleri,
  dersKurali,
  donemSiniri,
  kayitSiniri,
  kesenKosul,
  kosulYerleri,
} from '../_cekirdek/kurum-ayrimi.ts';
import {
  donemGecisi,
  kapaliKonu,
  kayitSinirlari,
  konuSayisi,
  kosulBol,
  kuralGorunumu,
  sinir,
  type Alan,
  type Deger,
  type KuralAlani,
  type KuralGorunumu,
  type KurumBilgisi,
} from '../_cekirdek/kurum-kurallari.ts';
import { ikiyeAyir } from '../_cekirdek/kurum-paketi.ts';
import type { Duzey } from '../_cekirdek/yolculuk.ts';
import { ayrimSozu } from './KurumKurallari.tsx';

/**
 * The data name the students of a text in a sentence. Every such sentence of every university stands here with what the
 * page reads out of it: a new or changed one fails this test, and is read by a person before it is added.
 * Key: what it parts by, then the date of enrolment and the side of it where the student can be asked about it.
 */
const KIMLER: Record<string, readonly string[]> = {
  'kayit 2020-2021 güz sonra': [
    '2020-2021 eğitim-öğretim yılı güz döneminde ve sonrasında kayıt olan öğrenciler',
  ],
  'kayit 2020-2021 güz once': ['2020-2021 eğitim-öğretim yılı güz döneminden önce kayıt olan öğrenciler'],
  'kayit 2025-2026 sonra': ['2025-2026 eğitim-öğretim yılında veya sonrasında kayıt yaptıranlar'],
  'kayit 2025-2026 once': ['2025-2026 eğitim-öğretim yılından önce kaydolan yüksek lisans öğrencileri'],
  'kayit+alan': [
    'Sosyal bilimler, eğitim bilimleri ve güzel sanatlar alanlarında, 2025-2026 eğitim-öğretim yılında veya sonrasında kayıt yaptıranlar',
    'Fen bilimleri ve sağlık bilimleri alanlarında, 2025-2026 eğitim-öğretim yılında veya sonrasında kayıt yaptıranlar',
    'Nükleer Bilimler Enstitüsü ile Adli Bilimler Enstitüsü doktora öğrencilerinden 2025-2026 eğitim-öğretim yılında veya sonrasında kayıt yaptıranlar',
    'Eğitim Bilimleri Enstitüsü doktora programına 18.10.2026 tarihinde ve sonrasında kayıt yaptıranlar',
    'Sosyal Bilimler Enstitüsü doktora programına 18.10.2026 tarihinde ve sonrasında kayıt yaptıranlar',
    'Fen Bilimleri Enstitüsü doktora programına 18.10.2026 tarihinde ve sonrasında kayıt yaptıranlar',
    'Sağlık Bilimleri Enstitüsü doktora programına 2023-2024 eğitim-öğretim yılı güz yarıyılında ve sonrasında kayıt yaptıranlar',
    '5.11.2023 ile 18.10.2026 arasında (18.10.2026 hariç) Eğitim Bilimleri, Fen Bilimleri ve Sosyal Bilimler Enstitülerinin doktora programlarına kayıt yaptıranlar',
    'Sağlık Bilimleri Enstitüsüne 5.7.2021 ile 2023-2024 güz yarıyılı arasında kaydolanlar',
    'Sosyal Bilimler Enstitüsüne bağlı anabilim dallarında, 2019-2020 Eğitim ve Öğretim Yılı bahar yarıyılı ve sonrasında öğrenime başlayan öğrenciler',
    '18.9.2023 tarihinden önce kayıt olanlar hariç; fen ve mühendislik bilimleri',
    '18.9.2023 tarihinden önce kayıt olanlar hariç; sağlık bilimleri',
    '18.9.2023 tarihinden önce kayıt olanlar hariç; sosyal bilimler (ana sanat dalları hariç)',
    'Fen Bilimleri ve Sağlık Bilimleri Enstitüleri; 12.08.2024 tarihinde yürürlüğe giren bu yönetmelik döneminde kaydolanlar (daha önce kaydolanlar kendi dönemlerinin mevzuatına tabidir)',
    'Sosyal Bilimler, Eğitim Bilimleri, Avrupa Araştırmaları, İslam Ekonomisi ve Finansı, Bankacılık ve Sigortacılık, Orta Doğu ve İslam Ülkeleri Araştırmaları, Türkiyat Araştırmaları Enstitüleri; 12.08.2024 tarihinde yürürlüğe giren bu yönetmelik döneminde kaydolanlar (daha önce kaydolanlar kendi dönemlerinin mevzuatına tabidir)',
    'Fen Bilimleri Enstitüsünde 2025-2026 eğitim ve öğretim yılı güz yarıyılından itibaren yeni kayıt yaptıranlar',
    'Fen Bilimleri Enstitüsüne 2025-2026 güz yarıyılından önce kaydolanlar',
    'Mühendislik, fen bilimleri ve matematik temel alanı; kaydolduğu dönemde bu metin (41/2, 11.12.2025 değişikliği) yürürlükte olanlar',
    'Mimarlık, planlama, tasarım ile sosyal, beşerî, idari, eğitim ve filoloji temel alanları; kaydolduğu dönemde bu metin (41/2, 11.12.2025 değişikliği) yürürlükte olanlar',
  ],
  'kayit 2024-2025 once': ['2024-2025 eğitim-öğretim yılı öncesinde kayıt yaptıran doktora öğrencileri'],
  kayit: [
    '2024-2025 eğitim-öğretim yılında kaydolan doktora öğrencileri',
    '5/7/2021 tarihinde ve sonrasında kayıtlı olan öğrenciler',
    '5/7/2021 tarihinden önce kayıtlı olan öğrenciler',
    '5.7.2021 ile 5.11.2023 arasında doktoraya kaydolanlar',
    'Yönetmeliğin yayımı (16/02/2017) sırasında lisansüstü programlarda öğrenci olanlar',
    '2013-2014 eğitim öğretim yılından önce lisansüstü programlara kayıtlı öğrenciler',
    '2024 güz döneminden önce kaydolan öğrenciler',
    '2015-2016 eğitim-öğretim yılından itibaren kayıt yaptıranlar (öncesinde kayıt yaptıranlara uygulanmaz)',
    '2013-2014 eğitim-öğretim yılından itibaren kayıt yaptıranlar (öncesinde kayıt yaptıranlara uygulanmaz)',
    '2019-2020 Eğitim ve Öğretim Yılı Bahar Yarıyılı öncesinde başlayan öğrenciler (2018-2019 Güz yarıyılından önce başlayanlar için GM5/1 ayrı kural koyar)',
    'Öğrenimine 2018-2019 Eğitim ve Öğretim yılı Güz yarıyılından önce başlayan öğrenciler',
    '18.9.2023 tarihinden önce kayıt olanlar hariç',
    '2016-2017 eğitim-öğretim yılı başından önce kayıt yaptıranlar (azami süre 2016-2017 yılı başından itibaren sayılır)',
    '2016-2017 Bahar yarıyılı ve sonrasında kayıt yaptıranlar; daha önce kaydolanlar kaydoldukları dönemin senato esaslarına tabidir',
    '09.07.2024 tarihinde kabul edilen bu esaslar yürürlükteyken kaydolanlar; daha önce kaydolanlar kendi dönemlerinin esaslarına tabidir',
  ],
  'kayit 2026-2027 sonra': ['2026-2027 eğitim-öğretim yılında veya sonrasında kayıt yaptıran öğrenciler'],
  'kayit 2026-2027 once': ['2026-2027 eğitim-öğretim yılından önce kayıt yaptıran öğrenciler'],
  savunma: [
    '01.01.2025 tarihinden itibaren tez savunmasına girecek doktora öğrencileri',
    '2026-2027 bahar yarıyılı ve sonrasında savunacak doktora öğrencileri',
  ],
  '': ['Bütün doktora öğrencileri'],
  'kayit 2026-10-07 once': [
    '7.10.2026 tarihinden önce kayıt olan öğrenciler',
    '7.10.2026 tarihinden önce kaydolanlar',
  ],
  'kayit 2026-10-07 sonra': ['7.10.2026 tarihinde ve sonrasında kayıt olan öğrenciler'],
  alan: [
    'Eğitim, Fen, Sosyal ve Sağlık Bilimleri dışındaki enstitülerin doktora öğrencileri',
    'Atatürk İlkeleri ve İnkılâp Tarihi, Eğitim Bilimleri, Güzel Sanatlar ve Sosyal Bilimler enstitülerinin öğrencileri (karar tarihi 27.06.2024; enstitü sayfasının başlığına göre 2024 yılı Güz Dönemi ve sonrası öğrenciler)',
    'Atatürk İlkeleri ve İnkılâp Tarihi, Eğitim Bilimleri, Güzel Sanatlar ve Sosyal Bilimler dışındaki enstitülerin öğrencileri',
    'Sosyal Bilimler Enstitüsü dışındaki enstitülerin öğrencileri',
    'Sağlık alanlarındaki programlarda, enstitü yönetim kurulu ders ve seminer sayısını artırdıysa',
    'Fen Bilimleri dışındaki enstitülerin öğrencileri',
  ],
  kisi: [
    'Rahatsızlığı ve tedavisi süren öğrenciler ile hükümlü öğrenciler',
    'İkinci danışmanı olan doktora öğrencileri',
    'Af kanunlarıyla öğrenimine geri dönen öğrenciler',
    'Eş danışmanı olan öğrenciler',
    '2547 sayılı Kanunun 50/d maddesine göre araştırma görevlisi kadrosundaki lisansüstü öğrenciler',
  ],
  'kayit 2015-2016 once': ['2015-2016 eğitim-öğretim yılından önce kaydolanlar'],
  'kayit 2013-2014 once': ['2013-2014 eğitim-öğretim yılından önce kaydolanlar'],
  donem: [
    '2026-2027 bahar yarıyılı başlayana kadar tüm öğrenciler',
    '2026-2027 bahar yarıyılı başından itibaren tüm öğrenciler',
    '2026-2027 bahar yarıyılı başlayana kadar bütünleşik doktora öğrencileri',
    '1 Şubat 2027 tarihinden itibaren',
  ],
  'kayit+donem+alan': [
    '2026-2027 baharı başlayana kadar; 2016-2017 güz yarıyılından önce doktoraya kayıt olanlar hariç; sağlık, fen ve mühendislik bilimleri',
    '2026-2027 baharı başlayana kadar; 2016-2017 güz yarıyılından önce doktoraya kayıt olanlar hariç; sosyal ve beşeri bilimler, güzel sanatlar, müzik ve sahne sanatları',
  ],
  'sinav+alan': [
    '2026-2027 bahar yarıyılı başlangıcı itibarıyla doktora/sanatta yeterlik sınavına girmemiş öğrenciler; sağlık, fen, mimarlık ve mühendislik alanları',
    '2026-2027 bahar yarıyılı başlangıcı itibarıyla doktora/sanatta yeterlik sınavına girmemiş öğrenciler; hukuk, sosyal ve beşeri bilimler ile güzel sanatlar ve konservatuvarın doktora alanları',
  ],
  sinav: ['2026-2027 bahar yarıyılı başında yeterlik sınavına girmiş olanlar'],
  'kayit 2016-2017 güz once': ['2016-2017 güz yarıyılından önce doktoraya kaydolanlar'],
  'kayit 2025-2026 bahar sonra': [
    '2025-2026 eğitim-öğretim yılı bahar yarıyılından itibaren doktora programına kayıt yaptıranlar',
  ],
  'kayit 2025-2026 bahar once': ['2025-2026 bahar yarıyılından önce kaydolan doktora öğrencileri'],
  'kayit 2019-2020 bahar sonra': [
    '2019-2020 Eğitim ve Öğretim Yılı bahar yarıyılı ve sonrasında öğrenime başlayanlar',
    '2019-2020 Eğitim ve Öğretim Yılı bahar yarıyılı ve sonrasında öğrenime başlayan öğrenciler',
  ],
  'kayit 2023-09-18 once': ['18.9.2023 tarihinden önce kaydolanlar'],
  'kayit 2024-08-12 once': ['12.8.2024 tarihinden önce kaydolanlar'],
  'kayit 2016-04-20 sonra': ['20/4/2016 tarihinde ve sonrasında kayıt olanlar'],
  'kayit 2016-04-20 once': ['20/4/2016 tarihinden önce lisansüstü programlara kayıt olanlar'],
  'kayit 2018-2019 güz sonra': [
    '2018-2019 eğitim-öğretim yılı güz yarıyılında ve sonrasında kayıt yaptıranlar',
  ],
  'kayit 2018-2019 güz once': ['2018-2019 güz yarıyılından önce kaydolanlar'],
  'kayit 2020-2021 sonra': ['2020-2021 eğitim-öğretim yılında ve sonrasında kayıt yaptıranlar'],
  'kayit 2020-2021 once': ['2020-2021 eğitim-öğretim yılı öncesinde kayıt yaptıranlar'],
  'kayit 2016-2017 bahar once': ['2016-2017 bahar yarıyılından önce kaydolanlar'],
  'kayit 2024-07-09 once': ['09.07.2024 tarihinden önce kaydolanlar'],
  'kayit 2025-12-11 once': ['11.12.2025 tarihinden önce kaydolan doktora öğrencileri'],
};
/** What comes back every semester and is not about courses; everything else is closed once the courses are finished. */
const SUREKLI = [
  'Adres değişikliğini enstitüye bildirin; bildirmezseniz eski adrese giden tebligat size yapılmış sayılır. Enstitünün pano ve site duyuruları da öyledir.',
  'Adresiniz değişirse biriminize makul sürede yazılı bildirin; bildirmez ya da yanlış, eksik bildirirseniz eski adrese giden tebligat size yapılmış sayılır.',
  'Bildirimler kayıtta verdiğiniz adrese ya da e-postanıza yapılır. Birimlerin elektronik ortamdaki işlemleri de size bildirilmiş sayılır; düzenli izleyin.',
  'Bilgi sisteminde kayıtlı ya da kayıtta bildirdiğiniz e-posta adresine gelen iletileri izlemekle yükümlüsünüz.',
  'Ders kaydınızı akademik takvimdeki tarihlerde yaptırmak zorundasınız.',
  'Ders kaydınızı her dönem akademik takvimdeki tarihlerde yaptırmak zorundasınız.',
  'Derslerinizi danışmanınızla birlikte seçersiniz; ders kaydınız ancak danışmanınızın onayıyla geçerli olur.',
  'Enstitünün internet sayfasındaki eğitim ve sınav ilanları size şahsen yapılmış sayılır; bu ilanları izlemelisiniz.',
  'Güz ve bahar yarıyılları başında, akademik takvimdeki tarihlerde katkı payını ve/veya öğrenim ücretini ödemek zorundasınız.',
  'Haklı ve geçerli bir mazeretiniz yoksa her yarıyıl, akademik takvimdeki süre içinde derslerinizi seçip kaydınızı yenilemek zorundasınız.',
  'Haklı ve geçerli bir nedeniniz olmadan kaydınızı art arda iki dönem yenilemezseniz ilişiğiniz kesilir.',
  'Her dönem kaydınızı akademik takvimdeki sürede yenilemek ve varsa mali yükümlülüğünüzü yerine getirmek zorundasınız.',
  'Her dönem, enstitünün ilan ettiği tarihlerde kaydınızı yenilemek zorundasınız; mali yükümlülüğünüzü yerine getirmezseniz kaydınız yenilenmez.',
  'Her yarıyıl akademik takvimdeki kayıt tarihlerinde kaydınızı yenilemelisiniz; yenilemezseniz kayıtsız kalır, kayıtlı öğrenci haklarından yararlanamazsınız.',
  'Her yarıyıl akademik takvimdeki süre içinde kaydınızı yenilemelisiniz; danışmanınızın bunu öğrenci bilgi sisteminde onaylaması da gerekir.',
  'Her yarıyıl akademik takvimdeki sürede ders ya da tez kaydı yaptırmalısınız; yaptırmazsanız program kapsamındaki çalışmalara katılamazsınız.',
  'Her yarıyıl başında akademik takvimdeki tarihlerde derslerinizi danışmanınızla birlikte belirleyip program kaydınızı yaptırmalısınız.',
  'Her yarıyıl başında kaydınızı yenilemelisiniz; danışmanınız onaylar. Yenilemezseniz öğrencilik haklarından yararlanamazsınız; o dönem de azami süreden sayılır.',
  'Her yarıyıl başında kaydınızı yenilemelisiniz; yenilemediğiniz dönemde öğrencilik haklarından yararlanamazsınız ve o dönem azami sürenizden sayılır.',
  'Her yarıyıl başında takvimdeki tarihlerde öğrenci kaydınızı yenilemeli, derslerinizi danışmanınızla belirleyip program kaydınızı yaptırmalısınız.',
  'Her yarıyıl, akademik takvimdeki sürede kaydınızı yenilersiniz: aşamanıza göre derslere, yeterliğe ya da hem teze hem uzmanlık alan dersine kaydolursunuz.',
  'Her yarıyıl, akademik takvimdeki sürede kaydınızı yenilersiniz: ders aşamasında derslere, tez aşamasında hem teze hem uzmanlık alan dersine kaydolursunuz.',
  'Her yarıyıl, yalnız seminer ya da tez yapsanız da, takvimdeki sürede ödemenizi yapıp Öğrenci Bilgi Sisteminden (ÖBS) kayıt yaptırmalısınız.',
  'Her yarıyılın başında, akademik takvimdeki süre içinde kaydınızı yenilemeli ve ders kaydı yaptırmalısınız.',
  "Kaydı danışmanınız onaylar, sorumlusu önce sizsiniz. ÖBS'deki adres, e-posta ve telefonunuz güncel olmalı; eskisine yapılan tebligat geçerli sayılır.",
  'Kaydınızı yenilemezseniz o yarıyıl ders alamaz, seminer ve tez önerisi veremez, tez çalışması yapamazsınız.',
  'Kaydınızı yenilemezseniz o yarıyıl ders alamaz, seminer ve tez önerisi veremez, yeterlik ve tez çalışması yapamazsınız.',
  'Kayıt yaptırmadığınız dönem de sürenizden sayılır; o dönem mezuniyete başvuramaz ve başarısız sayılırsınız.',
  'Kayıtlı ya da kayıtta beyan ettiğiniz e-postayı izlemelisiniz. İkamet adresi değişikliğini resmî kurumlara bildirmezseniz tebligat almadım diyemezsiniz.',
  'Mezun olana kadar her dönem başında, ilan edilen sürede ders kaydı yapmalısınız; yapmazsanız o dönem öğrencilik haklarından yararlanamazsınız.',
  'Size yapılan bildirimleri otomasyon sisteminden kendiniz takip etmek zorundasınız.',
  'Tebligat ve duyurular öğrenci bilgi sisteminden, posta adresinize ve/veya Üniversite e-postanıza yapılır; bu e-postaya gelenleri izlemekle yükümlüsünüz.',
  'Tez aşamasında da her yarıyıl başında kaydınızı yenilemelisiniz; yenilemezseniz derslere ve sınavlara giremez, öğrencilik haklarından yararlanamazsınız.',
  'Varsa katkı payı ya da öğrenim ücretinizi akademik takvimde ödemez, mazeretinizi kabul ettiremezseniz o dönem kayıt yenileyemez, haklarınızı kullanamazsınız.',
  'Ücret yükümlüsüyseniz katkı payınızı ya da öğrenim ücretinizi her dönem akademik takvimdeki tarihler arasında ödemelisiniz.',
  'İlişik kesme dâhil işlemler size ayrıca tebliğ edilmez; durumunuzu öğrenci bilgi sisteminden, iletileri üniversite e-postanızdan izlemelisiniz.',
];

const K = tr.yol.kurum;
const { paket } = ikiyeAyir(LISTE, KURALLAR, enstituler);
const bilgi = (id: string, p: Partial<KurumBilgisi> = {}): KurumBilgisi => ({
  tur: 'devlet',
  u: paket.KURALLAR[id] ?? null,
  enstitu: null,
  ...p,
});
interface Yer {
  id: string;
  alan: KuralAlani;
  d: Duzey;
  g: KuralGorunumu;
}
const HEPSI: Yer[] = Object.entries(paket.KURALLAR).flatMap(([id, u]) =>
  (Object.keys(u.alanlar) as KuralAlani[]).flatMap((alan) =>
    (['yl', 'dr', 'drl'] as const).map((d) => ({ id, alan, d, g: kuralGorunumu(bilgi(id), alan, d) })),
  ),
);
const kimleri = (g: KuralGorunumu) => [
  ...g.degerler.flatMap((x) => (x.uygulanir ? [x.uygulanir.kime] : [])),
  ...g.eksikler.map((x) => x.kime),
];
const bul = (id: string, alan: KuralAlani, d: Duzey, p: Partial<KurumBilgisi> = {}) =>
  kuralGorunumu(bilgi(id, p), alan, d);

describe('whom a text of a university is for', () => {
  const okunan = Object.values(paket.KURALLAR).flatMap((u) =>
    Object.values(u.alanlar).flatMap((a) =>
      Object.values(a).flatMap((h) =>
        h.durum === 'var'
          ? [...h.degerler.flatMap((x) => (x.uygulanir ? [x.uygulanir] : [])), ...(h.eksikler ?? [])]
          : [],
      ),
    ),
  );
  it('every sentence of the twenty universities was read by a person', () => {
    expect(Object.keys(paket.KURALLAR)).toHaveLength(20);
    expect([...new Set(okunan.map((x) => x.kime))].sort()).toEqual(Object.values(KIMLER).flat().sort());
  });
  it.each(Object.entries(KIMLER))('%s', (tur, l) => {
    for (const kime of l) {
      const s = kayitSiniri(kime);
      expect(`${ayrimTurleri(kime).join('+')}${s ? ` ${s.sinir} ${s.yon}` : ''}`, kime).toBe(tur);
    }
  });
  it('a sentence nobody read is no date of enrolment', () => {
    expect(ayrimTurleri('Burslu öğrenciler')).toEqual(['baska']);
    expect(kayitSiniri('Burslu öğrenciler')).toBeNull();
  });
});

describe('the sentence over a rule that parts the students', () => {
  const KAYIT = K.ayrimTuru.kayit;
  it('names the date of enrolment where the data do, and nowhere else', () => {
    for (const { id, alan, d, g } of HEPSI) {
      const s = ayrimSozu(g);
      const yer = `${id} ${alan} ${d}`;
      expect(s !== null, yer).toBe(g.degerler.some((x) => x.uygulanir));
      if (!s || s === K.kosulluKonu) continue;
      const turler = kimleri(g).flatMap(ayrimTurleri);
      expect(s.includes(KAYIT), yer).toBe(turler.includes('kayit'));
      expect(s, yer).not.toContain('{');
      // What a text says about time is never turned into "today".
      expect(s, yer).not.toMatch(/bugün|şu an|yürürlükte/i);
    }
  });
  const soz = (id: string, alan: KuralAlani, d: Duzey) => ayrimSozu(bul(id, alan, d));
  it.each([
    ['hacettepe', 'azamiSure', 'yl', K.ayrim.donem],
    ['hacettepe', 'herYariyil', 'yl', K.ayrim.donem],
    ['hacettepe', 'seminer', 'drl', K.kosullu.donem],
    ['itu', 'yapayZeka', 'yl', K.kosullu.donem],
    ['deu', 'azamiSure', 'yl', K.ayrim.kayit],
    ['deu', 'herYariyil', 'yl', K.ayrim.kayit],
    ['deu', 'tezKonusu', 'dr', K.kosullu.kayit],
    ['selcuk', 'azamiSure', 'yl', K.ayrim.kayit],
    ['selcuk', 'herYariyil', 'yl', K.kosulluKonu],
    ['gazi', 'seminer', 'yl', K.kosullu.kayit],
    ['odtu', 'azamiSure', 'yl', null],
  ] as const)('%s, %s, %s', (id, alan, d, s) => expect(soz(id, alan, d)).toBe(s));
  it('lists what counts where it is more than one thing, or something else', () => {
    expect(soz('hacettepe', 'yayinSarti', 'dr')).toContain(
      'kaydolduğunuz tarihe, içinde bulunduğunuz döneme, yeterlik sınavına girip girmediğinize ve alanınıza ya da',
    );
    expect(soz('ataturk', 'yayinSarti', 'dr')).toContain('savunmaya gireceğiniz tarihe göre');
    expect(soz('kocaeli', 'yayinSarti', 'dr')).toContain(
      'kaydolduğunuz tarihe ve alanınıza ya da enstitünüze',
    );
    expect(soz('gazi', 'juri', 'dr')).toContain('kişisel durumunuza göre');
  });
});

describe('a text that ends with a term', () => {
  it('is said to be over for a student whose term has begun, where the next text stands below it', () => {
    const l = HEPSI.filter((x) => donemGecisi(x.g));
    expect([...new Set(l.map((x) => x.id))]).toEqual(['hacettepe']);
    for (const { alan, d, g } of l) {
      expect(donemGecisi(g)).toBe('2026-2027 bahar yarıyılı');
      const yon = g.degerler.flatMap((x) => (x.uygulanir && donemSiniri(x.uygulanir.kime)?.yon) || []);
      expect(yon.lastIndexOf('once'), `${alan} ${d}`).toBeLessThan(yon.indexOf('sonra'));
    }
    // No day is known, so none is written.
    expect(K.donemGecisi).toBe('{donem} başladıysa alttaki metne bakın.');
    expect(donemSiniri('1 Şubat 2027 tarihinden itibaren')).toBeNull();
    expect(donemSiniri('7.10.2026 tarihinden önce kayıt olan öğrenciler')).toBeNull();
  });
});

describe('the date of enrolment, asked once', () => {
  const GUN = '2026-10-07';
  it('is asked about only where a text stands on either side of it', () => {
    const l = (id: string, d: Duzey) =>
      kayitSinirlari(HEPSI.filter((x) => x.id === id && x.d === d).map((x) => x.g));
    expect(l('deu', 'yl')).toEqual([GUN]);
    // A change that holds for everybody from a term on is no matter of the student.
    for (const d of ['yl', 'dr', 'drl'] as const) expect(l('hacettepe', d)).toEqual([]);
    expect(l('selcuk', 'dr')).toEqual(['2016-04-20', '2020-2021']);
    expect(Object.keys(paket.KURALLAR).filter((id) => l(id, 'yl').length || l(id, 'dr').length)).toEqual([
      'anadolu',
      'asbu',
      'deu',
      'selcuk',
    ]);
  });
  it('one answer holds for every rule, and the other text is kept apart and never lost', () => {
    for (const yon of ['once', 'sonra'] as const)
      for (const { alan, d, g } of HEPSI.filter((x) => x.id === 'deu')) {
        const y = bul('deu', alan, d, { kayit: { [GUN]: yon } });
        expect([...y.degerler, ...(y.uygulanmayan ?? [])].sort((a, b) => a.soz - b.soz)).toEqual(g.degerler);
        for (const x of y.degerler) if (x.uygulanir) expect(kayitSiniri(x.uygulanir.kime)?.yon).toBe(yon);
        for (const x of y.uygulanmayan ?? []) expect(kayitSiniri(x.uygulanir?.kime ?? '')?.yon).not.toBe(yon);
      }
    const once = bul('deu', 'azamiSure', 'yl', { kayit: { [GUN]: 'once' } });
    expect(once.degerler).toHaveLength(1);
    expect(ayrimSozu(once)).toBeNull();
    // The question stays in reach, so the answer can be changed.
    expect(kayitSinirlari([once])).toEqual([GUN]);
  });
  it('a student the text leaves out is sent to the institute; the other one is not', () => {
    const once = bul('deu', 'tezKonusu', 'dr', { kayit: { [GUN]: 'once' } });
    expect(once).toMatchObject({ degerler: [], yok: { durum: 'baska-kayit' }, sor: true });
    expect(once.eksikler).toHaveLength(1);
    const sonra = bul('deu', 'tezKonusu', 'dr', { kayit: { [GUN]: 'sonra' } });
    expect(sonra).toMatchObject({ yok: null, eksikler: [], sor: false });
  });
  it('"not sure" and an answer about another date change nothing', () => {
    const g = bul('deu', 'azamiSure', 'yl');
    const cevaplar: KurumBilgisi['kayit'][] = [{ [GUN]: 'emin-degil' }, { '2020-2021': 'once' }];
    for (const kayit of cevaplar) expect(bul('deu', 'azamiSure', 'yl', kayit ? { kayit } : {})).toEqual(g);
  });
  it('once answered, no rule says that it depends on the date', () => {
    for (const yon of ['once', 'sonra'] as const)
      for (const { alan, d } of HEPSI.filter((x) => x.id === 'deu')) {
        const y = bul('deu', alan, d, { kayit: { [GUN]: yon } });
        if (y.degerler.length && !y.eksikler.length) expect(ayrimSozu(y), `${alan} ${d}`).toBeNull();
      }
    expect(ayrimSozu(bul('deu', 'herYariyil', 'yl', { kayit: { [GUN]: 'emin-degil' } }))).toBe(K.ayrim.kayit);
  });
  it('no limit is calculated from the answer', () => {
    for (const { alan, d } of HEPSI.filter((x) => x.id === 'deu' && x.alan !== 'herYariyil'))
      for (const birim of ['yariyil', 'ay'] as const)
        expect(sinir(bilgi('deu', { kayit: { [GUN]: 'once' } }), alan as Alan, d, birim)).toEqual(
          sinir(bilgi('deu'), alan as Alan, d, birim),
        );
  });
});

describe('the duties of every semester', () => {
  const konular = HEPSI.filter((x) => x.alan === 'herYariyil').flatMap((x) => x.g.degerler);
  it('are counted once, not once for each regulation', () => {
    const say = (id: string) => konuSayisi(bul(id, 'herYariyil', 'yl').degerler);
    expect([say('hacettepe'), say('deu'), say('odtu')]).toEqual([4, 3, 5]);
  });
  it('those about courses were told from the others by a person', () => {
    const surekli = [...new Set(konular.map((x) => x.ozet))].filter((o) => !dersKurali(o));
    expect(surekli.sort()).toEqual([...SUREKLI].sort());
  });
  it('one that ends the enrolment is never closed, and none is closed during the courses', () => {
    for (const x of konular) {
      expect(kapaliKonu(x, false)).toBe(false);
      if (x.sonuc || kesenKosul(x.ozet)) expect(kapaliKonu(x, true), x.ozet).toBe(false);
    }
  });
});

describe('the conditions of the longest duration once the courses are finished', () => {
  const degerler = HEPSI.filter((x) => x.alan === 'azamiSure').flatMap((x) =>
    x.g.degerler.map((v) => ({ yer: `${x.id} ${x.d}`, v })),
  );
  it('none is lost, and none that ended the enrolment in sight is closed', () => {
    for (const { yer, v } of degerler)
      for (const kisa of [true, false]) {
        const once = kosulBol(v, kisa);
        const tez = kosulBol(v, kisa, true);
        expect([...tez.acik, ...tez.kalan, ...tez.son].sort(), yer).toEqual([...(v.kosullar ?? [])].sort());
        for (const k of once.acik.filter(kesenKosul)) expect([...tez.acik, ...tez.son], yer).toContain(k);
        // Those of the preparatory year stand behind every other one, in sight.
        expect(tez.acik.join('\n'), yer).not.toMatch(/^Bilimsel hazırlığa alındı/m);
      }
  });
  it.each(['hacettepe', 'deu'])(
    '%s: the right to the other diploma is seen before the preparatory year',
    (id) => {
      for (const v of bul(id, 'azamiSure', 'yl').degerler) {
        expect(kosulBol(v, true).acik.join()).not.toMatch(/tezsiz/);
        const { acik, son } = kosulBol(v, true, true);
        const yer = (r: RegExp) => [...acik, ...son].findIndex((k) => r.test(k));
        expect(yer(/tezsiz.*diploma/)).toBeGreaterThan(-1);
        expect(yer(/tezsiz.*diploma/)).toBeLessThan(yer(/^Bilimsel hazırlığa alındı/));
      }
    },
  );
  it('a condition that goes on with the one before it stays with it', () => {
    expect(
      kosulYerleri(['Teziniz reddedilirse tezsiz diploma isteyebilirsiniz.', 'Bunun için dilekçe verin.']),
    ).toEqual(['tez', 'tez']);
    const l: Deger['kosullar'] = bul('itu', 'azamiSure', 'yl').degerler[0]?.kosullar;
    const { acik } = kosulBol({ kosullar: l ?? [], oncelikli: 0 }, true, true);
    const i = acik.findIndex((k) => k.startsWith('Bunun için'));
    expect(acik[i - 1]).toMatch(/tezsiz.*diploma/);
  });
});
