# ADR-0050: Üniversite kuralları kaynaklı ve sürümlü bir veri kümesidir

- Tarih: 2026-12-30
- Durum: Kabul. Tarık 30 Aralık 2026'da öğrencinin üniversitesini ve bölümünü seçince kurallarını görmesini istedi; uygulama biçimi
  orkestranın kararıdır, geri alınabilir.
- İlgili: ADR-0041, ADR-0048, ADR-0049; `docs/yol-haritasi.md` bölüm 7 madde 5'in yerine geçer

## Bağlam

Yol haritası bugün yalnız YÖK'ün çerçeve yönetmeliğindeki üst sınırları bilir. Üniversite daha kısa süre, yayın şartı, benzerlik sınırı ya
da farklı bir teslim sırası koyabilir. Yanlış bir süre öğrencinin ilişiğinin kesilmesine yol açabilir; bu yüzden eksik kural, yanlış
kuraldan iyidir.

## Karar

1. Kurallar `content/kurum/` altında, üniversite başına bir dosyada durur. Her değerin yanında kaynak adresi, madde ya da sayfa, metinden
   birebir alıntı ve okuma tarihi vardır. Alıntısı kaynak metinde bulunamayan değer yayına girmez; bunu test denetler.
2. Her değer iki kez, birbirinden bağımsız okunur. İki okuma ayrılırsa değer yazılmaz, "enstitünüze sorun" denir.
3. Katmanlar: YÖK yönetmeliği, üniversite yönetmeliği, enstitü yönergesi ve tez kılavuzu, varsa anabilim dalı kuralı. Dar olan geçerlidir.
   Hangi katmanın okunduğu ekranda yazar; bölüm düzeyinde kural bulunamadıysa bu da söylenir.
4. Kapsam adım adım büyür. Bütün üniversiteler listede çıkar. Yönetmeliği okunmamış üniversitede YÖK'ün sınırları, resmî sayfanın
   bağlantısı ve öğrencinin kendi kuralını yazabileceği alan gösterilir. Okunmamış kural varmış gibi gösterilmez.
5. Veri 180 günden eskiyse ekranda uyarı çıkar. Süre gösterilen her yerde öğrenciden kuralı enstitüsünden
   doğrulaması istenir ve özetin yanlış, eksik ya da eski olabileceği söylenir (hukuk-uyum, 30 Aralık 2026: "son söz enstitünündür"
   sözü, karara karşı başvuru yolu yokmuş izlenimi verdiği için kalktı).
6. Seçim yalnız tarayıcıda saklanır. Hangi üniversitenin seçildiği sunucudan istenen dosya adından anlaşılmamalıdır; kural paketi tek parça
   yüklenir. Seçim, öğrenci ayrıca istemedikçe yapay zekâya gönderilmez.
7. Yönetmelikler resmî yayın organından ve üniversitenin kendi sitesinden okunur. Kimlik gizleyerek ya da engel aşarak veri alınmaz.
   Kural değerini yapay zekâ üretmez; ajan okuması alıntıyla ve ikinci okumayla doğrulanır.

## Sonuçlar

- Sözleşme ve veri tabanı değişmez; veri derlemeye girer, hesapsız yayınla uyumludur.
- Bakım işi doğar: her yarıyıl başında kaynaklar yeniden okunur.

## Uygulama notu (30 Aralık 2026, tez-danismani)

- Madde 3: anabilim dalı sorulmaz, çünkü o katmanda okunmuş kural yoktur; sayfa bunu söyler. İlk bölüm kuralı okununca soru geri gelir.
- Madde 4: öğrencinin kendi kuralını yazdığı yer "Enstitünüzün kuralları" kartıdır; okunmuş kural ilgili alanın altında görünür.
- Madde 6: tek parça, öğrenci üniversitesinin adını yazmaya başlayınca ya da kayıtlı bir seçim varken istenir; soruyu geçen öğrenci
  yalnız ad listesini indirir. Yalnız seçilen üniversiteyi indirmek seçimi sunucuya bildirirdi, bu yüzden yapılmadı. Sunucu bir üniversite seçildiğini
  anlayabilir, hangisi olduğunu anlayamaz; e2e üç ayrı seçimde aynı isteklerin gittiğini denetler.
- Haritada kuralın cümlesi ve ilişik sonucu açık, koşullar "Koşulları gör (n)" altında kapalıdır; kuralın ait olduğu soru ekranında açıktır.
  Bütün kurallar sayfasında yalnız öğrencinin şimdiki aşamasının kuralları açık başlar. İlişik uyarısı kapalı kartın başlığında da yazar.

## Uygulama notu (30 Aralık 2026, tez-danismani, iki parçalı paket)

- Madde 6: paket iki parçadır, ikisi de bütün üniversiteler için tek dosyadır. Cümleler, koşullar, kaynak adresi ve madde kural gösterilirken;
  alıntılar öğrenci "Metnin kendi sözü"nü ilk kez açınca iner. İnemezse kaynağın bağlantısı ve yeniden deneme düğmesi kalır.
- Bunun bedeli: okunmamış üniversitede açılacak alıntı yoktur. Alıntıyı açan öğrencinin, kuralı okunmuş üniversitelerden birini (bugün
  20) seçtiğini sunucu istekten anlayabilir; hangisi olduğunu anlayamaz. Alıntıyı açmayan öğrencide ilk parça herkes için aynıdır.
- Parçalar elle yazılmaz: `apps/web/scripts/kurum-paketi.ts` her derleme, tip denetimi ve testten önce `content/kurum`'dan
  `apps/web/dist/kurum/`'a üretir. Bir test iki parçanın birlikte kaynağın aynısı olduğunu denetler. Sayfada hiç gösterilmeyen
  alanlar (SHA-256 değerleri, `bakilan`, `uygulanir.alinti` gibi) `GITMEYEN` listesindedir ve öğrenciye gönderilmez.
- Yukarıdaki son maddenin yerine: haritada ve bütün kurallar sayfasında kartların hepsi kapalı başlar. Açılan kartta cümle, ilişik sonucu ve
  `oncelikli` kadar koşul görünür, kalanlar "Öbür koşullar (n)" altındadır; soru ekranında da böyledir. `oncelikli` yazmayan
  değerde haritada koşullar kapalı, öbür yerlerde açıktır.

## Uygulama notu (30 Aralık 2026, tez-danismani, üçüncü yürüyüş)

- Ayrım cümlesi `uygulanir.kime` ve `eksikler` sözünden okunur (`_cekirdek/kurum-ayrimi.ts`). Bugünkü bütün sözler ve okunan türleri
  `kurum-ayrimi.test.ts`'de tek tek yazılıdır; yeni ya da değişen söz testi düşürür, bir kişi okuyup ekler. Tarihle değişen kuralda
  bugün hangisinin yürürlükte olduğu söylenmez, metnin sözü yazılır.
- Kayıt tarihi yalnız sınırın iki yanında da metin varsa bir kez sorulur; cevap `kazu.kurum.v1` içindedir, yedeğe girmez,
  değiştirilebilir. Öbür metin silinmez, "Size uygulanmayan metin" altında kapalı durur. Son gün hesabı cevaba bakmaz.
- Teslim için son gün ulusal ve üniversite süresinin kısa olanıdır, nedeni yanında yazar. Üniversitenin süresi sayı değilse ulusal süre durur.
- Bir aşamanın kuralı yalnız bir soruda açıktır (kabulde ciltli kopyalar, düzeltmede karar), öbürlerinde tek satır bağlantıdır. O tek ekran
  ADR-0048'in 1334 px sınırını aşar: Hacettepe'nin iki metniyle 375 px'te ciltli kopyalar 2891, düzeltme kararı 2652 px. Soru ve düğmesi
  kuralın üstündedir.
- Dersleri biten öğrencide teze ilişkin koşullar öne geçer; ilişik kestiren koşul açık kalır.
