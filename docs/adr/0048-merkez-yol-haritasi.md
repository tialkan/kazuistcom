# ADR-0048: Tez öğrencisinin merkezi yol haritasıdır, ekranda tek soru durur

- Tarih: 2026-12-28
- Karar kodu: yok
- Kaynak: uzman heyetinin kullanım bulguları; `docs/kazu/danismanlik-ilkeleri.md`
- Durum: Kabul edildi (orkestra kararı, 28 Aralık 2026). Geri alınabilir: veri biçimi değişmedi
- İlgili kararlar: ADR-0041 (merkez `/kazu`; tez öğrencisi için değişir), ADR-0047 (dar yayın)

## Bağlam

ADR-0041 yazım masasını merkez yaptı, yol haritası ondan sonra geldi. Yol haritasında bir aşama her şeyi birden gösteriyordu:
375 px genişlikte aşamalar 3,5 ile 9,2 ekran boyu, 240 ile 780 kelimeydi (28 Aralık 2026 ölçümü, 667 px'lik ekran). Tezine yeni
başlayan öğrenci o an ne yapacağını bu yığından kendisi bulmak zorundaydı. Yazım, tezin on iki aşamasından yalnız biridir.

## Karar

1. Tez öğrencisinin merkezi `/kazu/yol`'dur. Sayfa tek bir işle açılır; aşamalar, dönem işleri, enstitü kuralları ve yedek onun
   altında kapalı durur.
2. Aşama, en çok beş soru ekranından oluşur. Ekranda bir soru, tek satırlık neden, alan ve tek birincil düğme vardır. Dayanak, soru
   listesi ve "Kazu'ya sor" kapalıdır. Bütün aşama istenirse tek listede açılır; bu, eski görünümdür.
3. Yazım masası "Araştırma ve yazım" aşamasının aracıdır ve oradan açılır. Tez olmayan metin masayı doğrudan açar.
4. "Düzeltme aldım" her aşamada görünür ve doğrudan listeye götürür. Bekleyen düzeltme varsa sıradaki iş odur.
5. Ekranların adresi `#asama/soru` biçimindedir. Yer yolculuk kaydına yazılmaz: sekmeler arası uyarıyı ve hesap kopyasını
   tetiklemez. Kayıt anahtarı ve biçimi değişmez; "danışmanıma soracağım" işareti `isler` içinde `sor.` önekiyle durur.
6. Yeni üç alan (`konu.alt`, `oneri.arac`, `oneri.yaklasim`; sonradan eklenenlerin listesi `YALNIZ_CIHAZDA`) yapay zekâya gönderilmez ve ekranda böyle yazar. Yönerge bir
   metindeki birden çok soruyu kusur sayar; alt sorular eklenince cevabın bozulup bozulmadığı `eval/danisman` ile ölçülmedi.

### Değişiklik, 30 Aralık 2026 (tez-danismani, ilk giren öğrenci)

- Madde 4 daraldı: "Düzeltme aldım", danışmanı olmayan ve listesi boş öğrencide görünmez, çünkü düzeltme isteyecek kimse yoktur.
  Danışman atanınca ya da listeye bir satır girince görünür. Aşama durumu hiç sorulmamış eski kayıtta eskisi gibi hep görünür.
- Madde 2'deki "tek satırlık neden" artık bitiş ölçütünü de söyler; başkasının cevabı gerekiyorsa kimin olduğu yazar. Her soruda
  yapay zekâsız çalışan kapalı bir "Takıldım" kutusu vardır. Kurulum da aynı ilkeyle ekran başına tek soru sorar.
- Doktorada dersler bitmiş, yeterlik açıksa sıradaki aşama konu değil yeterliktir. Kayıt değişmez, yalnız sıra değişir.

### Değişiklik, 30 Aralık 2026 (tez-danismani, ikinci yürüyüş)

- Madde 4 bir kez daha daraldı: düğmenin adı "Benden değişiklik istendi" oldu; öneri aşamasından önce, tez kabul ya da reddedilince ve
  listesi boşken görünmez. Aşama durumu sorulmamış eski kayıtta da aynı kural geçerlidir.
- Neden ve bitiş ölçütü yalnız soru ekranındadır. Haritanın kartında soru, son süre ve düğme durur.
- Jüri kararı bir dallanmadır: karar yok, kabul, düzeltme, ret. Son aşama yalnız kabulle biter; işaret tek başına yetmez. Düzeltmede
  teslim ve savunma tarihiyle birlikte yeniden açılır, ikinci savunmanın kararı ayrıca sorulur.
- En uzun süre bu yarıyıl doluyorsa ya da dolduysa ilk iş enstitüye gönderilecek sorudur; öğrenci sorduğunu söyleyince olağan iş döner.
- İki ekran boyu sınırının istisnası jüri kararının ekranıdır. 375 px'te üniversite seçilmemişken kabul 683, düzeltme 1057, ret 1876 px'tir;
  retteki sonuç, itiraz ve hazır sorular kapalı kutuya konmaz. Kuralı okunmuş on dokuz üniversitede, karar yazılınca açık gelen kural kartı
  birincil düğmenin altına eklenir: kabul 1209 ile 2401, düzeltme 1583 ile 2650, ret 2246 ile 3469 px (30 Aralık 2026 ölçümü).

## Sonuçlar

- Yeni soru `_cekirdek/yol-sorusu.ts`'e eklenir; `yol-sorusu.test.ts` her alanın ve işin bir ekranda olduğunu, beş ekran sınırını
  ve metinleri denetler. Boy sınırı `kazu-soru.spec.ts`'dedir.
- Haritadan masaya `/kazu#devam` ile geçilir. Taslak varsa açılır; yoksa ve okunan bir yolculuk varsa masa doğrudan yazmaya
  başlatır, tez türünü ve araştırma sorusunu yolculuktan alır. Adresi kendisi açan öğrenci ve yolculuğu olmayan ziyaretçi
  bilinen açılış ekranını görür (`kazu-masaya-gecis.spec.ts`).
- Geri dönüş: `YolHaritasi.tsx` içinde aşama düğmesini listeye bağlamak yeter; kayıtlar aynen açılır.
