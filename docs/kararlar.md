# Tarık kararları

Plan dışı ya da plan içinde Tarık onayı bekleyen kararların tarihli kaydı. ADR gerektirenler ayrıca ADR'ye işlenir.

| Tarih | Konu | Karar | Kaynak |
|---|---|---|---|
| 2026-10-19 | ADR-0001..0020 | Kabul | Sohbet onayı |
| 2026-10-20 | Şirket künyesi (MERSİS 0591095454600001, Ankara Ticaret Sicili 550123, Kızılırmak Mah. 1450 Sk. Hayat Plaza No: 16 Çankaya / Ankara) | Kabul; kaynak mevcut sitenin /tr/hakkinda sayfası | Sohbet onayı |
| 2026-10-20 | Alt bilgi iletişim adresi kulularteknoloji@gmail.com | Kabul | Sohbet onayı |
| 2026-10-20 | Casuist başlık görseli ve TÜBİTAK, Eureka, Eurostars, üniversite logoları | Geri eklenir; görselin YZ ürünü olmadığı ve logo kullanım izni Tarık beyanıdır | Sohbet onayı |
| 2026-10-20 | Fiyat ve kredi tabloları (plan 4.2-4.4) | Kabul; /fiyatlar sayfasından TASLAK notu kalkar | Sohbet onayı |
| 2026-10-20 | NER aday model ağırlıklarının yerelde indirilmesi (Hushmark BERTurk, akdeniz27, GLiNER multi v2.1) | Kabul; ağırlıklar depoya girmez, savasy lisans netleşene kadar bekler | Sohbet onayı |
| 2026-10-22 | Aynı anda çalışan alt ajan sayısı | En fazla 3-4 | Sohbet onayı |
| 2026-10-22 | Orkestra varsayılanları (Tarık "sorma, sen karar ver" dedi) | Yaş sınırı 18 ve kayıtta beyan; hesap silme bekleme 14 gün; abonelikte ilk dönem kredisi hiç kullanılmamışsa 14 gün içinde tam iade; sonucu belirsiz iade (refund_pending): kredi kilitli kalır, yönetici 3 iş günü içinde iyzico panelinden doğrulayıp kapatır; iyzico inceleme (fraudStatus 0) sonucu IFN'e bağlı kalmadan bekleyen siparişleri yeniden sorgulayan işle izlenir | Orkestra varsayılanı |
| 2026-10-22 | Yıllık plan hemen fesih iadesi (ADR-0024 riski) ve koşul değişikliği bildirimi | İade = ödenen yıllık bedel eksi (yüklemesi yapılmış ay sayısı çarpı yıllık bedel / 12); liste fiyatıyla mahsup kullanılmaz (Abonelik Yön. m.25 karşısında tüketici lehine, uyuşmazlık riski düşük). Koşul değişikliği en az 30 gün önce bildirilir | Orkestra varsayılanı |
| 2026-10-22 | BYOK'ta Gemini ücretsiz katman (Gemini API Additional Terms, AEA, İsviçre, Birleşik Krallık kullanıcıları) | Gemini anahtarı yalnız kullanıcı ücretli faturalandırmayı beyan ederse kabul edilir; beyan yoksa Gemini BYOK kapalı (plan 8.4 daraltıldı) | Orkestra varsayılanı |
| 2026-10-23 | Platform YZ sağlayıcısı | OpenRouter (ADR-0025); Anthropic doğrudan yedek, anahtarı zorunlu değil | Sohbet kararı |
| 2026-10-23 | Künye iletişim bilgileri | E-posta teknoloji@kulular.com, telefon +90 505 781 48 46 (kulular.com.tr'de yayımlı); önceki gmail adresinin yerine | Orkestra varsayılanı, kaynak kulular.com.tr |
| 2026-10-23 | iyzico sandbox anahtarları | ~/Desktop/kazuist-iyzico-sandbox.txt (izin 600); kaynak Tarık'ın verdiği dosya, iki değer de sandbox önekli; IYZICO_MERCHANT_ID eksik | Tarık |
| 2026-12-30 | İlk yayının dokuz hukuki metni ve künye | Kabul; siteden sorumlu Kulular Teknoloji (Tarık aynı gün kişi adını şirketle değiştirdi; Kazuist kulular.com.tr projesidir), KEP ve vergi satırı yok, posta kutusu Google LLC (ABD). 30 gün, 72 saat, 10 iş günü ve üç yıl sözleri dahil | Sohbet onayı |
| 2026-12-30 | Yayın yolu | `prova` alt alanı atlanır, doğrudan kazuist.com; DNS geçişi ve herkese açma onaylı. Arama motorlarına açma ve eski siteyi kapatma ayrı onay | Sohbet onayı |

Henüz onaylanmamış: ilk yayında görünmeyen beş hukuki metin (TASLAK), kaynak bağlayıcılarının üretimde açılması (docs/kaynaklar), anonimleştirme policy.yaml ve canlı ödeme.

## Orkestra devralma varsayılanları, 25 Ekim 2026

- Önceki iki Claude ajanının son kayıtları kullanım sınırında durduğunu gösterdi; mevcut kirli mimar
  worktree'si korunarak devralındı, ödeme PR #30 dört tamamlanmış yeşil CI işi sonrası birleştirildi.
- Dalga 1 kapısı yeniden ölçülmeden Dalga 2 başlamaz. Staging yokluğu ve gerçek sandbox kabul kanıtının
  eksikliği geçer olarak yazılmaz. Sağlayıcı cevap şekli fikstürü gerçek uygulama uçtan uca testi sayılmaz.
- 100001 cevabından sandbox abonelik özelliğinin kapalı olduğu kesin sonucu çıkarılmaz. Resmî belgeye
  göre aktivasyon durumu entegrasyon ekibinden teyit edilir; ileti gönderimi kullanıcı onayına tabidir.
- ADR-0021, 0022, 0023, 0024 ve yeni 0026 için önceki onay eksikliği korunur; bu oturum onay verilmiş gibi
  kayıt açmaz, planı bu önerilerle değiştirmez ve sürüm etiketi koymaz.

## 2026-10-25: ADR onayları ve iyzico yazışma yetkisi

Kullanıcı ADR-0021, ADR-0022, ADR-0023, ADR-0024 ve ADR-0026 kararlarını açıkça onayladı. İyzico sandbox abonelik aktivasyon taslağının gönderilmesine de izin verdi. Gönderim kaydı, kayıtlı hesap ve gönderilmiş ileti doğrulandıktan sonra eklenir. Hukuki metinlerin yayını için bu onaylardan izin çıkarılmaz; künye dosyasını kullanıcı dolduracak.

## 2026-10-27: ADR-0027 kabulü

Kullanıcı ADR-0027'yi açıkça onayladı. Kalıcı satın alma anı sözleşmesi, sağlayıcı kabul kaydı, değişmez ürün sürümü ve hesap silmede iade tercihi kararları kabul edildi. Bu onay hukuki metin yayını veya üretim migration'ı izni değildir; yeni ADR-0028 önerisini kapsamaz.

## 2026-10-27: Ücretsiz özellikler, BYOK ve kredi geliri

Kullanıcı bütün özelliklerin ve BYOK kullanımının ücretsiz olmasını, tek gelir kaynağının kendi anahtarını kullanmak istemeyenlere isteğe bağlı platform YZ kredileri satışı olmasını açıkça belirtti. Bu ürün talimatı ADR-0029 önerisinde somutlaştırıldı. Mevcut ücretli özellik katmanlarıyla fark bulunduğundan ADR kabul edilmeden plan/UI değiştirilmedi. Depoyu public yapma ifadesi soru biçimindedir; lisans veya görünürlük değişikliği onayı kaydedilmedi.

## 27 Ekim 2026: ADR-0028 ve ADR-0029 kullanıcı onayı

Kullanıcı iki kararı açıkça onayladı. Hesap silme iadesi yönetimi ve tüm özellikler/BYOK ücretsiz, tek gelir isteğe bağlı platform YZ kredisi modeli kabul edildi. Yeni abonelik satış sunumu kapatılır; mevcut haklar korunur. Public yayın temizliğinin hazırlanması yetkilidir. K-19, mahremiyet incelemesi ve ayrı somut görünürlük/lisans onayına kadar özel depo olarak korunur; geçmiş silme veya canlı migration yetkisi çıkarılmaz.

15 Kasım 2026: görünürlük ve Apache-2.0 onayı verildi (ADR-0029, "Ek: açık kaynak onayı").

## Sonraki kararlar (ADR kayıtlarından derlendi, denetim, 22 Aralık 2026)

Bu dosyaya 27 Ekim 2026'dan sonra kayıt düşülmemişti. Aşağıdakiler ADR durum satırlarından ve `docs/ilerleme.md`'den alındı;
yeni karar içermez.

| Tarih | Konu | Karar | Kaynak |
|---|---|---|---|
| 2026-11-06 | Barındırma | Hetzner Cloud, AB konumu | ADR-0030 |
| 2026-11-06 | Turkuaz Kampüs | Kapsam dışı; `/tespit` eklendi | ADR-0031 |
| 2026-11-07 | Dil | Yalnız Türkçe | ADR-0032 |
| 2026-11-12 | Görsel varlıklar | Seçenek B: Midjourney yalnız taslak | ADR-0034 |
| 2026-11-13 | Sözleşme v1.5 | Kabul | ADR-0035 |
| 2026-11-15 | Embedding modeli | BGE-M3 int8, öntanım kapalı | ADR-0037 |
| 2026-11-15 | Açık kaynak | Depo açık kalır, Apache-2.0 | ADR-0029 eki |
| 2026-11-15 | İlk yayın kapsamı | Dar çekirdek; Pratik, Kalemcik ve Atıf ağı gizli (ADR'nin kendisi "Önerildi") | ADR-0038 madde 8 |
| 2026-11-17 | İlk yayında YZ | Yalnız BYOK; platform YZ anahtarları boş | `docs/ilerleme.md`, PR #122 |
| 2026-11-28 | Yazım motoru | `/kazu` için Tiptap ve sürümlü belge | ADR-0040 |
| 2026-12-23 | Ürünün ana amacı | Lisansüstü öğrenciye konu seçiminden savunmaya sanal danışmanlık | ADR-0041 |
| 2026-12-23 | `/kazu` belgeleri hesapta | Kabul; hukuki metin onayına kadar kapalı | ADR-0042 |
| 2026-12-23 | Kolaj görselleri | Dekoratif kolajda Midjourney çıktısı serbest | ADR-0043 |
| 2026-12-25 | Ajan düzeni | `/kazu` ikiye ayrıldı: yolculuk ve Kazu `tez-danismani`, yazım motoru `yazma` (orkestra varsayılanı) | `docs/sahiplik.md` |
| 2026-12-25 | İş sırası | Güven, kapalı prova, yayın, derinlik, genişleme; güncel plan yol haritasıdır (orkestra varsayılanı) | `docs/yol-haritasi.md` |
| 2026-12-25 | Kurumun YZ kuralı | "İzin vermiyor" cevabında Kazu'ya gönderim kapanır; "bilmiyorum" cevabında bölüm ve öneri metni kapalı kalır (orkestra varsayılanı) | `docs/yol-haritasi.md` bölüm 7 |
| 2026-12-25 | Ürünün tanıtımdaki adı | "Sanal danışman" sözü avukat cevabına kadar arayüzde ve tanıtımda kullanılmaz (orkestra varsayılanı) | `docs/yol-haritasi.md` bölüm 7 |
| 2026-12-26 | Karar yetkisi | Tarık: "bana sorma artık"; geri alınabilir kararları orkestra verir ve bildirir. DNS, canlı ödeme, veri silme, yıkıcı migration, satın alma ve hukuki metnin yayımı Tarık'ta kalır | sohbet |
| 2026-12-26 | Silinen hesabın denetim kaydı | Kabul | ADR-0046 |
| 2026-12-26 | Yayına kalan iş sırası | H1-H10; 4.6 ve 4.7 çıktı, 4.1 ve 4.2 daraldı (orkestra kararı, dört uzmanın incelemesi) | `docs/yol-haritasi.md` bölüm 5 |
| 2026-12-26 | Word merkezli çalışma | Yön kabul; tam Word editörü hedeflenmez. Salt okunur Word açma provadaki cevaba kadar bekler (orkestra kararı) | `docs/yol-haritasi.md` bölüm 5 |
| 2026-12-26 | Savunma cevapları ve yapay zekâ | Orkestra kararı (26 Aralık 2026): kurumu taslak yüklemeyi yasaklayan, "bilmiyorum" diyen ya da ücretsiz model seçen öğrencide savunma adımı da yapay zekâya kapanır; sabit sorular kalır, konu ve yeterlik açık kalır. Gerekçe: cevaplar yayımlanmamış tezin özetidir, aynı içerikteki iddia kartı zaten kapalıdır. Kanıtın sınırı: savunma hazırlığını taslak yükleme sayan açık bir kurum hükmü bulunmadı; karar kendi kuralımızla tutarlılığa dayanır. Kurumlar aksini yazılı söylerse yeniden açılır. 25 Aralık tarihli iki varsayılanı bu noktada değiştirir | `docs/yol-haritasi.md` bölüm 7, karar 1 ve 2; `kural.ts` |
| 2026-12-26 | Düzeltme listesinin yeri | Orkestra kararı: liste yalnız tarayıcıda ve yedek dosyasında durur; hesap kopyasına ve modele gitmez. Gerekçe: satırlarda danışmanın, komitenin ve jürinin sözü vardır. Hesapta saklama açılırsa sunucuya gidip gitmeyeceği hukuki karar bekler | `docs/istekler/tez-danismani-duzeltme-listesi.md` |
| 2026-12-26 | Kayıt formunun adresin kayıtlı olduğunu belli etmesi | Orkestra kararı: ilk yayından sonraya bırakıldı. İkinci denetçi ertelemeyi kabul edilebilir buldu; kayıt ucunda IP başına sınır var, hesap isteğe bağlı ve çalışma hesapta saklanmıyor. Hesapta saklama açılmadan önce yeniden ele alınır | `apps/web/src/server/auth/` |
| 2026-12-26 | plan.md 4.2 ücretsiz plan satırı | Orkestra kararı: "Hesabı olan herkes" yerine "Herkes; günlük hak için hesap gerekir". Yazım masası, yol haritası ve rehberler hesap istemiyor (kullanım koşulları 4) | `plan.md` 4.2 |
| 2026-12-28 | Ürünün merkezi | Yol haritası (`/kazu/yol`); yazım masası onun bir aşamasıdır (orkestra kararı, geri alınabilir) | ADR-0048 |
| 2026-12-28 | Anahtarsız kullanım | Yol haritası, konu bulma, sabit sorular ve yazım masası anahtarsız tam çalışır; anahtar yalnız yorum içindir (orkestra kararı) | `docs/yol-haritasi.md` bölüm 5 |
| 2026-12-28 | Konu bulma | `/kazu/konu` yapay zekâ kullanmaz, konu ya da soru önermez (orkestra kararı) | `docs/yol-haritasi.md` bölüm 5 |
| 2026-12-28 | Ölçüm eşikleri | 33 taslağa göre 18/21, 13/21 ve 37/60; oran aynı kaldı (orkestra kararı, başlangıç değeri) | `eval/danisman/esikler.json` |

Onay bekleyen ADR'ler: 0033, 0038, 0039.

## 2026-12-30: hesapsız ilk yayın ve yetki devri

Tarık Hetzner ve yurt dışı barındırma sorusunu orkestraya bıraktı, yurt dışını kabul etti ve avukat dosyası için "onayladı" dedi. Karar ADR-0049'dadır.
Avukatın soru soru yazılı cevabı elimizde değildir; bu söz bir sorunun cevabı ya da hukuki metinlerin yayın onayı sayılmaz. Hetzner'e
standart sözleşme sorusu hesaplı yayına kadar ertelendi.
