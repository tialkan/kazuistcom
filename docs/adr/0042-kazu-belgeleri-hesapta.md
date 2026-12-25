# ADR-0042: `/kazu` belgeleri kullanıcının hesabında (sözleşme v1.7, `kazu_documents`)

- Tarih: 2026-12-23
- Karar kodu: yok (plan 17.3/4; ADR-0040 madde 2, ADR-0041 madde 9)
- Kaynak: ADR-0041 (ürünün ana amacı sanal tez danışmanlığı; hesapta saklama o sıranın bir adımıdır). Tablo ve uç
  tasarımı orkestranın görev tanımıdır.
- Durum: Kabul edildi (Tarık İsmet Alkan, 23 Aralık 2026). Şema ve sözleşme yalnız ekler, yıkıcı adım yoktur. Madde 9'un
  durum notu ve madde 10 istemcinin kaydıdır, onaylanan metinden sonra eklendi.
- İlgili kararlar: ADR-0040 (yazım motoru; bu ADR madde 2'den ilk dilim için sapar), ADR-0041, ADR-0028 (hesap silme),
  ADR-0039 (sunucu logları), ADR-0038 (sözleşme v1.6)

## Bağlam

1. `/kazu` taslağı ve `/kazu/yol` yol haritası bugün yalnız tarayıcıdadır (`localStorage`). Tarayıcı verisi silinince,
   cihaz değişince ya da depolama dolunca tez kaybolur. Aylar süren bir danışmanlık bunun üzerine kurulamaz.
2. İki tür belge var: yazım taslağı (`taslak`: tür, ProseMirror gövdesi, Kazu panelinin çalışması) ve tez yol haritası
   (`yolculuk`: `/kazu/yol` aşamaları ve öğrencinin yanıtları). İkisinin biçimi istemcide hâlâ değişiyor.
3. Taslak otomatik kaydedilir. Aynı belge iki sekmede ya da iki cihazda açıksa son yazan öncekini sessizce ezer; bu,
   verinin sunucuya taşınmasıyla daha olası olur.
4. Yayımlanmamış tez metninin sunucuda saklanması yeni bir veri işlemedir.

## Karar

### 1. Tablo

`kazu_documents` (migration `0009_v1_7_kazu_documents.sql`): `id`, `user_id` (`users`, `ON DELETE CASCADE`), `kind`
(`taslak` ya da `yolculuk`, CHECK), `title`, `body jsonb`, `version integer` (1'den başlar), `created_at`,
`updated_at`. `user_id` dizini; `kind = 'yolculuk'` için `user_id` üzerinde kısmi tekil dizin (kullanıcı başına bir yol
haritası). İki tür tek tablodadır: sahiplik, sürüm, sınır, dışa aktarma ve silme kuralları aynıdır.

### 2. Uçlar (sözleşme 1.7.0)

| Uç | İş | Yanıt |
|---|---|---|
| `GET /v1/kazu-documents` | Liste, gövdesiz, son değişen önce | 200 `KazuDocumentMeta[]` |
| `POST /v1/kazu-documents` | Oluştur `{kind, title, body}` | 201 `KazuDocumentMeta` (`version: 1`) |
| `GET /v1/kazu-documents/{id}` | Gövdesiyle oku | 200 `KazuDocument` |
| `PUT /v1/kazu-documents/{id}` | Başlık ve gövdeyi değiştir `{kind, baseVersion, title, body}` | 200 `KazuDocumentMeta` |
| `DELETE /v1/kazu-documents/{id}` | Sil | 204 |

- `PUT`, kısmi `PATCH` değil: istemci her kayıtta bütün taslağı yazar; bir sekmenin başlığı ile ötekinin gövdesi
  karışamaz. Yanıt gövdeyi geri göndermez (2 MB'a kadar).
- `kind` güncellemede de gönderilir: gövde, veri tabanı okunmadan türünün şemasıyla denetlenir. Kayıtlı tür farklıysa
  400; tür değiştirilemez.
- Başkasının belgesi ve olmayan belge aynı yanıtı alır (404), sürüm ya da tür yanlış gönderilse de.

### 3. Sürüm: iyimser kilit

`version` bir eşzamanlılık sayacıdır, geçmiş değildir. Güncelleme tek deyimdir: `UPDATE ... SET version = version + 1
WHERE id, user_id, kind, version = baseVersion`. Aynı sürüme dayanan iki güncellemeden ikincisi satır kilidini bekler,
sürümü değişmiş bulur ve hiçbir şey yazmaz. Yanıt 409 `KazuVersionConflict`: ortak hata alanları (`code: conflict`,
`message`, `requestId`) ve `currentVersion`. `Error` şeması kapalı kalır; ek alan yalnız bu yanıttadır.

Bilinen sonuç: yanıtı ağda kaybolan bir kaydı yeniden gönderen istemci kendi yazdığıyla çakışır ve 409 alır. Sunucu
bunu ayırt etmez; istemci belgeyi okur, kendi metniyle aynıysa sürümü alıp sürer. Karşılaştırma anahtar sırasına
bakmamalıdır, çünkü `jsonb` sırayı korumaz.

### 4. Sınırlar (sunucuda)

- Gövde en çok 2 MB (2.097.152 bayt UTF-8 JSON, `KAZU_BODY_MAX_BYTES`), fazlası 413. İstek, `Content-Length`
  bildirilmese de 2 MB ve zarf için 8 KB'tan ötesi okunmadan reddedilir. Yapay bir metinde 2 MB yaklaşık 170 bin
  kelimedir.
- Kullanıcı başına en çok 20 taslak (`KAZU_MAX_DRAFTS`), fazlası 409. Yol haritası sayılmaz; ikincisi de 409'dur. Bu
  yüzden `POST` 409'unun nedeni gönderilen `kind`'dan bellidir ve yeni bir hata kodu gerekmez. Sayım ve ekleme,
  kullanıcı bazlı işlem kilidi (`pg_advisory_xact_lock`) altındadır.
  Sayının sınırı hesap verisi indirmedir (madde 6): dosya bellekte hazırlanır. Sayı büyütülürse aynı ölçüm yinelenir.
- Başlık en çok 200 karakter, boş olabilir, kırpılmaz. İç içelik en çok 200 düzey (yerelde 20.000 düzeyli bir gövde
  `jsonb`'de 54001 ile düştü, yani 500 olurdu). Kullanıcı başına dakikada 180 yazma ve 120 okuma: iki sekmenin 800
  ms'lik bugünkü kayıt ritmine yeter.

### 5. Gövde doğrulaması: yapısal ve açık

Zarf öteki uçlar gibi kapalıdır (bilinmeyen alan 400). `body` bilerek açıktır ve sözleşmedeki tek istisnadır: `taslak`
için `tur` (açık liste), `govde` (`type: doc`, düğümleri nesne ve türlü), isteğe bağlı `calisma`; `yolculuk` için
herhangi bir JSON nesnesi. Bilinmeyen alan her düzeyde saklanır, silinmez: yeni istemci sürümü eski sunucuda veri
kaybetmez. ProseMirror ağacının tamamı denetlenmez; editör şeması istemcidedir ve orada zaten uygulanır.

Tek dönüşüm, `jsonb`'nin tutamadığı karakterlerdir: U+0000 düşer, eşsiz vekil (surrogate) U+FFFD olur. İkisi de PDF'ten
yapıştırılan metinde bulunabilir. 400 ile reddetmek, kullanıcının göremediği bir karakter yüzünden taslağın sonraki
bütün kayıtlarını durdururdu; reddetmeden geçirmek ise 500 olurdu ve PostgreSQL kendi hata kaydına metinden bir parça
yazardı. ADR-0041'in "Kazuist sunucusu bu metni görmez" cümlesi Kazu'nun geri bildirimi içindir; saklama ayrı bir akıştır
ve kullanıcı oturum açmadan çalışmaz.

### 6. Hesap verisi ve silme (KVKK m.7, m.11)

- `GET /v1/me/export` çıktısına `kazuDocuments` eklendi: bütün belgeler, gövdeleriyle. CSV'de gövde tek JSON hücresidir.
  Belgeler tek tek ve JSON metni olarak okunur, nesneye çevrilmez. İlk yazım hepsini birden nesneye çeviriyordu:
  üretim derlemesinde 20 dolu belgeyle aynı anda üç indirme (saatlik sınır üçtür) süreci 316 MB'tan 1.136 MB'a
  çıkardı (768 MB'lık Node belleğiyle); web kapsayıcısının sınırı 1 GB'dır. Bugünkü yazım aynı yükte 512 MB'lık Node
  belleğiyle en çok 595 MB tuttu.
  Farklı hesapların aynı andaki indirmeleri için genel bir sınır yoktur.
- `account.purge` tabloyu kendi adımıyla siler (`purgeSteps`). Yalnız `ON DELETE CASCADE` yetmez: yasal saklama gereken
  satış kaydı varsa `users` satırı anonim olarak kalır ve cascade hiç çalışmaz.
- Silme talebinden sonraki bekleme süresinde (öntanım 14 gün) belgeler durur, erişim yoktur; öteki hesap verileriyle aynıdır.
- `DELETE /v1/kazu-documents/{id}` kesindir; çöp kutusu yoktur.

### 7. Gizlilik

Başlık ve gövde hiçbir loga ve hata mesajına yazılmaz (ADR-0039); testi, veri tabanı metni içeren bir hatayla yazmayı
reddederken log ve yanıtta metni arar. Metin YZ sağlayıcısına gitmez; bu uçlar yalnız saklar.

Uygulama dışında bir açık bulundu: üretim PostgreSQL'i `log_min_duration_statement=1000` ile çalışacak biçimde yazılı
(`infra/docker-compose.prod.yml`) ve `log_parameter_max_length` öntanımı sınırsızdır. Bir saniyeyi aşan her deyimin bağlı
parametreleri, yani tez metninin tamamı, PostgreSQL kaydına düşer (yerel PostgreSQL 18.6'da görüldü). Ayar yalnız
süper kullanıcıyla değişir, uygulama kapatamaz. İstek: `docs/istekler/mimar-kazu-belgeleri-altyapi.md`.

### 8. ADR-0040 madde 2'den sapma

ADR-0040 "proje altında sıralı bölümler", her bölüm ve paragrafa kalıcı kimlik ve her kaydın sürümünü ister. Bu dilimde
belge tek gövdedir ve eski sürümler tutulmaz; `version` yalnız kilittir. Gerekçe: editör bugün bütün belgeyi tek
ProseMirror ağacı olarak açar ve kalıcı kimlik üretmez; veri kaybını önleyen asıl adım metnin hesaba taşınmasıdır.
Bölümlü saklama ve anlık görüntüler ayrı bir ADR ve ek migration ile gelir; tek gövde, başlık düğümlerinden bölümlere
ayrılabilir. O zamana kadar yanlışlıkla silinen bir paragraf, kaydedildikten sonra sunucudan geri getirilemez.
ADR-0040'ın öteki maddeleri değişmez.

### 9. Yayın koşulu

İstemci bu uçları üretimde, envanter ve aydınlatma metni güncellenmeden
(`docs/istekler/mimar-kazu-belgeleri-hukuk-uyum.md`) ve madde 7'deki PostgreSQL ayarı yapılmadan kullanmamalıdır. Uçlar
kendiliğinden veri toplamaz; istemci bağlanana kadar tablo boştur.

Durum (23 Aralık 2026): PostgreSQL ayarı `infra/docker-compose.prod.yml` içinde yapıldı. İstemci yazıldı, üretimde
kapalıdır; hukuki metinler güncellenip yayımlanınca `KAZUIST_KAZU_HESAP=1` ile açılır.

### 10. İstemci (`apps/web/src/app/kazu/_cekirdek/hesap.ts`)

- Tarayıcıdaki kopya çalışma kopyasıdır, hesaptaki onu izler. Öğrenci "Hesabımda sakla" demeden hiçbir şey gönderilmez.
- Metnin dayandığı hesap sürümü, metinle aynı kayıtta durur (25 Aralık 2026'dan beri taslakta IndexedDB, yol haritasında `localStorage`; `hesap: {id, surum, imza}`). Ayrı durursa
  ikinci sekme ya da dolu depo eski metni yeni sürümle eşler ve sonraki kayıt hesaptakini sormadan ezer.
- Yalnız bir taraf değiştiyse o taraf alınır. İki taraf da değiştiyse öğrenci seçer; seçilmeyen metin
  `kazu.<tür>.yedek.v1` anahtarında kalır ve "Öbür metne dön" ile geri gelir. Yedeğe yer yoksa önce uyarılır.
- Yapay zekâ kullanım kaydı belgeyle birlikte gider (`yz`) ve cihazlar arasında birleştirilir; çakışma sayılmaz.

## Değerlendirilen seçenekler

- `writing_projects`'e sütun eklemek: o tablo Kalemcik'in kelime hedefi ve hatırlatmalarıdır, türleri ve yaşam döngüsü
  farklıdır; her proje listesi büyük gövdeleri de taşırdı. Seçilmedi.
- `json` sütunu: U+0000'ı ve anahtar sırasını korurdu, ama `jsonb`'ye dönüşüm ve gövdede sorgu o satırlarda düşerdi;
  ADR-0040 `jsonb` der. Seçilmedi.
- `ETag` ve `If-Match`: aynı kilidi başlıkla verir. Gövdedeki `baseVersion` zod ve üretilen istemciyle denetlenir, ara
  sunucular dokunmaz. Seçilmedi.
- Son yazan kazanır: iki sekmede sessiz veri kaybı. Seçilmedi.

## Geri uyumluluk

Migration 0009 yalnız bir tablo ve dizinlerini ekler; geri dönüş tabloyu bırakmaktır, önceki sürüm onu okumaz. API
eklemeleri geriye uyumludur. `MeExport` yeni bir isteğe bağlı bölüm taşır.

## Doğrulama

PGlite'ta ve yerel PostgreSQL 18.6'da: aynı sürüme dayanan 8 eşzamanlı güncellemeden yalnız biri yazılır (5 tur);
eşzamanlı 26 taslak ve 4 yol haritası oluşturma 20 ve 1'de durur. Kilit kaldırılınca PostgreSQL testi, sürüm koşulu
kaldırılınca iki test, purge adımı kaldırılınca iki test düşer. Sözleşme testi zod ile OpenAPI şemalarını bütün
düzeylerde karşılaştırır. Üretim derlemesi yerel PostgreSQL ve Redis ile çalıştırılıp uçlar HTTP üzerinden denendi (2 MB
kayıt, 409, 413, başka kaynak 403). Komutlar PR açıklamasındadır.

## Sonuçlar

- Tez, tarayıcıdan bağımsız olarak hesapta durabilir; iki sekme birbirini sessizce ezemez.
- Hesapla bağlanmamış taslakta iki sekme yine aynı tarayıcı kaydına yazar; son yazan kalır.
- Açık: bölümlü saklama, eski sürümler.
