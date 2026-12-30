# Yurt dışı aktarım envanteri ve kararları

TASLAK, Tarık onayı bekliyor. Sürüm: 2026-12-30 (taslak 7: hesapsız ilk yayın, ADR-0049; hesaplı düzenin satırları
ayrıldı; öncesi 2026-12-26, taslak 6).
Uyum garantisi vermez. Bu ajan hiçbir sözleşme imzalamaz, hiçbir kuruma bildirim göndermez.
Hetzner ile Standart Sözleşme 2'nin imza ve bildirim adımları: `hetzner-standart-sozlesme-bildirimi.md`.

## Dayanak (birincil kaynaktan, 12 Kasım 2026)

- 6698 sayılı Kanun m.9 (7499 sayılı Kanunla değişik, 2/3/2024), mevzuat.gov.tr PDF'i:
  - (1) yeterlilik kararı varsa ve m.5 veya m.6 şartlarından biri varsa aktarım yapılabilir; (2) yeterlilik kararını
    Kurul verir ve Resmî Gazete'de yayımlanır.
  - (4) yeterlilik kararı yoksa, m.5 veya m.6 şartlarından biri ve ilgili kişinin aktarılan ülkede haklarını kullanma
    ve etkili kanun yollarına başvurma imkânı bulunmak kaydıyla uygun güvencelerden biriyle: (a) kamu kurumları
    arası anlaşma ve Kurul izni, (b) bağlayıcı şirket kuralları, (c) Kurul'un ilan ettiği standart sözleşme,
    (ç) yazılı taahhütname ve Kurul izni.
  - (5) standart sözleşme imzadan itibaren beş iş günü içinde veri sorumlusu veya veri işleyen tarafından Kurum'a
    bildirilir.
  - (6) yeterlilik kararı ve uygun güvence yoksa yalnız arızi olmak kaydıyla (a) ilâ (f) halleri; (a) muhtemel
    riskler hakkında bilgilendirilmiş açık rıza.
- Kişisel Verilerin Yurt Dışına Aktarılmasına İlişkin Usul ve Esaslar Hakkında Yönetmelik, RG 10/7/2024, 32598
  (resmigazete.gov.tr özgün metni): m.14 standart sözleşme metni değiştirilmeden kullanılır (3); taraflarca veya
  yetkililerce imzalanır (4); imzaların tamamlanmasından itibaren beş iş günü içinde Kurum'a bildirilir, bildirimi
  kimin yapacağı kararlaştırılmamışsa veri aktaran yapar (5); bildirime imza yetkisi belgeleri ve yabancı dildeki
  belgelerin noter onaylı Türkçe çevirisi eklenir (6); bilgiler değişirse veya sözleşme sona ererse yeniden
  bildirilir (8). m.16/1 arızi aktarımı "düzenli olmayan, tek veya birkaç seferlik ve olağan faaliyet akışında
  bulunmayan" diye tanımlar.
- Kurul'un dört standart sözleşmesi (kvkk.gov.tr/Icerik/7929): Standart Sözleşme 1 veri sorumlusundan veri
  sorumlusuna, 2 veri sorumlusundan veri işleyene, 3 veri işleyenden veri işleyene, 4 veri işleyenden veri
  sorumlusuna. Kulular veri sorumlusu, Hetzner veri işleyendir: Standart Sözleşme 2.
- Bildirim yolları (kvkk.gov.tr/Icerik/8043, 25 Ekim 2024): Standart Sözleşme Bildirim Modülü
  (https://standartsozlesme.kvkk.gov.tr/), fiziki olarak veya KEP ile.
- Yeterlilik kararı: yok. Kurum'un "Yurt Dışına Aktarım" sayfası yeterli korumanın bulunduğu ülkeler için "Bu konuda
  Kurul tarafından henüz bir belirleme yapılmamıştır" diyor (kvkk.gov.tr/Icerik/2053, 25 Aralık 2026'da okundu).

## İlk yayın (hesapsız)

| Bileşen | Kişisel veri | Konum | Mekanizma | Karar ve yapılacak |
|---|---|---|---|---|
| Site (Hetzner Online GmbH, veri işleyen) | IP adresi ve tarayıcının istekle gönderdiği teknik bilgi, yalnız istek sürerken (envanter A1). Sunucuda saklanan kişisel veri yok | Falkenstein, Almanya | Yok. İmzalanmış standart sözleşme yoktur, bu yüzden hiçbir metinde varmış gibi yazılmaz. ADR-0049 madde 5 geçici işlemeyi ADR-0033 ön koşul 1'den istisna eder | Aydınlatma 2, 4 ve 5 ülkeyi, sağlayıcıyı ve işlemeyi yazar. Erişim kaydının kapalı olduğu provada ölçülür (docs/runbook/ilk-kurulum.md, bölüm 7). Sunucuda veri saklanmaya başlarsa bu satır biter, aşağıdaki tablo geçerli olur. Hetzner'in veri işleme sözleşmesi (AV) müşteri hesabından kurulur |
| Kurumsal e-posta kutusu (teknoloji@kulular.com) | E-postayla gelen KVKK başvurusu, kaldırma talebi ve öteki iletiler (envanter A2); kimlik numarası ve adres olabilir | [DOĞRULANACAK: sağlayıcı ve ülke, Tarık] | Kutu Türkiye'de ise aktarım yok; yurt dışında ise ayrı değerlendirilir | Sağlayıcı öğrenilince aydınlatma 4 ve 5 ile karşılaştırılır. Başvuru sayfası mektup yolunu ilk sıraya koyar ve kimlik numarasının sıradan e-postayla gönderilmemesini ister |
| Cloudflare | Vekil (proxy) kapalıyken ziyaretçi isteği Cloudflare'den geçmez; yalnız ad sunucusudur | Yurt dışı | Yok | ADR-0049 madde 6: yalnız DNS. 29 Aralık 2026'da bugünkü kazuist.com yanıtında `server: cloudflare` ve `cf-ray` vardı, yani vekil açıktı. Yeni sitede kapalı olduğu yanıt başlığından ölçülür. Açık kalacaksa bu satır, ADR-0049 ve aydınlatma 4-5 güncellenir |
| YZ sağlayıcısı, "Kazu'ya sor" (OpenRouter, Inc.; `/kazu` ve `/kazu/yol`, yalnız BYOK istemci modu; envanter satır 33) | Serbest tez metni gider. Tarayıcı yalnız tanıdığı biçimdeki tanımlayıcıları ve adları, doğum tarihini, kapı numaralı adresi ve önünde ne olduğu yazan öğrenci, hasta, protokol ya da sicil numarasını maskeler; karar veremediği sözcükleri öğrenciye sorar. Yazar ve kurum adları ile dosya numarası maskelenmez, tanımadığı biçim ya da ad gözden kaçabilir. Program ve yarıyıl ya da çalışma türü de gider. OpenRouter IP adresini ve kullanıcının hesabını görür | ABD; uç model sağlayıcısı küresel | Kazuist sunucusu isteğin hiçbir yerinde yoktur; imzalı paket yok. İstek kullanıcının düğmeye basmasıyla, kendi hesabıyla ve kendi tarayıcısından yapılır; üniversite kuralına verilen cevap adıma izin vermiyorsa kurulmaz (PR #145). `data_collection: deny`, seçimle `zdr: true`; ücretsiz model ayrı onayla | Aydınlatma 4 ve YZ politikası 1, 3, 4'te yazıldı. Şirketin rolü ve m.9 değerlendirmesi için hukukçu görüşü alınmadı |
| GitHub | Kod; üretim verisi yok | Yurt dışı | Kişisel veri yok | Örnek veri sahte |

## Hesap açılınca

Bu tablo hesaplı düzeni anlatır. ADR-0033 ön koşul 1 ve ADR-0030'un m.9 koşulu sunucuda saklanan veri için aynen sürer;
hesap açılmadan önce barındırma yeri (Türkiye dahil) ve dayanak yeniden kararlaştırılır (ADR-0049 madde 7). "İlk yayında
kapalı" notları ADR-0047'deki hesaplı dar yayını anlatır.

| Bileşen | Kişisel veri | Konum | Mekanizma | Karar ve yapılacak |
|---|---|---|---|---|
| Uygulama, veri tabanı, dosya deposu (Hetzner Online GmbH, veri işleyen) | Var: envanter satır 1-18, 21-26, 34, 35, 31 (hesapta saklanan çalışma; üçüncü kişi ve m.6 verisi içerebilir) | Almanya (Falkenstein veya Nürnberg; Helsinki yedek, Finlandiya), ADR-0030 madde 2 | m.9/4-(c), Standart Sözleşme 2 | Yayının ön koşulu (ADR-0033 ön koşul 1). Aşağıdaki "Hetzner" bölümü |
| Yedek deposu | Var: bütün veri tabanı ve silme listesi (envanter satır 29 ve 35) | Seçilmedi (review.md T9) | Seçime göre | Türkiye'de ise aktarım yok; AB'de ise ayrı Standart Sözleşme 2 ve bildirim. Aynı sunucudaki yedek yedek sayılmaz (ADR-0033 ön koşul 4) |
| YZ sağlayıcısı, platform modu (OpenRouter, Inc., ADR-0025; istek başına data_collection deny ve zdr true). **İlk yayında kapalı** (docs/kararlar.md, 17 Kasım 2026) | Hedef: yok. Maskeli sorgu, maskeli kılavuz metni ve anonim corpus | ABD; uç model sağlayıcısı küresel | Maskeleme (plan 8.5); kalan risk için m.9/4-(c) Standart Sözleşme 2 önerilir | Açılmadan önce: Tarık, Standart Sözleşme 2'nin değiştirilmemiş metnini OpenRouter'a sunar; imzalanırsa beş iş günü içinde bildirim. Açık rıza düzenli akışa dayanak yapılmaz (m.9/6 ve Yönetmelik m.16/1 arızi olma şartı). Hukuki metinlerdeki platform bölümleri yeni sürümle geri eklenir |
| YZ sağlayıcısı, platform yedeği (Anthropic doğrudan). **İlk yayında kapalı** | Hedef: yok | ABD veya küresel | Maskeleme | Yalnız OpenRouter kesintisinde; API girdi ve çıktıları 30 gün içinde silinir (privacy.claude.com, 22 Ekim 2026 okuması) |
| YZ sağlayıcısı, BYOK istemci modu, kaynaklı özet (OpenRouter, Inc.; `/ara`). **İlk yayında kapalı** (ADR-0047) | Hedef: yok. Kazuist sunucusu soruyu ve pasajları maskeleyip imzalı paketi tarayıcıya döner; tarayıcı paketi yeniden denetler (byok/client.ts `assertMasked`) ve kullanıcının anahtarıyla doğrudan OpenRouter'a gönderir. Anahtar yalnız sekmenin oturum deposunda (sessionStorage) durur, sekme kapanınca silinir (PR #144), Kazuist'e gitmez. OpenRouter isteğin geldiği IP adresini ve kullanıcının hesabını görür | ABD; uç model sağlayıcısı küresel | Kazuist sunucusu OpenRouter'a bağlanmaz; istek kullanıcının kendi hesabıyla kendi tarayıcısından yapılır. Her istekte `data_collection: deny`, seçimle `zdr: true` (adapters/index.ts) | Açılmadan önce aydınlatma 4 ve YZ politikası 4'e geri eklenir (content/hukuki/README.md, "Kapalı özellikler"). Rol ve m.9 değerlendirmesi avukat cevabı bekliyor |
| YZ sağlayıcısı, BYOK aktarma modu. **Arayüzde sunulmuyor** | Yalnız maskeli metin, sunucudan geçer, saklanmaz | Kullanıcının seçimi | Maskeleme; kullanıcıya açık uyarı | Sunucu ucu `byok_aktarma` isteğini 400 ile reddeder. Yeniden açılırsa bu satır ve acik-riza madde 3 yeniden onaya sunulur |
| E-posta gönderimi | E-posta adresi, ad, bildirim içeriği, sipariş PDF'leri (ad soyad, e-posta, tutar) | Seçilmedi (review.md T9) | Türkiye'de ise aktarım yok; yurt dışında ise Standart Sözleşme 2 | Sağlayıcı seçimi Tarık'ta. Sipariş PDF'i kişisel veri taşıdığı için yurt dışı sağlayıcıda dayanak şarttır |
| iyzico | Ödeme verisi | Türkiye | Aktarım yok | Üye işyeri sözleşmesi. Kredi satışı ilk yayında kapalı (server/billing/acik.ts `odemeAcik`); satış açılana kadar veri akışı yok |
| e-Arşiv entegratörü | Fatura verisi | Seçilmedi | Türkiye'de ise aktarım yok | Gelir İdaresi'nin izin verdiği entegratör listesinden seçilir; satış açılmadan önce |
| Apple (iOS satın alma, Apple ile giriş, APNs). **İlk yayında yok** | İşlem kimlikleri; hesap kimliği; cihaz belirteci | Yurt dışı | Kullanıcının Apple ile kendi ilişkisi; APNs için bildirim metni genel | iOS uygulaması depoda, Apple ile giriş düğmesi arayüzde yok. Açılmadan önce bu satır avukat cevabıyla tamamlanır ve aydınlatmaya eklenir |
| Web Push (tarayıcı itme hizmetleri). **İlk yayında yok** | Uç nokta adresi; bildirim metni genel | Yurt dışı | Apple ile aynı | Arayüzde cihaz kaydı yapan kod yok. Açılırsa bildirim metninde kişisel veri ve içerik özeti gönderilmez; aydınlatmaya eklenir |
| Google ile giriş. **İlk yayında yok** | Kullanıcı kendi hesabıyla kimlik doğrular | Yurt dışı | Kullanıcının seçimi | Arayüzde düğme yok; açılmadan önce aydınlatmaya eklenir |
| Hata izleme, uptime, analitik | Teknik veri | Kendi sunucumuz (Hetzner) | Uygulama satırıyla aynı | Bugün hiçbiri kurulu değil (review.md P2 madde 6) |
| Embedding toplu işi | Anonim corpus | Gerekirse yurt dışı GPU | Anonim veri kişisel veri değildir | Anonimleştirme kalite eşiği (eval/anon) geçilmeden gönderilmez; ADR |
| Ham karar metni (anonimleştirme öncesi) | Üçüncü kişi verileri, m.6 verisi olabilir | Hetzner (ADR-0033 tek sunucu) | Uygulama satırıyla aynı | K-11 ve ADR-0011 bunun Türkiye'de olmasını istiyor; Tarık kararı T4 açık. Karar 1 seçilirse bu satır Standart Sözleşme 2 kapsamına yazılır |

## Hetzner: standart sözleşmenin durumu

Okunan resmî sayfalar (12 Kasım 2026):

- docs.hetzner.com/general/company-and-policy/data-protection-at-hetzner: veri işleme sözleşmesi müşteri hesabında
  https://accounts.hetzner.com/account/dpa adresinden onay kutusuyla kurulur; Hetzner bireysel sözleşme hazırlamaz
  veya imzalamaz. Veri merkezleri: Almanya (Falkenstein, Nürnberg), Finlandiya (Helsinki), ABD (Ashburn, Hillsboro),
  Singapur. Alt işleyen listesi: https://www.hetzner.com/AV/subunternehmer.pdf (okunmadı).
- docs.hetzner.com/general/others/certificates: ISO/IEC 27001:2022 belgesi; sayfada belge numarası, geçerlilik tarihi
  ve kapsamdaki tüzel kişi yazmıyor. BSI C5 Tip 2 raporu (17 Kasım 2025 tarihli, 1 Şubat ile 31 Ağustos 2025 dönemi)
  Gunzenhausen, Nürnberg, Falkenstein ve Helsinki'yi kapsar.

Standart Sözleşme 2 iki tarafın imzasını ister (Yönetmelik m.14/4) ve değiştirilemez (m.14/3). Hetzner'ın
sayfası bireysel sözleşme imzalamadığını söylüyor; Kurul'un Türkçe standart sözleşmesini imzalayıp imzalamayacağı
bilinmiyor. İmza alınamazsa kalan m.9 yolları:

1. m.9/4-(ç) yazılı taahhütname ve Kurul izni: taahhütname de aktarım tarafları arasında yazılı olarak yapılır
   (Yönetmelik m.15/1), yani yine Hetzner'ın katılımı gerekir; ayrıca Kurul izni beklenir.
2. m.9/6 arızi aktarım: barındırma düzenli ve olağan faaliyet akışındadır; arızi sayılmaz. Açık rıza bu yüzden
   dayanak olamaz.
3. Kişisel veriyi Türkiye'de bir sunucuda tutmak: ADR-0030 ve ADR-0033'ü değiştirir, yeni ADR gerekir.

Bu yüzden ADR-0033 ön koşul 1 sağlanmadan hesap, form ya da sunucuda başka bir saklama açılmaz. Hesapsız ilk yayın bunların
hiçbirini açmaz (ADR-0049).

15 Kasım 2026 yeniden okuması (docs.hetzner.com/general/company-and-policy/data-protection-at-hetzner): sayfa hâlâ
"We do not create or sign individual Data Processing Agreement (DPA)s" diyor; veri koruma soruları için müşteri
hesabından talep veya data-protection@hetzner.com adresi veriliyor. Hetzner'a yazılı sorma ve imza adımları
`hetzner-standart-sozlesme-bildirimi.md` dosyasındadır.

## Kararlar (Tarık onayı)

1. Kişisel veri içeren her yeni yurt dışı bileşen bu tablo güncellenmeden canlıya alınmaz.
2. Standart sözleşme imzalanırsa Kurum'a bildirim beş iş günü içinde Standart Sözleşme Bildirim Modülü, KEP veya
   fiziki yolla yapılır; bildirimi kimin yapacağı sözleşmede yazılı değilse Kulular yapar. Bu ajan hiçbir bildirim
   göndermez.
3. Arızi aktarım (m.9/6) düzenli veri akışına dayanak yapılmaz.
