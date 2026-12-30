# Kişisel veri işleme envanteri

TASLAK, Tarık onayı bekliyor. Sürüm: 2026-12-30 (taslak 8: hesapsız ilk yayın, ADR-0049; hesaplı düzenin satırları "Hesap
açılınca" tablosuna ayrıldı; öncesi 2026-12-26, taslak 7).
Uyum garantisi vermez.

Bu envanter `packages/db/src/schema` tablolarından, `packages/ai-gateway`, `packages/ledger` ve `apps/web` içindeki
gerçek veri akışından türetildi (kimlik, odeme ve yz-gecidi yolları 12 Kasım 2026 `main` üzerinde okundu; BYOK,
yayın modül kümesi ve ödeme anahtarı 15 Kasım 2026'da `packages/ai-gateway/src/byok`,
`apps/web/src/app/(kabuk)/_kabuk/yayin.ts` ve `apps/web/src/server/billing/acik.ts` üzerinde okundu; konu bulma kaydının yedeğe girmesi 30 Aralık 2026'da satır 32'ye işlendi); şablondan
değildir. Turkuaz Kampüs satırları ADR-0031 ile çıkarıldı; Kampüs tabloları şemada durur ama hiçbir yol onlara yazmaz
(silinmeleri mimar planında: docs/istekler/mimar-p1-sozlesme-temizligi.md).

İlk yayının kapsamı (ADR-0049): yazım masası (/kazu), tez yol haritası (/kazu/yol), konu bulma (/kazu/konu) ve rehberler.
Hesap yoktur (`KAZUIST_HESAP` kapalı): kayıt, giriş, hesap ve ödeme sayfaları ile `health` ve `version` dışındaki `/api`
uçları 404 döner. Sunucuda veri tabanı, Valkey, işçi ve e-posta gönderimi yoktur; bu yüzden aşağıdaki ikinci tablonun
hiçbir satırı oluşmaz. Yapay zekâ yalnız kullanıcının kendi OpenRouter anahtarıyla ve tarayıcısından çalışır.

## Kaynaklar

- 6698 sayılı Kanun (RG 7/4/2016, 29677), güncel metin mevzuat.gov.tr PDF'inden 12 Kasım 2026'da okundu: m.5/2 (a)
  ilâ (f), m.6 (7499 sayılı Kanunla değişik), m.9 (7499 sayılı Kanunla değişik, 2/3/2024), m.10 (a) ilâ (d), m.11 (a)
  ilâ (ğ), m.13/2, m.14/1, m.16/2. Aynı PDF'ten 23 Aralık 2026'da okundu: m.3/1-(ğ) ve (ı), m.5/2-(c) ve (f), m.6/1,
  m.6/3, m.6/4, m.7/1, m.10, m.12, m.28/1-(a) ve (c). kvkk.gov.tr aynı gün açılmadı (sertifika hatası); Kurul'un
  m.6/4 önlemlerine ilişkin kararı doğrulanmadı ve numarası yazılmadı.
- Saklama süreleri: 6102 sayılı TTK m.82/5-6 (on yıl, takvim yılı sonundan) ve 213 sayılı VUK m.253 (beş yıl, izleyen
  takvim yılından), ikisi de mevzuat.gov.tr PDF'inden 12 Kasım 2026'da okundu; Mesafeli Sözleşmeler Yönetmeliği
  m.20/1 (üç yıl, 2 Kasım doğrulaması); Ticari İletişim ve Ticari Elektronik İletiler Hakkında Yönetmelik m.13/2
  (üç yıl; RG 4/1/2020, 30998 değişikliği, Resmî Gazete sayfa görüntüsünden okundu). Hangi kaydın ticari defter
  dayanağı sayılacağı mali müşavirle teyit edilir.

## Hukuki sebep kısaltmaları

| Kod | Dayanak |
|---|---|
| 5/2-c | Sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması |
| 5/2-ç | Veri sorumlusunun hukuki yükümlülüğü |
| 5/2-e | Bir hakkın tesisi, kullanılması veya korunması |
| 5/2-f | Meşru menfaat (denge testi: `denge-testi.md`) |
| 5/1 | Açık rıza |

## Envanter: ilk yayın (hesapsız)

Rol sütununda VS veri sorumlusu demektir. A1 ve A2 dışındaki satırlar cihazda kalır; numaraları önceki sürümlerdekiyle
aynıdır.

| # | Veri kategorisi | Alanlar | Amaç | Hukuki sebep | Saklama | Konum ve alıcı | Rol | m.9 |
|---|---|---|---|---|---|---|---|---|
| A1 | Sayfa isteği | IP adresi; tarayıcının istekle gönderdiği teknik bilgi | Sayfayı göndermek | 5/2-f | Yalnız istek sürerken. Erişim kaydı tutulmaz, işlem sınırı sayacı yoktur, hata kaydında IP yoktur (`packages/log/src/index.ts` `logRequestError`). Provada ölçülür | Hetzner Online GmbH, Nürnberg (Almanya) | VS | ADR-0049 madde 5: geçici işleme istisna edildi, bir dayanak iddia edilmez (aktarim.md) |
| A2 | KVKK başvurusu, kaldırma talebi ve öteki iletiler | Ad, imza, adres, e-posta, telefon, varsa kimlik numarası, talep, cevabımız | Talebi cevaplamak ve cevabı ispatlamak | 5/2-ç (m.13), 5/2-e | Sonuçtan sonra üç yıl; kimlik numarası sonuçlanınca silinir ya da okunmaz hâle getirilir; başvuru içermeyen ileti işi bitince silinir (öneri, gerekçe aşağıda) | teknoloji@kulular.com kutusu ve şirketin erişimi sınırlı kaydı [DOĞRULANACAK: kutunun sağlayıcısı ve ülkesi, kaydın yeri; Tarık] | VS | Sağlayıcı öğrenilince (aktarim.md) |

Cihazda kalanlar ve tarayıcıdan doğrudan giden istek (hesaplı düzende de aynıdır):

| # | Veri kategorisi | Alanlar (tablo.sütun veya yer) | Amaç | Hukuki sebep | Önerilen saklama | Konum ve alıcı | Rol | m.9 yolu | Durum |
|---|---|---|---|---|---|---|---|---|---|
| 19 | Rehber ilerlemesi (Pratik açılırsa pratik ilerlemesi) | Tarayıcı localStorage: kazuist.rehber.v1. Pratik gizli olduğu için kazuist.pratik.v1 ve kazuist.pratik.deneme.v1 üretimde yazılmaz. Sunucuya gitmez | Rehber işaretleri | Veri sorumlusu işlemesi yok (cihazda) | Kullanıcı silene kadar | Yok. card_reviews, exam_attempts, guide_progress tablolarına bugün yazan kod yok | İşleme yok | Yok | Var (cihazda) |
| 30 | BYOK anahtarı ve ayarı | Tarayıcı oturum deposu (sessionStorage) anahtarı `kazuist.byok.v1`: sağlayıcı (yalnız openrouter), model kimliği, API anahtarı, zdr tercihi. "Bu cihazda hatırla" seçeneği kalktı; eski sürümün yerel depoya yazdığı anahtar ilk okumada oturum deposuna taşınır ve yerel depodan silinir (byok/settings.ts `readByokSettings`, PR #144). Anahtar Kazuist'e gönderilmez; tarayıcı yalnız `https://openrouter.ai` adresine yollar (anahtar denetimi `GET /api/v1/key` ve "Kazu'ya sor" çağrısı) | Kullanıcının kendi OpenRouter hesabıyla yorum alması | Veri sorumlusu işlemesi yok (cihazda; Kazuist anahtarı almaz) | Sekme kapanana ya da kullanıcı "Anahtarı sil" diyene kadar; tarayıcı kapanan sekmeyi geri açarsa geri gelebilir | Kullanıcının tarayıcısından OpenRouter, Inc. (ABD); istek `data_collection: deny`, seçimle `zdr: true` taşır (adapters/index.ts) | İşleme yok; istek için aktarim.md | aktarim.md, BYOK satırı | Var |
| 32 | /kazu cihaz kayıtları | IndexedDB `kazuist-kazu` (taslak ve ayrılan taslak ve yol haritası kopyaları; açılamazsa localStorage kazu.taslak.v1 ve kazu.taslak.ayrilan.v1). localStorage: kazu.taslak.kurtarma.v1 (kapanırken kalan son hal), kazu.yedek.tarih.v1 (son yedek günü), kazu.taslak.tarih.v1 (taslağın son kaydedildiği gün), kazu.yol.v1 (çalışma alanı, yöntem ailesi, veri toplama ve çözümleme notları (deneme, çözümleme adımları, ulaşılan sayı, ilk bulgu ve öğrencinin yorumu, ham verinin yeri, plandan sapma; H7), her alt soru için veri, araç ve çözümleme (`oneri.esleme.*`), araştırma sorusunun değişmeden önceki hâli (`konu.dayanak`), süreden sayılmayan yarıyıl sayısı, jürinin kararı, kabul edilen savunmanın tarihi ve enstitü kuralları dahil; sayının nedeni sorulmaz, sayı sağlayıcıya gitmez; araştırma verisinin kendisi sorulmaz ve veri toplama notları sağlayıcıya gitmez, öğrenci yine de katılımcı adı yazarsa üçüncü kişi verisi yalnız cihazda ve indirdiği yedekte kalır), kazu.kurum.v1 (kayıt tarihi sorusunun cevabı, yani sınır tarihinden önce ya da sonra oluşu da burada) (yol haritasında seçilen üniversitenin kimliği, adı ve türü ile enstitü; anabilim dalı sorulmaz; hesap kopyasına, yedek dosyasına ve sağlayıcıya gitmez, kural paketi seçimden bağımsız iki dosyadan yüklendiği için sunucu hangisi olduğunu öğrenmez; alıntı dosyası istenince okunmuş bir üniversitenin seçildiği anlaşılabilir), kazu.yariyil.v1 (yarıyıl sayısı, öğrencinin onu en son söylediği gün, sorunun en son gösterildiği gün; hesap kopyasına, yedek dosyasına ve sağlayıcıya gitmez), kazu.kur.v1 (bitmemiş kurulumun yanıtları: konu belli mi, program, yarıyıl, sayılmayan yarıyıl, alan, üniversite ve enstitü, biten aşamalar; yol haritası çıkınca silinir; hesap kopyasına, yedek dosyasına ve sağlayıcıya gitmez), kazu.konu.v1 (konu bulma: yedi soruya yanıtlar, en çok üç aday, sonraya bırakılan işler, işaretler, son kalınan soru ve yerinden çıkan yazılar; kişi adı yazılmaması istenir, öğrenci yine de ad yazarsa üçüncü kişi verisi yalnız cihazda, indirdiği Word dosyasında ve yedek dosyasında kalır; yedek dosyasına girer, hesap kopyasına ve sağlayıcıya gitmez; seçilen aday, yol haritası kurulana kadar işaretli durur; öğrenci isterse araştırma sorusu ve merak, yakın çalışma, kaynak yanıtları kazu.yol.v1'in boş alanlarına yazılır, oradan onun kurallarına uyar), kazu.konu.ayrilan.v1 (konu bulmada açılamayan kaydın olduğu gibi kopyası, öğrenci silene kadar; indirdiği yedek dosyasına girer, hesap kopyasına ve sağlayıcıya gitmez), kazu.duzeltme.v1 (düzeltme listesi, en çok 300 satır: danışman, komite, jüri ya da enstitünün isteği ve öğrencinin yanıtı; ad sorulmaz, öğrenci yine de ad yazarsa üçüncü kişi verisi yalnız cihazda ve indirdiği yedek dosyasında kalır; hesap kopyasına ve sağlayıcıya gitmez), kazu.masa.adim.v1 (panelde son açılan adımın numarası), kazu.yz.kayit.v1 (tarih, adım, model, rastgele numara ve cevabın gelip gelmediği; metin sağlayıcıya çıkarken yazılır, metnin kendisi yazılmaz; en çok 1.000 satır), kazu.yz.izin.v1 (gönderim onayının günü, ücretsiz model onayı), kazu.yz.kural.v1 (üniversitenin yapay zekâ kuralı için beş cevaptan biri ve günü; üniversite adı yok), kazu.taslak.yedek.v1, kazu.yolculuk.yedek.v1 | Yazım, yol haritası, kullanım beyanı taslağı, kurala aykırı gönderimi önlemek, çakışmada geri dönüş | Veri sorumlusu işlemesi yok (cihazda); hesapta saklanırsa satır 31 | Kullanıcı tarayıcı verilerini silene ya da yeni kayıt üzerine yazana kadar. Çıkış ve hesap silme kaldırmaz | Yok. İzin kaydı consents tablosuna yazılmaz; açık rıza değil, bilgilendirme teyididir | İşleme yok | Yok | Var (cihazda); iki yedek anahtarı yalnız hesapta saklama açılınca oluşur |
| 33 | "Kazu'ya sor" isteği | O adımın alanları ya da seçilen bölüm (en çok 13.000 karakter), çalışma türü ya da program ve yarıyıl, seçildiyse çalışma alanı ve doktora niteliği. Üniversite kuralına verilen cevap adıma izin vermiyorsa istek kurulmaz (kural.ts `kapidanSor`). Tarayıcı maskeler (yorum.ts `hazirla`) ve göndermeden önce tanıdığı biçimdeki tanımlayıcıları yeniden denetler; tanımadığı biçimdeki tanımlayıcı geçer. Öğrenci numarası olabilecek uzun sayı gizlenmez, öğrenciye sorulur. Ada benzeyen sözcükler de sorulur. Yazar ve kurum adları ile dosya numarası maskelenmez; kişi adı, adres, doğum tarihi ya da öğrenci numarası tanınmazsa metinde kalabilir | Öğrencinin metnine soru ve eleştiri | Kazuist sunucusu isteği almaz; rol ve m.9 değerlendirmesi açık (aktarim.md) | Kazuist'te saklanmaz; yorum tarayıcıda (satır 32), hesapta saklanıyorsa satır 31 | Kullanıcının tarayıcısından OpenRouter, Inc. (ABD); `data_collection: deny`, seçimle `zdr: true`. Tez metni ve savunma cevapları ücretsiz modele gitmez; konu ve yeterlikte ücretsiz model ayrı onay ister (kural.ts `modelAcik`). Dipnot metni gitmez, yalnız yeri ve durumu gider | aktarim.md, "Kazu'ya sor" satırı | aktarim.md, "Kazu'ya sor" satırı | Var |

### Başvuru kaydı neden üç yıl (öneri)

- Süre bir kanun maddesinden alınmadı; Tarık'ın onayıyla kesinleşir.
- Alt sınır: başvurana cevap 30 gün içinde verilir (6698 m.13/2) ve şikâyet, başvurudan itibaren en geç 60 gün içinde yapılır
  (m.14/1). Kayıt bu süreler dolmadan silinirse cevap verildiği gösterilemez.
- Üst sınır: başvuran zararının giderilmesini de isteyebilir (m.11/1-ğ, m.14/3); bu istek şikâyet süresinden sonra da gelebilir.
  Üç yıl buna pay bırakır, kaydı süresiz tutmaz.
- Kimlik numarası yalnız kimliği doğrulamak içindir; sonuçtan sonra gerekmez (m.4/2-ç, m.7/1).
- Satır 21 ve 22'deki öneriyle aynıdır; hesap açılınca süre değişmez.
- Silme elle yapılır: yılda bir kayıt taranır, süresi dolan silinir. Bunu yapan kişi belli olmalıdır.

## Envanter: hesap açılınca

Bu tablo hesaplı düzeni (ADR-0047) anlatır ve `KAZUIST_HESAP=1` olmadan hiçbir satırı oluşmaz. Hesap açılmadan önce
barındırma yeri ve m.9 dayanağı yeniden kararlaştırılır (ADR-0049 madde 5 ve 7), tablo o karara göre güncellenir.

Konum sütunu: "Hetzner" Hetzner Online GmbH'nin AB içindeki veri merkezi demektir (ADR-0030, ADR-0033); bu bir yurt
dışı aktarımdır ve dayanağı `aktarim.md`'dedir. Önerilen saklama süreleri imha politikası taslağıdır; Tarık onayıyla
kesinleşir, ardından mimar `retention.sweep` iş türünü ekler.

Rol sütununda VS veri sorumlusu demektir. "m.9 yolu" sütununda SS2, Kanun'un m.9/4-(c) bendindeki standart sözleşme
yolu ve Standart Sözleşme 2'dir (imza ve bildirim bekliyor). "Hesaplı yayın" sütunu satırın hesap açıldığında oluşup oluşmadığını
söyler; kapalı bir satır açılmadan önce hukuki metinlere geri eklenir (content/hukuki/README.md, "Kapalı özellikler").

| # | Veri kategorisi | Alanlar (tablo.sütun veya yer) | Amaç | Hukuki sebep | Önerilen saklama | Konum ve alıcı | Rol | m.9 yolu | Hesaplı yayın |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Kimlik ve iletişim | users.email, users.name, users.image, users.email_verified | Hesap, giriş, hizmet bildirimi; satın almada ad soyad zorunlu (odeme/page.tsx en az iki parça) | 5/2-c | Hesap süresince; silme talebinden 14 gün sonra kalıcı silme (account.purge, ACCOUNT_PURGE_GRACE_DAYS) | Hetzner; e-posta sağlayıcısı | VS | SS2; e-posta sağlayıcısınınki seçilince | Var; users.image yazılmaz (Google ve Apple ile giriş yok) |
| 2 | Kimlik doğrulama | accounts (provider_id, account_id, password özeti, access_token, refresh_token, id_token), passkeys (public_key, credential_id, aaguid), two_factors (secret, backup_codes; Better Auth ile şifreli), verifications | Giriş güvenliği; Google ve Apple ile giriş; yönetici için TOTP | 5/2-c | Hesap süresince; verifications expires_at ile | Hetzner; Google, Apple (kullanıcı seçerse) | VS | SS2 | Var: parola, geçiş anahtarı, e-posta kodu, TOTP. Google ve Apple ile giriş düğmesi arayüzde yok |
| 3 | İşlem güvenliği | sessions.ip_address, user_agent, auth_method, expires_at | Oturum yönetimi, kötüye kullanımın önlenmesi | 5/2-f, 5/2-ç | Oturum bitiminden sonra en çok 6 ay (öneri); süre avukat cevabıyla kesinleşir. Süresi dolan oturum satırını silen iş yok; satır çıkışta ya da hesap silinince gider | Hetzner | VS | SS2 | Var |
| 4 | Ücretsiz hak sayaçları | Valkey anahtarları `free:ip:<IP özeti>:<gün>`, `credits:user:<hesap özeti>:<gün>`; özet anahtarlı SHA-256'nın ilk 24 karakteri (gecit.ts `keyedHash`) | Günlük ücretsiz özet hakkı, harcama tavanı | 5/2-f | Bir gün (anahtar ömrü) | Hetzner | VS | SS2 | Kapalı |
| 5 | Eğitim bilgisi | edu_verifications.email, code_hash, attempts, verified_at; profiles.edu_verified | edu.tr doğrulamasıyla öğrenci hakkı | 5/2-c | Hesap süresince; kod expires_at ile. Yıllık yenileme yok: öğrenci rolü kendiliğinden düşmez; özet hakkı son bir yıldaki doğrulamaya bakar (server/auth/edu.ts `eduStillValid`) | Hetzner | VS | SS2 | Var |
| 6 | Profil ve tercih | profiles.target_profession, avatar, tone, plan; notification_prefs | Kişiselleştirme, bildirim tercihi | 5/2-c | Hesap süresince | Hetzner | VS | SS2 | Var |
| 7 | Pazarlama izni | consents (kind=acik_riza_pazarlama) | Kampanya e-postası | 5/1 ve İYS kaydı | Rıza geri alınana kadar; kanıt onayın sona ermesinden itibaren üç yıl (Ticari İletiler Yön. m.13/2) | Hetzner; İYS | VS | SS2 | Kapalı (`KAZUIST_KAMPANYA_IZNI`): izin sorulmaz |
| 8 | Koşul kabulü, 18 yaş beyanı, aydınlatmanın sunulduğu bilgisi ve izinler | consents (user_hash, kind, version, granted, context, created_at); orders.consent_versions | Sözleşmenin, bilgilendirmenin ve izinlerin ispatı | 5/2-ç, 5/2-e | Ekle-yalnız; hesap silinince user_id NULL, user_hash kalır. Sipariş onayları sipariş kaydıyla aynı süre; diğerleri son işlemden itibaren on yıl (öneri; genel zamanaşımı mali müşavir ve Tarık teyidiyle) | Hetzner | VS | SS2 | Var; sipariş onayları kapalı |
| 9 | Müşteri işlem | orders, payments (provider_payment_id, amount_kurus, status, raw), subscriptions, refund_requests, refund_request_items, coupon_redemptions, webhook_events.payload, idempotency_keys | Satış, iade, mutabakat | 5/2-c, 5/2-ç | Takvim yılı sonundan itibaren on yıl (TTK m.82); idempotency_keys expires_at ile | Hetzner; iyzico (Türkiye), mali müşavir | VS | SS2 | Kapalı |
| 10 | Sipariş anı sözleşme metni | order_legal_documents (filled_text içinde ad soyad ve e-posta), order_legal_document_deliveries | Sözleşmenin kalıcı veri saklayıcısıyla verilmesi ve ispatı (ADR-0027) | 5/2-ç, 5/2-e | En az üç yıl (Mesafeli Yön. m.20/1); satış kaydıyla birlikte on yıl önerilir | Hetzner; e-posta sağlayıcısı | VS | SS2; e-posta sağlayıcısınınki seçilince | Kapalı |
| 11 | Finans (fatura) | invoices (number, total_kurus, pdf_object_key) | Fatura düzenleme | 5/2-ç | Takvim yılı sonundan itibaren on yıl (TTK m.82; VUK m.253 beş yıl) | Hetzner; e-Arşiv entegratörü, Gelir İdaresi | VS | SS2 | Kapalı |
| 12 | Kart verisi | Kazuist'te tutulmaz (plan 9.2/4) | Ödeme | İşleme yok | Tutulmaz | iyzico doğrudan toplar | İşleme yok | Yok (iyzico Türkiye'de) | Kapalı |
| 13 | Uygulama içi satın alma | iap_transactions (transaction_id, original_transaction_id, product_id, signed_payload) | iOS kredi | 5/2-c | Satış kayıtlarıyla aynı | Hetzner; Apple (kullanıcı ile Apple ilişkisi). iOS uygulaması depoda henüz yok | VS | SS2 | Kapalı |
| 14 | Cüzdan ve defter | wallets, credit_lots, ledger_entries, ledger_transactions, reservations | Kredi bakiyesi | 5/2-c, 5/2-ç | Değiştirilemez defter; satış kayıtlarıyla aynı | Hetzner | VS | SS2 | Kapalı |
| 15 | Kullanıcı içeriği (kitaplık) | library_items.note | Kaydettiklerim | 5/2-c | Hesap süresince | Hetzner | VS | SS2 | Kapalı. İndirilen hesap dosyasında yer almaz (docs/istekler/on-yuz-hesap-verisi-indirme.md); açılmadan önce eklenir |
| 16 | Kullanıcı içeriği (yazma) | Yüklenen belge ve yapıştırılan metin bellekte okunur, diske yazılmaz (yazma/_cekirdek/metin-cikarma.ts, worker-py/docxcheck/api.py). Kural çıkarma açılırsa kurallar ve alıntılar template_rules, template_rule_evidence. writing_projects (title, deadline, kelime sayıları), writing_logs.note, reminders yalnız Kalemcik arayüzünden yazılır; Kalemcik kapalıyken yeni kayıt açılamaz, sahibi eski kaydını okuyup silebilir (ADR-0047) | Biçim denetimi ve kısaltmalar cetveli; açılırsa kılavuzdan şablon ve yazma takibi | 5/2-c | Belge ve metin istek süresince; tablolar hesap süresince, onaylanmayan kurallar 30 gün | Hetzner; kural çıkarma açılırsa maskeli metin OpenRouter üzerinden YZ modeline (yazma/_sunucu/yz.ts) | VS | SS2 | Kapalı |
| 17 | Kaynaklı özet sorusu | İstek gövdesi; veri tabanına yazılmaz, log yalnız meta veri (ai-gateway/src/observe.ts). BYOK'ta `POST /v1/answers/prepare` gövdesi (soru, sağlayıcı, model, derinlik, süzgeçler; anahtar yok) ve `POST /v1/answers/verify` gövdesi (nonce, imza, özet cümleleri; `save: false`, ara/_sunucu/ozet.ts `savedId: null`) | Kaynaklı özet ve BYOK cümle doğrulaması | 5/2-c | İstek süresince; tek kullanımlık nonce 10 dakika | Platform: maskeli metin sunucudan OpenRouter üzerinden YZ modeline. BYOK: maskeli paket tarayıcıya döner, tarayıcı kendisi OpenRouter'a gönderir (satır 30) | VS (soru ve cümleler sunucuda işlenirken) | SS2; OpenRouter için satır 30 | Kapalı |
| 18 | YZ kullanım meta verisi | Log satırı: requestId, işlem, mod, sağlayıcı, model, token, süre, maliyet, userHash, sonuç; provider_costs (kişiye bağlı değil) | Maliyet ve kötüye kullanım | 5/2-f | Log saklama süresi altyapıda belirlenir [DOĞRULANACAK: altyapi log döndürme ayarı] | Hetzner | VS | SS2 | Kapalı (platform çağrısı yok) |
| 20 | /tespit metni | Yalnız tarayıcı belleği; ağ ve depolama yok (tespit.test.ts) | Yazım izi denetimi | İşleme yok | Sayfa kapanınca | Yok | İşleme yok | Yok | Kapalı |
| 21 | Kaldırma talebi | takedown_requests (requester_name, reason, rights_info, contact_email, target) | Telif ve kişisel veri kaldırma | 5/2-ç (m.13), 5/2-e | Sonuçlandıktan sonra üç yıl (öneri) | Hetzner; yönetim ekibi. E-postayla gelen talep kurumsal kutuda ve şirketin başvuru kaydında durur (docs/runbook/basvurular.md); kutunun sağlayıcısı, konumu ve kaydın yeri [DOĞRULANACAK: Tarık] | VS | SS2; kurumsal kutununki sağlayıcı yazılınca | Var; talep yalnız e-postayla gelir, tabloya yazılmaz |
| 22 | KVKK başvurusu | kvkk_requests (requester_name, nationality, identity_enc şifreli, address, contact_email, phone, detail, response_summary) | m.11 haklarının kullanımı | 5/2-ç | Sonuçlandıktan sonra üç yıl; identity_enc sonuçlanınca silinir (öneri) | Hetzner. E-postayla, KEP'le ya da postayla gelen başvuru satır 21'deki kutuda ve kayıtta durur; içinde kimlik numarası ve adres olabilir [DOĞRULANACAK: Tarık, saklama yeri] | VS | SS2; kurumsal kutununki sağlayıcı yazılınca | Var |
| 23 | Bildirim cihazı | push_subscriptions (endpoint, keys, channel, environment) | Web Push ve APNs | 5/2-c | Abonelik iptaline veya uç geçersizleşene kadar | Hetzner; tarayıcı itme hizmeti, Apple APNs (bildirim metni genel, kişisel veri yok) | VS | SS2; itme hizmetleri aktarim.md | Kapalı: arayüzde cihaz kaydı yapan kod yok |
| 24 | Denetim kaydı | audit_log (actor_hash, action, subject, reason, diff) | Güvenlik, hesap verebilirlik | 5/2-f, 5/2-ç | Ekle-yalnız; iki yıl (öneri). Hesap silinince numara ve e-posta satırlardan çıkar, anahtarlı özet kalır (ADR-0046) | Hetzner | VS | SS2 | Var |
| 25 | İş kuyruğu | jobs.payload, jobs.result, jobs.error | İşlerin yürütülmesi | 5/2-c | Biten iş 14 gün, başarısız ve ölü iş 90 gün sonra silinir (kod: `packages/db/src/jobs.ts` `pruneJobsSql`, ADR-0035); süre onayı Tarık'tan | Hetzner | VS | SS2 | Var |
| 26 | Corpus içindeki üçüncü kişi verileri | records.text, chunks.text, anonymization_spans, sources_raw (ham arşiv) | Yargı kararlarına akademik erişim | 5/2-f (denge-testi.md) ve m.4/2 | Ham arşiv: yeniden anonimleştirme gerektikçe, en kısa süre [DOĞRULANACAK: veri-toplama ajanından süre]; anonim metin süresiz | Hetzner (T4 kararı açık: K-11 ham metnin Türkiye'de işlenmesini istiyor); yayın yalnız anonim metinle | VS | SS2 | Kapalı: ilk yayında karar yüklenmez ve gösterilmez; sunucudaki tabloların boş olduğu kurulumda denetlenir |
| 27 | Analitik | Umami; kodda yok, etkin değil | Ürün ölçümü | 5/1 (etkinleştirilirse) | [DOĞRULANACAK: etkinleştirilirse Umami saklama ayarı] | Kendi sunucumuz | VS | SS2 | Kapalı |
| 28 | Hata izleme | GlitchTip; kodda SDK yok, etkin değil | Hata ayıklama | 5/2-f | 90 gün (öneri) | Kendi sunucumuz | VS | SS2 | Kapalı |
| 29 | Yedekler | Veri tabanı ve depo yedekleri (kazu_documents dahil) | Kesinti ve kayıptan kurtarma | 5/2-f, 5/2-ç | Yedekleme düzenli çalışırken silinen veri yedekte en çok 30 gün: yedek ömrü 21, pay 2, sağlayıcının kopyaları en çok 7 gün; aşan ayarla yedek çalışmaz (infra/backup/lib.sh `check_retention`). İstisna: yedek alınamazsa eskiler yine silinir (günlük `kazuist-expire.timer`), son veri tabanı yedeği arıza giderilene kadar kalır; uyarı 22. günde gelir | Sağlayıcı ve konum seçilmedi (review.md T9). Hetzner Storage Box seçilirse Standart Sözleşme 2 Ek I'e yazılır | VS | Sağlayıcı seçilince (aktarim.md) | Var |
| 31 | Kullanıcı içeriği (hesapta saklanan taslak ve tez yol haritası) | kazu_documents (user_id, kind, title, body, version, created_at, updated_at). `taslak` gövdesi: çalışma türü, tam metin, Kazu panelinin çalışması ve yorumlar. `yolculuk` gövdesi: program, yarıyıl, işaretler, sınav ve düzeltme tarihleri, yanıtlar, yorumlar. İkisinde de `yz`: tarayıcıdaki yapay zekâ kullanım kaydının tamamı (tarih, adım, model, rastgele numara) | Kullanıcının çalışmasını hesabında tutması, cihazlar arası açma, çakışma denetimi | Kullanıcının kendi sıradan verisi için 5/2-c. Metindeki üçüncü kişiler ve özel nitelikli veri için dayanak açık (aşağıda) | Kullanıcı "Hesabımdan kaldır" diyene ya da hesap süresince; hesap silmede 14 gün sonra `account.purge` kendi adımıyla siler. Yedek kalıntısı satır 29. En çok 20 taslak ve bir yol haritası, belge başına 2 MB | Hetzner. Bu uçlardan YZ sağlayıcısına gitmez, loga yazılmaz (ADR-0042 madde 7). Yalnız "Hesabımda sakla" ile başlar; üretimde kapalı | VS; metindeki başka kişiler için avukat cevabı bekleniyor | SS2 | Kapalı (`KAZUIST_KAZU_HESAP`) |
| 34 | İşlem sınırı sayaçları | Valkey anahtarları `<kural adı>:<IP adresi>` ya da `<kural adı>:<hesap numarası>` (server/auth/rate-limit.ts). Kod iletisi ve parola denemesi sayaçlarında e-posta adresinin HMAC-SHA256 özeti (server/auth/hash.ts `mailboxHash`, `loginHash`), hesabı olmayan adresler için de; IPv6'da IP yerine /64 öneki (`ipSubject`). Kapalı modüllerin sayacı (ara/_sunucu/hiz.ts) Ara ya da atıf ağı açılmadan önce bu satırla eşleştirilir | Kısa sürede çok sayıda istek gönderilmesini, bir adrese çok sayıda kod iletisi gitmesini ve parola denemelerini önlemek | 5/2-f | Pencere süresince; en uzunu bir gün | Hetzner | VS | SS2 | Var |
| 35 | Silme listesi | Veri tabanının dışında: sunucuda `/var/lib/kazuist-backup/deletions.tsv` ve şifreli yedek deposu. Hesap numarası (UUID), isteğin zamanı, silme zamanı; ad ve e-posta yok (infra/backup/sql/deletions-load.sql) | Yedekten geri dönülürse silinmiş hesabı yeniden kapatıp silmek | 5/2-ç (m.7, m.12) | Silme tamamlandıktan 23 gün sonra listeden çıkar; sahibi hesabı geri açarsa listenin sonraki yenilenmesinde (15 dakikada bir) çıkar; yedekteki eski kopyası en çok 2 gün ve sağlayıcı süresi (en çok 7 gün) kadar sonra gider. Yedek alınamazsa satır 29'daki istisna geçerlidir | Hetzner; yedek sağlayıcısı (satır 29) | VS | SS2; yedek sağlayıcısınınki seçilince | Var |

## Özel nitelikli veri

Kullanıcıdan özel nitelikli veri istenmez. Corpus metinlerinde geçen m.6 verisi Ek E sıkı moduyla
genelleştirilir veya maskelenir (corpus ilk yayında yok). Yazım masasındaki metin kullanıcının kendi içeriğidir; kullanım
koşulları başkasının özel nitelikli verisini Kazu'ya göndermeyi yasaklar.

### Hesapta saklanan çalışma (satır 31): değerlendirme

Kesin görüş değildir; açık sorular avukata gider (docs/istekler/mimar-kazu-belgeleri-hukuk-uyum.md, Durum).

1. Öğrencinin kendi sıradan verisi: saklamayı öğrenci ister ve hizmet budur; 5/2-c dayanak olarak önerilir. Ayrıca
   açık rıza istenmez.
2. Metinde geçen başka kişiler (görüşülen kişi, davanın tarafı): m.5/2-(c) sözleşmenin taraflarına ait veriyi anlatır,
   bu kişileri kapsamaz. m.28/1-(c) bilimsel amaçlı işlemeye koşullu bir istisna tanır; öğrenci için geçerli olsa bile
   metni barındıran Kazuist'e uzanıp uzanmadığı açıktır.
3. Özel nitelikli veri: m.6/3'teki haller arasında sözleşmenin ifası ve meşru menfaat yoktur. m.6/4 ayrıca Kurul'un
   belirlediği yeterli önlemleri ister. Gövde veri tabanında düz `jsonb` durur; alan şifrelemesi yoktur.
4. Kullanım koşullarındaki yasak bir işleme şartı değildir, yalnız bir tedbirdir ve tek başına yeterli sayılmamalıdır.
   Kaydetme anında kısa bir uyarı da gerekir. Uyarı aydınlatma metnine yazıldı; `packages/i18n/tr/kazu.json`
   `hesap.onay` için ifade önerildi (orkestra işler).

## Açık noktalar

1. Önerilen saklama sürelerinin Tarık onayı; onaydan sonra mimar `retention.sweep` iş türü (docs/istekler/
   mimar-yonlendirme-hukuk-uyum.md madde 3).
2. accounts tablosunda OAuth access_token ve refresh_token saklanması, yalnız giriş için gerekmiyorsa azaltılmalı
   (veri minimizasyonu, m.4/2-ç); kimlik ajanına önceki istek açık.
3. `packages/db/src/schema/billing.ts` `order_legal_documents` açıklaması "restricted Turkish database" diyor;
   ADR-0033 ile veri tabanı Hetzner'dadır (mimar, istek dosyası).
4. Satır 3, 31 ve 33 için hukukçu görüşü alınmadı. İlk yayında yalnız 33 oluşur.
5. Hesap açılınca: yedek sağlayıcısı seçilmedi (satır 29). Seçilince konum, aktarım dayanağı ve anlık görüntü süresi bu envantere,
   aydınlatma 4'e ve gizlilik 3'e yazılır.
6. A2 için: kutunun sağlayıcısı ve ülkesi, kaydın yeri, kutuyu okuyan kişi (Tarık).
7. Kapandı (25 Aralık 2026): Traefik erişim günlüğü tutulmaz, süre 0 gündür (altyapi kararı, docs/runbook/ilk-kurulum.md,
   "Erişim günlüğü"). Kararın sunucuda uygulandığı kurulumda denetlenir. Günlük açılırsa, inceleme için geçici olsa bile, bu
   tabloya ve gerekiyorsa aydınlatma 2'ye satır eklenir.
