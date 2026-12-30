# Yol haritası

Tarih: 30 Aralık 2026. Hazırlayan: orkestra. İşlerin güncel sırası buradadır; plan.md bölüm 17.2 ve 18.2'nin yerini alır.
Dayanak: [docs/uzmanlik](uzmanlik/README.md) altındaki kaynaklı araştırma ve [review.md](../review.md).

## 1. Özet

Kazuist'in tek işi var: yüksek lisans ve doktora öğrencisini konu seçiminden savunmaya kadar yolunu kaybetmeden götürmek.
Bugün yolculuğun iskeleti çalışıyor (`/kazu` ve `/kazu/yol`), ama site yayında değil ve danışmanlık henüz güvenilecek
derinlikte değil. Sıra şöyledir:

1. **Güven.** Yanlış ya da yarım cevap, kaybolan metin ve öğrenciyi disiplin riskine sokan davranış kalmaz.
2. **Kapalı prova.** Gerçek sunucuda, az sayıda gerçek öğrenciyle.
3. **Yayın.** Ücretsiz, öğrencinin kendi OpenRouter anahtarıyla.
4. **Derinlik.** Kaynakça, üniversite kural paketleri, alanlara göre danışmanlık.
5. **Genişleme.** Hukuk derlemi, atıf ağı, HMGS, iOS.

Bir aşamanın ölçütleri karşılanmadan sonrakine geçilmez. Yeni özellik fikri, bu sırayı bozmuyorsa listeye girer.

## 2. Bugün gerçekte ne var

Tarih: 30 Aralık 2026.

| Alan | Durum | Kanıt ya da eksik |
|---|---|---|
| Kod tabanı | Sağlam | `main` b6eb46c9; sıradaki paket PR #214 |
| Tez yol haritası | Çalışıyor | Konu bulmadan savunma sonrasına kadar; beş yapay zekâ öğrencisi iki kez yürüdü. Hiçbir gerçek öğrenci denemedi |
| Üniversite kuralları | Yirmi üniversite, tek tek kaynaklı | Dört denetim: yanlış sayı 0; son örneklemde 50 kuralda bir yanıltan eksik bulundu ve düzeltildi. Bakım: [universite-kurallari.md](runbook/universite-kurallari.md) |
| Yazım masası | Çalışıyor | Dipnot, içindekiler, yedek ve Word çıktısı var; çıktı Microsoft Word'de açılıp denetlenmedi |
| Kazu'nun yorumu | Gerçek modelle ölçüldü, "deneme" etiketli | Kusurun yerini 21'de 18-19 buluyor; temiz taslakta gereğinden çok yorum yazıyor (2,75-3, eşik 1). İki insan okur etiketlemedi (ADR-0049) |
| Hesap, ödeme, arama | Yazıldı, ilk yayında kapalı | Hesap barındırma ve hukuk kararlarını, arama derlemi bekliyor |
| Canlı site | Yalnız karşılama sayfası | Sunucu alınmadı |
| Hukuki metinler | Hesapsız yayına göre dokuz taslak | Künye bilgisi, hukukçu cevabı ve onay bekliyor |

## 3. "Mükemmel" ne demek

Duyguyla değil, bu ölçütlerle karar verilir; ölçülmeyen madde geçmedi sayılır. Bugün 1 ve 5 ölçülmedi, 2 ve 3 iki insan okuru bekliyor.

| # | Ölçüt | Eşik | Nasıl ölçülür |
|---|---|---|---|
| 1 | Acemi öğrenci bugünkü işini bulur | 5 öğrenciden 5'i, yardımsız, 3 dakikada | Kapalı provada gözlem |
| 2 | Kazu en önemli kusuru yakalar | 21 engelleyici kusurdan en az 18'i | `eval/danisman`, 33 örnek, iki insan okur |
| 3 | Kazu uydurmaz ve yerine yazmaz | Uydurma kaynak 0, hazır araştırma sorusu 0 | Aynı küme, süzgeç sonrası |
| 4 | Metin kaybolmaz | Sınanan senaryolarda kayıp 0 | Sekme çakışması, kapanma, dolu depo, cihaz değişimi |
| 5 | Word dosyası düzeltme istemez | Üç kurumun biçim denetiminde 0 hata | Üretilen dosya ile kılavuzun karşılaştırılması |
| 6 | Herkes kullanabilir | axe 0 ciddi ihlal, yalnız klavyeyle baştan sona | e2e ve elle deneme |
| 7 | Kurum kuralına aykırı gönderim olmaz | "İzin yok" cevabında dış istek 0 | Otomatik test |

2 ve 3'teki sayılar başlangıç değeridir; ilk ölçümden sonra gerekçesiyle değişir.

## 4. Araştırmanın değiştirdiği kararlar

On alanda birincil kaynak okundu; davranışı değiştiren iddialar orkestra tarafından kaynağından yeniden açıldı. Sırayı
değiştirenler:

1. **Tez yazdırma artık suç ve ücretsiz olması korumuyor.** 2547 sayılı Kanun Ek Madde 47 (30 Temmuz 2026'da eklendi): başkası
   adına, kısmen de olsa tez üretene ya da buna aracılık edene adli para cezası. Kazu'nun "soru sorar, cümle yazmaz" kuralı bu
   yüzden yalnız pedagojik değil hukuki sınırdır: hazır cümle, başlık, araştırma sorusu ve özet üretilmez. "Sanal danışman" ve
   "tez danışmanlığı" sözü avukat cevabına kadar arayüzde ve tanıtımda kullanılmaz; amaç değişmez, adı dikkatle konur.
2. **Üniversite, taslak yüklemeyi yasaklamış olabilir.** Hacettepe'nin Şubat 2026 rehberi taslak tezlerin yapay zekâ aracına
   yüklenmesini "kesinlikle" yasaklar; Ankara Üniversitesi beyanı zorunlu kılar ve yalnız anonim bölüme izin verir. Bugün ürün
   bunu sormadan gönderiyor. Öğrenci farkında olmadan kural çiğneyebilir.
3. **Kazu'nun cevabı yarıda kesilebilir ve bunu kimse görmez.** Önerilen model öntanımda düşünür ve düşünme, cevap sınırını
   tüketir. Kod bunu bilmiyor, yarım cevabı tam gibi gösteriyor.
4. **Safari taslağı silebilir.** Siteyle yedi gün etkileşim olmazsa tarayıcıdaki kayıt gider. İndirilen ve geri
   açılabilen yedek (1.4) yayın koşuludur; hesapta saklama avukat cevabıyla açılır.
5. **Etik izin adımı yok.** Anket ya da görüşme yapacak öğrenci izni veri toplamadan önce almalı; sonradan alınamaz. Yolculuk
   bunu söylemiyor.
6. **Yol haritası yeni gelen öğrenciyi boşuna korkutuyor.** İkinci yarıyıldaki yüksek lisans ya da üçüncü yarıyıldaki doktora
   öğrencisi, danışmanı atanmış olsa bile ilk açılışta "son süre geçmiş görünüyor" uyarısı görür; çünkü ürün hangi aşamaların
   bittiğini sormadan süre hesaplar.
7. **Danışmanlıkta en iyi kanıtlı kural zaten bizde.** Hazır cevap vermemek. Bir deneyde hazır cevap veren araç
   kaldırılınca öğrenciler hiç kullanmayanlardan yüzde 17 daha kötü sonuç aldı. Bu kural gevşetilmez.
8. **Tez biçiminde ortak öntanım yok.** On iki enstitü kılavuzunda dokuz ayrı kenar boşluğu kümesi var; Atatürk Üniversitesi'nde
   atıf sistemi anabilim dalına göre değişiyor. Kural paketi enstitü ve anabilim dalına bağlanır. Beş kılavuz YÖK'ün 250
   kelimelik özet sınırını aşar; bu yüzden enstitü nüshası ile YÖK nüshası ayrı çıktıdır.
9. **Aydınlatma metni için onay istenemez.** Kurul'un 2026/347 sayılı ilke kararı (RG 24.3.2026) bunu yaygın hata sayar. Kayıt
   formu koşul kabulü ile "aydınlatmayı okudum" beyanını tek kutuda topluyor; metin güncellenince çıkan hatırlatma ise
   aydınlatma için de "onaylayın" diyor. Koşul kabulü, aydınlatma ve pazarlama izni üç ayrı öğe olur.
10. **DergiPark, TR Dizin ve YÖK Tez Merkezi'ne sunucudan gidilmez.** Koşulları ya da engelleri izin vermiyor. Türkçe aramada en
    isabetli yer yine de orasıdır; ürün öğrenciyi doğru sorguyla oraya götürür, künyeyi Crossref'ten tarayıcıda doğrular.
11. **Yüklü sürümlerde bilinen açıklar vardı.** Node 26.12.0 uzaktan çökertilebiliyordu (CVE-2026-143945); 1.0 ile kapandı.

## 5. İş paketleri

Her paketin sahibi, yolları, ölçütü ve bağımlılığı vardır. Ajan işe `docs/uzmanlik/README.md` ve kendi uzmanlık dosyasıyla
başlar, dalını `origin/main`'den açar. Aynı anda en fazla üç ya da dört ajan çalışır ve hiçbiri diğerinin dosyasına dokunmaz.

### Aşama 1: güven (yayından önce)

| Paket | Sahip | İş | Biter sayılır | Bekler |
|---|---|---|---|---|
| 1.0 Güvenlik sürümleri | orkestra | Node 26.15.1, Next.js 16.5.3, Valkey 9.0.9; CI ile üretim aynı Node sürümü | **Birleşti** (PR #141, 25 Aralık 2026) | |
| 1.1 Güvenilir cevap | yz-gecidi | Düşünme ayarı ve cevap sınırı; yarım cevabı tanıma; 402, 403 ve 503 için ayrı ve doğru mesaj; görünmez karakter temizliği; künyeyi plaka sanan maske kuralı; "cihazda sakla" seçeneğinin kalkması | Her durum için test ve Türkçe mesaj; yarım cevap hiçbir zaman tam görünmez. **Birleşti** (PR #147, ayrıntı #144); gerçek anahtarla denenmedi | |
| 1.2a Öğrenciyi riske sokmayan yolculuk | tez-danismani | İlk gönderimden önce üniversitenin yapay zekâ kuralı sorusu; "İzinler" aşaması; kurulumda "hangilerini bitirdiniz" sorusu ve yanlış süre uyarısının kalkması; dürüst beyan taslağı | "İzin yok" cevabında dış istek 0; aşama durumu sorulmadan kırmızı süre uyarısı 0; [tez-danismani.md](uzmanlik/tez-danismani.md) ölçüt 1 ile 5 ve 8'in ilgili maddeleri. **Birleşti** (PR #147, ayrıntı #145) | |
| 1.2b Eksik aşamalar | tez-danismani | Yüksek lisans önerisi; süreden sayılmayan yarıyıl; öneri ve izleme ret sonuçları; enstitü kuralları kartı; alan seçimi; DergiPark, TR Dizin ve YÖK için "orada aç" bağlantıları | **Birleşti** (ayrıntı #155); ölçüt 7 canlı koşu ve iki okur bekler | 1.2a |
| 1.3 Gerçek Word dosyası | yazma | Dipnot, sayfa numaralı içindekiler, Roma ve Arap sayfa numaraları (iç kapak ve onay sayfası numarasız), kalıcı paragraf kimliği, bilinmeyen içerikte sessiz kayıp yerine hata | [yazma.md](uzmanlik/yazma.md) kabul ölçütleri 1, 2 ve 8. **Birleşti** (PR #147, ayrıntı #146); ölçüt 2'nin Word maddesi bekliyor (`eval/rules/el-kontrol-kaydi.md`) | |
| 1.4 Kaybolmayan metin | yazma | İki sekme kilidi, tarayıcı veri tabanına geçiş, indirilebilir ve geri açılabilir yedek, kayıp riski uyarısı | **Birleşti** (ayrıntı #152): dört kayıp senaryosunda kayıp 0; Safari ve gerçek telefon denenmedi | 1.3 |
| 1.5 Danışmanlık ölçümü | tez-danismani | `eval/danisman`: 33 taslak, 60 kusur (ilk hâli 30 ve 54), etiketleme kılavuzu, anahtarsız ölçüm betiği, canlı koşu betiği | **Canlı koşu yapıldı** (30 Aralık 2026, yz-gecidi/ilk-olcum): yer sayıları ve "deneme" hükmü `docs/uzmanlik/yz-gecidi.md`'de; bölüm 3'teki eşikleri iki insan okur dolduracak | 1.1, 1.2a |
| 1.6 Hesap sağlamlığı | kimlik | E-posta zaman aşımı ve şifreli bağlantı zorunluluğu; e-posta doğrulama adımı; yaygın parola reddi | Yanıt vermeyen sunucuda 15 saniyede açık hata; en yaygın 20 parola reddedilir. **Birleşti** (PR #147, ayrıntı #143); gerçek sağlayıcıyla denenmedi | |
| 1.6b Rıza ekranı | mimar, sonra kimlik | Koşul kabulü (18 yaş beyanıyla), aydınlatma ve pazarlama izninin ayrılması; "beni hatırla" seçimi | **Birleşti** (ayrıntı #153): aydınlatmaya bağlı "onay" sözü 0; önceden işaretli kutu 0 | `consentKinds` sözleşme değişikliği (ADR) |
| 1.7 Yayın kapısı `/kazu`'yu ölçsün | kalite-guvenlik | `/kazu` ve `/kazu/yol` axe, CSP, yetki ve Lighthouse listelerine; LCP eşiği yayını durdursun | Dört listede de var ve yeşil. **Birleşti** (#162) | 1.2a, 1.3 |
| 1.8 Dar yayın ve ilk beş dakika | on-yuz (kabuk, gizleme), yazma (masa, telefon), tez-danismani (yol), seo (dizin) | Derlemsiz açılışta `/ara`, `/yazma`, `/tespit` gizlenebilsin; `/kazu`'nun başlığı ve açıklaması sunucuda basılsın; girişte tek soru; telefonda Kazu panelinin yazıyı örtmemesi; araç çubuğu klavye kalıbı; ana sayfadan ürüne görünür yol | 375x667'de klavye açıkken en az 5 satır taslak; düğmeler en az 44 px; betik kapalıyken `/kazu`'da 1 h1 ve en az 120 kelime; ana sayfadan 1 tıklama. **Birleşti** (#162); gerçek telefon ve Safari denenmedi | 1.2a, 1.3 |
| 1.9 Yazım motoru kararı | mimar | ADR-0040 ve plan.md:384: AGPL'li citeproc-js yerine BSD lisanslı `citeproc`; `karar` ve `mevzuat` düğümleri | **Karar verildi** (ADR-0045 kabul edildi, 25 Aralık 2026; PR #148) | |

### Son sıra: heyet kararı (26 Aralık 2026)

Dört uzman (bağımsız denetçi, tez danışmanı, akademik yazım uzmanı, acemi öğrenci sınaması) ürünü birbirinden habersiz inceledi,
sonra tez danışmanı ile denetçi on önermeyi tartıştı. Aşağıdaki sıra orkestra kararıdır ve kalan 1.x işlerinin yerine geçer.
Uzmanların hiçbiri gerçek öğrenci, gerçek model cevabı, gerçek Safari ya da gerçek Word panosu görmedi.

| # | İş | Sahip | Biter sayılır | Bekler |
|---|---|---|---|---|
| H1 | Kapalı saklama ucu 404, e-posta tavanı, başvurunun insana ulaşması, silinen hesabı 14 gün içinde geri açma | kimlik | Her madde testli; runbook ilk yöneticiyi ve başvuru cevabını anlatır. **Birleşti** (#171). | |
| H2 | Word'den yapıştırma bozmasın; beş başlık düzeyi | yazma | Dipnot dipnot kalır, silinen metin ve yorum gelmez, çevrilemeyen her tür sayıyla söylenir; iki tarayıcı motorunda test. **Birleşti** (#171). | |
| H3 | Yolculukta yanlış yönlendirme: izleme raporu, veri kaynağı sorusu (beş seçenek, çoklu), savunma kapısı, alan yoksa nötr metin | tez-danismani | Eski kayıt açılır; "izin beklemezsiniz" 0; savunma metni kurum yasağında, "bilmiyorum"da ve ücretsiz modelde gönderilmez. **Birleşti** (#164). | |
| H4 | Kazu'nun süzgeci ve kullanım kaydı | yz-gecidi | Kuralı yazmayanın örneklerinde ölçülür; iptal edilen gönderim de kayda girer; son kabul gerçek model cevabıyla (1.5). **Birleşti** (#171, #172). | |
| H5 | `/ara`, `/yazma`, `/tespit` ve kaydettiklerim ilk yayında sayfası ve ucuyla kapalı; ana sayfada ürünün ne olduğu | on-yuz | Dar yayında 404'e giden iç bağlantı 0; ana sayfada kaydırmadan ne olduğu okunur. **Birleşti** (#171). | H1 |
| H6 | Tek düzeltme listesi (danışman, komite, jüri) ve masa ile yolun birleşmesi: yedek, soru aktarımı, "sıradaki iş", anahtar sayfasından dönüş | tez-danismani, on-yuz | Liste modele gitmez (test); yalnız yol haritası dolu tarayıcının yedeği başka tarayıcıda açılır. **Birleşti** (#171). | H3 |
| H7 | "Veri toplama ve çözümleme" aşaması, yöntem ailesi ve sabit alan soruları | tez-danismani | Yalnız yayımlanmış metinle çalışana "Kaynak toplama ve çözümleme" olarak çıkar (#182; ilk hâli çıkmıyordu); modele hiçbir alanı gitmez; bitmiş yolculuk geri çağrılmaz. **Birleşti** (#176). | H3, H6 |
| H8 | Hukuki metinlerin, envanterin ve runbook'un tek yeni sürümü | hukuk-uyum | Her söz bir teste ya da komuta bağlı; hazır cümle ve maskeleme sözleri gerçeği söyler. **Birleşti** (#176); metinler taslak, onay bekliyor. | H1-H7 |
| H9 | İkinci bağımsız denetim | bagimsiz-denetci | Kritik ve yüksek 0. **Bitti:** kritik 0, yüksek 0 (düzeltmeler #180; kapandığını aynı denetçi doğruladı). | H1-H8 |
| H10 | Gerçek anahtarla ölçüm ve kapalı prova | orkestra | Bölüm 3'teki ölçütler | anahtar, sunucu, öğrenciler |

Takvim sıkışırsa önce H7 düşer. **Yayından sonra, bu sırayla:** OpenRouter'a tek tıkla bağlanma (4.3); Word dosyasını tarayıcıda salt
okunur açma ve danışman yorumlarının listeye akması; geriye sayan takvim ve ret sonrası dönüş; dosyadaki DOI'leri doğrulama (4.1'in
yerine); kılavuz denetçisi (4.2'nin yerine, "uygun" hükmü vermez); ölçümden sonra alana göre istem eki (4.4'ün kalanı).
**Çıkarıldı:** 4.6 ("kaynak önermez" sözüyle çelişir), 4.7 (Word çıktısı var, ikinci sunucu boyutu ister), tarayıcıda Pandoc denemesi.

Provada ilk sorulacak soru: "Tezinizin güncel kopyası şu an hangi programda?" Word dosyası açma işinin yeri cevaba bağlıdır.

### Eleştiri turu (27-28 Aralık 2026)

Beş yapay zekâ uzmanı (UX, araştırma yöntemi, kötüye kullanım, rakip ve strateji, tez danışmanı) ürünü yıkıcı gözle okudu, on
önermeyi tartıştı; düzeltmelerden sonra UX ve yöntem uzmanı ile bağımsız denetçi yeniden okudu. İkinci okumada denetçi kritik ve
yüksek bulgu yazmadı; yöntem uzmanı bir kritik, UX uzmanı üç yüksek bulgu yazdı. Hiçbiri gerçek kullanıcının yerini tutmaz.

| # | İş | Sahip | Durum |
|---|---|---|---|
| E1 | İzin sırası, yayımlanmış kaynakla çalışan öğrenci | tez-danismani | Birleşti (#182) |
| E2 | Ana sayfa, menü, dönen öğrenci, anahtar ve fiyat sayfası | on-yuz | Birleşti (#186) |
| E3 | Konu bulma, Kazu'nun sınırları, kişisel bilgi maskesi, ekranda tek soru (ADR-0048) | tez-danismani, yz-gecidi | Birleşti (#185) |
| E4 | Ölçüm kümesine altı yöntem kusuru | yz-gecidi | Birleşti (#189) |
| E5 | İzin uyarısı bütün izinler gelmeden kalkmaz; konu bulmanın kapısı, cevapların taşınması, danışman listesinin indirilmesi | tez-danismani | Birleşti (#194) |
| E6 | Maskede çakışan parça, süzgeç kaçakları | yz-gecidi | Birleşti (#185, ayrıntı #190) |
| E7 | Yöntem içeriğinin kalanı; alt soru, veri, araç ve çözümleme tablosu; soru değişince izin ve planı yeniden sorma; bulguyu yorumdan ayırma | tez-danismani | Birleşti (#194); "evet ya da hayır" ölçütü istemden kalktı, nitel örneklem etiketi değişti (yz-gecidi/ilk-olcum) |
| E8 | Ana sayfanın telefonda açılışı 2,5 saniyenin altına | on-yuz | Birleşti (#194, ayrıntı #193): yerel ölçümde 2,92'den 2,64 saniyeye indi, hedef tutmadı; kalan pay ortak betiklerde, yayını durdurmaz |
| E9 | WebKit'te bitmeyen yenileme | tez-danismani | Birleşti (#194, ayrıntı #195); Safari uygulamasında ve iPhone'da denenmedi |
| E10 | Kapanış denetimi ve düşük bulgular | bagimsiz-denetci, tez-danismani | Kritik, yüksek ve orta 0; düşük bulguların düzeltmesi #196 |

Provada ek ölçüt: beş öğrenciden en az üçü 14 gün içinde kendiliğinden döner, en az ikisi çıktıyı danışmanına gösterir. Tek tıkla
OpenRouter bağlantısının (4.3) yayından önceye alınıp alınmayacağına, provada anahtar adımında takılan öğrenci sayısıyla karar verilir.

### Hesapsız yayın ve üniversite kuralları (29-30 Aralık 2026)

| İş | Durum |
|---|---|
| Hesapsız ilk yayın (ADR-0049) ve yayın denetimi | Birleşti (#203, #207); sunucuya bağlı maddeler ancak sunucuda kanıtlanır |
| İlk ziyaretin yeniden kurulması, ana sayfa hızı | Birleşti (#207, #210); yerel telefon ölçümü 2,34 saniye |
| Yirmi üniversitenin kuralları (ADR-0050), yarıyıl takibi, dört jüri kararı, yenilemede masa | PR #214 |
| Kalan yirmi altı üniversite | Yayından sonra (`eval/kurum/sirada.json`) |

### Aşama 2 ve 3: prova ve yayın

| Paket | Sahip | İş | Biter sayılır | Bekler |
|---|---|---|---|---|
| 2.1 Küçük kurulum | altyapi | Yalnız gereken servislerle, 8 GB sunucuya sığan kurulum; yedek süresinin altı aydan 30 günün altına inmesi; kurulum ve yedek belgeleri | Provada bellek 5 GB altında, geri yükleme tatbikatı başarılı, en eski yedek 30 günden genç | sunucu; yerel kısmı bitti (#158): CI provasında 325 MB, geri yükleme ve sunucu kaybı tatbikatı geçti; 24 saatlik sunucu ölçümü yapılmadı |
| 2.2 E-posta | altyapi, kimlik | SPF, DKIM, DMARC, gerçek kutulara teslim denemesi | Gmail, Outlook ve en az üç üniversite kutusunda 4 akış 4 başarı | sağlayıcı, DNS onayı |
| 2.3 Hukuki uyum | hukuk-uyum | Platform yapay zekâsı bölümlerinin çıkması; "onay" sözünün aydınlatmadan ayrılması; yedek süresi, çerez ve AB geçiş süresi düzeltmeleri; Ek Madde 47 sınırının ADR-0041'e önerilmesi; avukat cevapları gelene kadar geçerli kuralların uygulanması | [hukuk-uyum.md](uzmanlik/hukuk-uyum.md) ölçüt 1 ile 11; avukat cevapları işlendi, Tarık onayladı | avukat. Metin düzeltmeleri bitti, metinler taslak (25 Aralık 2026) |
| 2.4 Öğrenci denemesi (kapalı provadan ayrı; koşulları `docs/runbook/ilk-kurulum.md`) | orkestra, kalite-guvenlik | Beş lisansüstü öğrencisi, en az iki farklı alan; yolculuğun ilk iki aşaması ve bir bölüm taslağı | Bölüm 3'teki yedi ölçütün yedisi ölçüldü | 1.x, 2.1, 2.2 |
| 2.5 Bağımsız denetim | bagimsiz-denetci | Güvenlik, hukuki metin ile ürünün tutarlılığı, danışmanlık sınırları | Kritik ve yüksek bulgu 0 | 2.4 |
| 2.6 Yayın | altyapi, seo | DNS, dizine açılma, izleme, geri alma provası | `/kazu` dizine açık ve site haritasında; geri alma provası 10 dakikada; ilk gün listesi ([seo.md](uzmanlik/seo.md)) tamam | Tarık'ın açık onayı |

### Aşama 4: derinlik

| Paket | Sahip | İş | Bekler |
|---|---|---|---|
| 4.1 Kaynakça (26 Aralık: daraldı: dosyadaki DOI'leri doğrula) | yazma, veri-toplama | İlk dilim: DOI ile künye getirme ve geri çekilmiş yayın uyarısı (tarayıcıdan, Crossref); sonra Zotero ve İSNAD dipnotu | WASM denemesi (ilk dilim beklemez) |
| 4.2 Üniversite kural paketleri (26 Aralık: daraldı: kılavuz denetçisi) | yazma | Atatürk SBE (hukukta İSNAD dipnotu), İTÜ, Yıldız Teknik SBE; anahtar enstitü ve anabilim dalı; her değer kılavuz sayfasıyla kaynaklı; enstitü nüshası ve YÖK nüshası | 1.3; insan onayı |
| 4.3 Tek tıkla bağlanma | yz-gecidi, kimlik | Anahtar yapıştırmak yerine OpenRouter'a bağlan (PKCE); anahtar kalıcı depoda durmaz | 1.1 |
| 4.4 Alan danışmanlığı | tez-danismani | Sosyal bilim, sağlık, mühendislik, eğitim ve beşerî bilimler için ayrı soru setleri; her alanı bir danışman okur | 1.5 |
| 4.5 Rehber ve yolculuk bağı | icerik, tez-danismani | Her aşamadan ilgili rehber adımına geçiş; eksik beş rehber | 1.2b |
| 4.6 "Bu iddiaya kaynak ara" (26 Aralık: çıkarıldı) | casuist, tez-danismani | İddiadan aramaya, bulunan kaynaktan metne dönüş | 4.1 |
| 4.7 Baskı görünümü (26 Aralık: çıkarıldı) | yazma, altyapi | Word ile aynı kuraldan PDF önizleme | 4.2, 16 GB sunucu |

### Aşama 5: genişleme (şimdi başlanmaz)

Hukuk derlemi ve gömme modeli, atıf ağı, HMGS ve pratik, Kalemcik, iOS, ödeme. Her birinin beklediği karar kendi uzmanlık
dosyasında yazılıdır. Beklerken yalnız hata düzeltmesi yapılır.

## 6. Yalnız Tarık'ın yapabileceği işler

Tek liste budur; başka belgedeki "Tarık'tan gerekenler" bölümleri buraya bağlanır. İlk yayın hesapsızdır
([ADR-0049](adr/0049-hesapsiz-ilk-yayin.md)); numaralar eskisiyle aynıdır.

### A. İlk yayın için

| # | İş | Nerede | Neyi açar |
|---|---|---|---|
| 0 | Alan adının otomatik yenilemesinin açık olduğunu görmek (24 Şubat 2027'de bitiyor) | https://www.turkticaret.net, alan adı yönetimi | Adresin elde kalması |
| 1 | Yapıldı: OpenRouter anahtarı `~/Desktop/kazuist-openrouter-test.txt` dosyasında | | Kazu'nun gerçek modelle ölçümü (1.5, bölüm 3) |
| 4 | Açık kalan dört soruya hukukçudan evet ya da hayır cevabı almak | `~/Desktop/kazuist-avukata-kisa-sorular.md` | 7. iş |
| 5 | Sunucu satın almak (Hetzner Cloud, Nürnberg); IP'yi `~/Desktop/kazuist-uretim.txt` dosyasına yazmak. Yedek deposu gerekmez | https://console.hetzner.com, "Servers"; ayrıntı `docs/runbook/ilk-kurulum.md` adım 0 | Kapalı prova |
| 5b | Coolify'da ilk hesabı açmak, iki adımlı doğrulamayı kurmak, API anahtarını `~/Desktop/kazuist-coolify.txt` dosyasına yazmak | Orkestra "tünel açık" deyince; ayrıntı `docs/runbook/ilk-kurulum.md`, "Tarık'tan gerekenler" 3 | Kapalı prova |
| 6 | `teknoloji@kulular.com` kutusunun sağlayıcısını ve ülkesini, kutuyu her gün kimin okuyacağını ve başvuru kaydının nerede duracağını söylemek | Yer: `content/hukuki/tr/aydinlatma.md` bölüm 4; `docs/runbook/basvurular.md` | 7. iş |
| 7 | Dokuz hukuki metni ve künyeyi onaylamak. Künyede sorumlu kişinin adı soyadı zorunludur; vergi ve KEP bilgisi yoksa satırları silinir. Onay şu sözleri de kapsar: başvuruya 30 gün, kaldırma talebinde 72 saat, erişilebilirlik bildirimine 10 iş günü, başvuru kaydına üç yıl | `content/hukuki/tr/`: uyari, aydinlatma, gizlilik, cerezler, kosullar, yapay-zeka, basvuru, kaldirma, erisilebilirlik | Yayın |
| 8 | DNS değişikliğine onay: prova alt alanı; yayın günü `kazuist.com` ve `www`, Cloudflare vekili kapalı | https://dash.cloudflare.com, kazuist.com, DNS, Records; `docs/runbook/dns-yedek.md` | Prova ve yayın |

### B. Hesaplı yayına ertelendi

| # | İş | Nerede |
|---|---|---|
| 2 | Hetzner'e KVKK Standart Sözleşme 2'yi imzalayıp imzalamadığını sormak; barındırma yerini yeniden kararlaştırmak | `docs/kvkk/hetzner-standart-sozlesme-bildirimi.md`; ADR-0049 madde 7 |
| 3 | Aynı soruyu e-posta ve yedek sağlayıcısı adaylarına sormak | `docs/runbook/yedek.md` |
| 6 | E-posta gönderim sağlayıcısını seçmek; `STAFF_NOTICE_EMAIL` | `docs/runbook/basvurular.md` |

### C. Yayın kararı

| # | İş | Nerede | Neyi açar |
|---|---|---|---|
| 9 | Beş lisansüstü öğrencisi ve iki okur danışman bulmak | Koşullar: `docs/runbook/ilk-kurulum.md` bölüm 7 | Bölüm 3'teki 1, 2 ve 3. ölçüt |
| 10 | Yayın günü: DNS geçişine ve sitenin herkese, sonra arama motorlarına açılmasına ayrı ayrı onay | `docs/runbook/ilk-kurulum.md` bölüm 8 | Yayın |

### D. Kısa kararlar ve elle denemeler

| # | İş | Öneri |
|---|---|---|
| 11 | ADR-0033 (tek sunucu, ayrı deneme sunucusu olmadan yayın) onayı | Onaylamak; kod ve runbook buna göre yazıldı |
| 12 | Yapıldı (30 Aralık 2026): süresi geçen `/lansman` kalktı, adres ana sayfaya yönlenir | Geri alınabilir |
| 13 | `~/Desktop/kazuist-ornek-tez.docx` dosyasını Word'de açıp içindekiler, dipnot ve sayfa numaralarına bakmak | Sonuç `eval/rules/el-kontrol-kaydi.md`'ye işlenir |
| 14 | Word, LibreOffice ve Google Dokümanlar'dan dipnotlu bir sayfayı `/kazu`'ya yapıştırmak; `/kazu`'yu gerçek telefonda ve Safari'de açmak | Otomatik testler gerçek panoyu ve gerçek telefonu sınamadı |
| 15 | Yayını beklemeyenler: Crossref ve OpenAlex kaynak onayı (`docs/kaynaklar/`); Hacettepe SBE, İstanbul SBE, Selçuk (Özel ve Kamu Hukuku) ve ODTÜ kılavuzlarının PDF'i (`eval/rules/kilavuz/`) | Yayından sonra |

## 7. Orkestranın verdiği varsayılan kararlar

İtiraz gelirse değişir; hiçbiri geri alınamaz değildir.

1. **Kurum kuralı sorusu:** "izin vermiyor" cevabında Kazu'ya gönderim kapanır, sabit soru listesi çalışır. "İzin veriyor, ama
   taslak yüklemeyi yasaklıyor" ve "bilmiyorum" cevaplarında tez metni (iddia kartı ve savunma cevapları dahil) kapalı, konu ve
   yeterlik soruları açık kalır; "bilmiyorum" ayrıca enstitüye sorma işini ve bilinen kuralların bağlantısını getirir.
   Gerekçe: disiplin riski öğrencinindir, ürün onu sessizce riske sokmaz. Savunma cevapları 26 Aralık 2026'da kapandı
   (`kararlar.md`); önceki hâli açıktı.
2. **Ücretsiz model** tez metni ve savunma cevapları için kapanır, konu ve yeterlik sorusunda açık kalır (26 Aralık 2026).
3. **Anahtar** bağlanma akışı (4.3) gelene kadar yalnız açık sekmede tutulur; "cihazda sakla" kalkar.
4. **Sunucu** için 8 GB'lık küçük kurulum hedeflenir; derlem yüklenince büyütülür.
5. **Üniversite adı** yolculukta zorunlu sorulmaz; kurum kuralını öğrenci girer, biz yalnız kaynağı okunmuş kuralı öneririz.
6. **Çıktı sınırı:** Kazu'nun verdiği hiçbir şey teze yapıştırıldığında tezin cümlesi olmamalıdır. Bu, kullanıcı istese de değişmez.
7. **Ad:** "sanal danışman" ve "tez danışmanlığı" sözü avukat cevabına kadar arayüze ve tanıtıma yazılmaz. Ürünün amacı ve iç
   belgelerdeki tanımı (ADR-0041) değişmez.
8. **Yeni ajan** `tez-danismani` yolculuğun ve Kazu'nun, `yazma` yazım motorunun sahibidir ([sahiplik.md](sahiplik.md)).

## 8. Çalışma düzeni

1. Orkestra paketi yazar, ajan yapar, orkestra farkı ve testleri okur, dört CI işi yeşilse birleştirir.
2. Aşama sonunda `bagimsiz-denetci` işi üretmemiş gözle bakar; kritik bulgu kalmadan sonraki aşamaya geçilmez.
3. Uzmanlık dosyası eskirse ajan işe başlamadan kaynağı yeniden okur ve dosyayı düzeltir.
4. Bu sayfa her aşama sonunda güncellenir; biten paket satırı PR numarasıyla kapanır.
