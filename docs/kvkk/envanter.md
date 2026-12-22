# Kişisel veri işleme envanteri

TASLAK, Tarık onayı bekliyor. Sürüm: 2026-12-23 (taslak 4: satır 31-33, /kazu ve /kazu/yol, ADR-0041 ve ADR-0042;
öncesi 2026-11-15, taslak 3, ADR-0038 dar çekirdekli ilk yayın). Uyum garantisi vermez.

Bu envanter `packages/db/src/schema` tablolarından, `packages/ai-gateway`, `packages/ledger` ve `apps/web` içindeki
gerçek veri akışından türetildi (kimlik, odeme ve yz-gecidi yolları 12 Kasım 2026 `main` üzerinde okundu; BYOK,
yayın modül kümesi ve ödeme anahtarı 15 Kasım 2026'da `packages/ai-gateway/src/byok`,
`apps/web/src/app/(kabuk)/_kabuk/yayin.ts` ve `apps/web/src/server/billing/acik.ts` üzerinde okundu); şablondan
değildir. Turkuaz Kampüs satırları ADR-0031 ile çıkarıldı; Kampüs tabloları şemada durur ama hiçbir yol onlara yazmaz
(silinmeleri mimar planında: docs/istekler/mimar-p1-sozlesme-temizligi.md).

İlk yayının kapsamı (ADR-0038 madde 8): Ara ve kaynaklı özet, Kaydettiklerim, Yazma (şablon ve kısaltma), Rehberler
ve /tespit. ADR-0041 bu kapsama /kazu ve /kazu/yol'u ekledi; hesapta saklama üretimde kapalıdır
(`KAZUIST_KAZU_HESAP`). Pratik, Kalemcik ve atıf ağı üretimde gösterilmez ve rotaları 404 döner; API uçları
(`/api/v1/decks`, `/api/v1/citation-network`, `/api/v1/records/{id}/network`, `/api/v1/writing-projects`) çalışır
durumda kalır. Kredi satışı kapalıdır (`odemeAcik` iyzico anahtarları yokken false): satış satırları (9, 10, 11, 13,
14) tablo olarak durur, ilk yayında satış kaynaklı kayıt oluşmaz. iOS uygulaması depoda yoktur.

Veri sorumlusu: Kulular Bilişim Teknolojileri Ltd. Şti. MERSİS 0591095454600001, Ankara Ticaret Sicili 550123,
Kızılırmak Mah. 1450 Sk. Hayat Plaza No: 16 Çankaya / Ankara (onay 2026-10-20, docs/kararlar.md). KEP: [YER TUTUCU, Tarık'tan].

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

## Envanter

Konum sütunu: "Hetzner" Hetzner Online GmbH'nin AB içindeki veri merkezi demektir (ADR-0030, ADR-0033); bu bir yurt
dışı aktarımdır ve dayanağı `aktarim.md`'dedir. Önerilen saklama süreleri imha politikası taslağıdır; Tarık onayıyla
kesinleşir, ardından mimar `retention.sweep` iş türünü ekler.

| # | Veri kategorisi | Alanlar (tablo.sütun veya yer) | Amaç | Hukuki sebep | Önerilen saklama | Konum ve alıcı |
|---|---|---|---|---|---|---|
| 1 | Kimlik ve iletişim | users.email, users.name, users.image, users.email_verified | Hesap, giriş, hizmet bildirimi; satın almada ad soyad zorunlu (odeme/page.tsx en az iki parça) | 5/2-c | Hesap süresince; silme talebinden 14 gün sonra kalıcı silme (account.purge, ACCOUNT_PURGE_GRACE_DAYS) | Hetzner; e-posta sağlayıcısı |
| 2 | Kimlik doğrulama | accounts (provider_id, account_id, password özeti, access_token, refresh_token, id_token), passkeys (public_key, credential_id, aaguid), two_factors (secret, backup_codes; Better Auth ile şifreli), verifications | Giriş güvenliği; Google ve Apple ile giriş; yönetici için TOTP | 5/2-c | Hesap süresince; verifications expires_at ile | Hetzner; Google, Apple (kullanıcı seçerse) |
| 3 | İşlem güvenliği | sessions.ip_address, user_agent, auth_method, expires_at | Oturum yönetimi, kötüye kullanımın önlenmesi | 5/2-f, 5/2-ç | Oturum bitiminden sonra en çok 6 ay (öneri) [DOĞRULANACAK: 5651 sayılı Kanun kapsamında Kazuist'in yer sağlayıcı sayılıp sayılmadığı ve trafik bilgisi süresi] | Hetzner |
| 4 | Ücretsiz hak sayaçları | Valkey anahtarları `free:ip:<IP özeti>:<gün>`, `credits:user:<hesap özeti>:<gün>`; özet anahtarlı SHA-256'nın ilk 24 karakteri (gecit.ts `keyedHash`) | Günlük ücretsiz özet hakkı, harcama tavanı | 5/2-f | Bir gün (anahtar ömrü) | Hetzner |
| 5 | Eğitim bilgisi | edu_verifications.email, code_hash, attempts, verified_at; profiles.edu_verified | edu.tr doğrulamasıyla öğrenci hakkı | 5/2-c | Yıllık yenileme; kod expires_at ile | Hetzner |
| 6 | Profil ve tercih | profiles.target_profession, avatar, tone, plan; notification_prefs | Kişiselleştirme, bildirim tercihi | 5/2-c | Hesap süresince | Hetzner |
| 7 | Pazarlama izni | consents (kind=acik_riza_pazarlama) | Kampanya e-postası | 5/1 ve İYS kaydı | Rıza geri alınana kadar; kanıt onayın sona ermesinden itibaren üç yıl (Ticari İletiler Yön. m.13/2) | Hetzner; İYS |
| 8 | Rıza ve onay kanıtı | consents (user_hash, kind, version, granted, context, created_at); orders.consent_versions | Onayın ispatı | 5/2-ç, 5/2-e | Ekle-yalnız; hesap silinince user_id NULL, user_hash kalır. Sipariş onayları sipariş kaydıyla aynı süre; diğerleri son işlemden itibaren on yıl (öneri; genel zamanaşımı mali müşavir ve Tarık teyidiyle) | Hetzner |
| 9 | Müşteri işlem | orders, payments (provider_payment_id, amount_kurus, status, raw), subscriptions, refund_requests, refund_request_items, coupon_redemptions, webhook_events.payload, idempotency_keys | Satış, iade, mutabakat | 5/2-c, 5/2-ç | Takvim yılı sonundan itibaren on yıl (TTK m.82); idempotency_keys expires_at ile | Hetzner; iyzico (Türkiye), mali müşavir |
| 10 | Sipariş anı sözleşme metni | order_legal_documents (filled_text içinde ad soyad ve e-posta), order_legal_document_deliveries | Sözleşmenin kalıcı veri saklayıcısıyla verilmesi ve ispatı (ADR-0027) | 5/2-ç, 5/2-e | En az üç yıl (Mesafeli Yön. m.20/1); satış kaydıyla birlikte on yıl önerilir | Hetzner; e-posta sağlayıcısı |
| 11 | Finans (fatura) | invoices (number, total_kurus, pdf_object_key) | Fatura düzenleme | 5/2-ç | Takvim yılı sonundan itibaren on yıl (TTK m.82; VUK m.253 beş yıl) | Hetzner; e-Arşiv entegratörü, Gelir İdaresi |
| 12 | Kart verisi | Kazuist'te tutulmaz (plan 9.2/4) | | | | iyzico doğrudan toplar |
| 13 | Uygulama içi satın alma | iap_transactions (transaction_id, original_transaction_id, product_id, signed_payload) | iOS kredi | 5/2-c | Satış kayıtlarıyla aynı | Hetzner; Apple (kullanıcı ile Apple ilişkisi). iOS uygulaması depoda henüz yok |
| 14 | Cüzdan ve defter | wallets, credit_lots, ledger_entries, ledger_transactions, reservations | Kredi bakiyesi | 5/2-c, 5/2-ç | Değiştirilemez defter; satış kayıtlarıyla aynı | Hetzner |
| 15 | Kullanıcı içeriği (kitaplık) | library_items.note | Kaydettiklerim | 5/2-c | Hesap süresince | Hetzner |
| 16 | Kullanıcı içeriği (yazma) | Yüklenen kılavuz bellekte okunur, diske yazılmaz (yazma/_cekirdek/metin-cikarma.ts); çıkarılan kurallar ve alıntılar template_rules, template_rule_evidence. writing_projects (title, deadline, kelime sayıları), writing_logs.note, reminders yalnız Kalemcik arayüzünden yazılır; Kalemcik ilk yayında gizli, `/api/v1/writing-projects` ucu çalışır durumda (ADR-0038 madde 8) | Kılavuzdan şablon; Kalemcik açılırsa yazma takibi | 5/2-c | Hesap süresince | Hetzner; kural çıkarmada maskeli metin OpenRouter üzerinden YZ modeline (yazma/_sunucu/yz.ts) |
| 17 | Kaynaklı özet sorusu | İstek gövdesi; veri tabanına yazılmaz, log yalnız meta veri (ai-gateway/src/observe.ts). BYOK'ta `POST /v1/answers/prepare` gövdesi (soru, sağlayıcı, model, derinlik, süzgeçler; anahtar yok) ve `POST /v1/answers/verify` gövdesi (nonce, imza, özet cümleleri; `save: false`, ara/_sunucu/ozet.ts `savedId: null`) | Kaynaklı özet ve BYOK cümle doğrulaması | 5/2-c | İstek süresince; tek kullanımlık nonce 10 dakika | Platform: maskeli metin sunucudan OpenRouter üzerinden YZ modeline. BYOK: maskeli paket tarayıcıya döner, tarayıcı kendisi OpenRouter'a gönderir (satır 30) |
| 18 | YZ kullanım meta verisi | Log satırı: requestId, işlem, mod, sağlayıcı, model, token, süre, maliyet, userHash, sonuç; provider_costs (kişiye bağlı değil) | Maliyet ve kötüye kullanım | 5/2-f | Log saklama süresi altyapıda belirlenir [DOĞRULANACAK: altyapi log döndürme ayarı] | Hetzner |
| 19 | Rehber ilerlemesi (Pratik açılırsa pratik ilerlemesi) | Tarayıcı localStorage: kazuist.rehber.v1. Pratik gizli olduğu için kazuist.pratik.v1 ve kazuist.pratik.deneme.v1 üretimde yazılmaz. Sunucuya gitmez | Rehber işaretleri | Veri sorumlusu işlemesi yok (cihazda) | Kullanıcı silene kadar | Yok. card_reviews, exam_attempts, guide_progress tablolarına bugün yazan kod yok |
| 20 | /tespit metni | Yalnız tarayıcı belleği; ağ ve depolama yok (tespit.test.ts) | Yazım izi denetimi | İşleme yok | Sayfa kapanınca | Yok |
| 21 | Kaldırma talebi | takedown_requests (requester_name, reason, rights_info, contact_email, target) | Telif ve kişisel veri kaldırma | 5/2-ç (m.13), 5/2-e | Sonuçlandıktan sonra üç yıl (öneri) | Hetzner; yönetim ekibi |
| 22 | KVKK başvurusu | kvkk_requests (requester_name, nationality, identity_enc şifreli, address, contact_email, phone, detail, response_summary) | m.11 haklarının kullanımı | 5/2-ç | Sonuçlandıktan sonra üç yıl; identity_enc sonuçlanınca silinir (öneri) | Hetzner |
| 23 | Bildirim cihazı | push_subscriptions (endpoint, keys, channel, environment) | Web Push ve APNs | 5/2-c | Abonelik iptaline veya uç geçersizleşene kadar | Hetzner; tarayıcı itme hizmeti, Apple APNs (bildirim metni genel, kişisel veri yok) |
| 24 | Denetim kaydı | audit_log (actor_hash, action, subject, reason, diff) | Güvenlik, hesap verebilirlik | 5/2-f, 5/2-ç | Ekle-yalnız; iki yıl (öneri) | Hetzner |
| 25 | İş kuyruğu | jobs.payload, jobs.result, jobs.error | İşlerin yürütülmesi | 5/2-c | Biten iş 14 gün, başarısız ve ölü iş 90 gün sonra silinir (kod: `packages/db/src/jobs.ts` `pruneJobsSql`, ADR-0035); süre onayı Tarık'tan | Hetzner |
| 26 | Corpus içindeki üçüncü kişi verileri | records.text, chunks.text, anonymization_spans, sources_raw (ham arşiv) | Yargı kararlarına akademik erişim | 5/2-f (denge-testi.md) ve m.4/2 | Ham arşiv: yeniden anonimleştirme gerektikçe, en kısa süre [DOĞRULANACAK: veri-toplama ajanından süre]; anonim metin süresiz | Hetzner (T4 kararı açık: K-11 ham metnin Türkiye'de işlenmesini istiyor); yayın yalnız anonim metinle |
| 27 | Analitik | Umami; kodda yok, etkin değil | Ürün ölçümü | 5/1 (etkinleştirilirse) | [DOĞRULANACAK: etkinleştirilirse Umami saklama ayarı] | Kendi sunucumuz |
| 28 | Hata izleme | GlitchTip; kodda SDK yok, etkin değil | Hata ayıklama | 5/2-f | 90 gün (öneri) | Kendi sunucumuz |
| 29 | Yedekler | Veri tabanı ve depo yedekleri (kazu_documents dahil) | Kesinti ve kayıptan kurtarma | 5/2-f, 5/2-ç | altyapi yedek döngüsü (docs/runbook/yedek.md): son 4, 7 günlük, 4 haftalık, 6 aylık. Silinen veri yedeklerde en çok 6 ay kalır; sağlayıcı anlık görüntüsü açılırsa onun süresi ayrıca eklenir | [DOĞRULANACAK: yedek deposu sağlayıcısı ve konumu, review.md T9; runbook Hetzner Storage Box öneriyor, seçilirse Hetzner Standart Sözleşme 2 Ek I'e yazılır] |
| 30 | BYOK anahtarı ve ayarı | Tarayıcı Web Storage anahtarı `kazuist.byok.v1`: sağlayıcı (yalnız openrouter), model kimliği, API anahtarı, zdr tercihi. Varsayılan sessionStorage; "Bu cihazda hatırla" ile localStorage; aynı anda tek depoda (byok/settings.ts `saveByokSettings`). Anahtar Kazuist'e gönderilmez; tarayıcı yalnız `https://openrouter.ai` adresine yollar (anahtar denetimi `GET /api/v1/key` ve özet çağrısı) | Kullanıcının kendi OpenRouter hesabıyla özet çıkarması | Veri sorumlusu işlemesi yok (cihazda; Kazuist anahtarı almaz) | Oturum deposunda sekme kapanana, yerel depoda kullanıcı silene kadar | Kullanıcının tarayıcısından OpenRouter, Inc. (ABD); istek `data_collection: deny`, seçimle `zdr: true` taşır (adapters/index.ts). Aktarım değerlendirmesi aktarim.md |
| 31 | Kullanıcı içeriği (hesapta saklanan taslak ve tez yol haritası) | kazu_documents (user_id, kind, title, body, version, created_at, updated_at). `taslak` gövdesi: çalışma türü, tam metin, Kazu panelinin çalışması ve yorumlar. `yolculuk` gövdesi: program, yarıyıl, işaretler, sınav ve düzeltme tarihleri, yanıtlar, yorumlar. İkisinde de `yz`: tarayıcıdaki yapay zekâ kullanım kaydının tamamı (tarih, adım, model, rastgele numara) | Kullanıcının çalışmasını hesabında tutması, cihazlar arası açma, çakışma denetimi | Kullanıcının kendi sıradan verisi için 5/2-c. Metindeki üçüncü kişiler ve özel nitelikli veri için dayanak açık (aşağıda) | Kullanıcı "Hesabımdan kaldır" diyene ya da hesap süresince; hesap silmede 14 gün sonra `account.purge` kendi adımıyla siler. Yedek kalıntısı satır 29. En çok 20 taslak ve bir yol haritası, belge başına 2 MB | Hetzner. Bu uçlardan YZ sağlayıcısına gitmez, loga yazılmaz (ADR-0042 madde 7). Yalnız "Hesabımda sakla" ile başlar; üretimde kapalı |
| 32 | /kazu cihaz kayıtları | localStorage: kazu.taslak.v1, kazu.yol.v1, kazu.yz.kayit.v1 (en çok 1.000 satır, metin yok), kazu.yz.izin.v1 (gönderim onayının günü, ücretsiz model onayı), kazu.taslak.yedek.v1, kazu.yolculuk.yedek.v1 | Yazım, yol haritası, kullanım beyanı taslağı, çakışmada geri dönüş | Veri sorumlusu işlemesi yok (cihazda); hesapta saklanırsa satır 31 | Kullanıcı tarayıcı verilerini silene ya da yeni kayıt üzerine yazana kadar. Çıkış ve hesap silme kaldırmaz | Yok. İzin kaydı consents tablosuna yazılmaz; açık rıza değil, bilgilendirme teyididir |
| 33 | "Kazu'ya sor" isteği | O adımın alanları ya da seçilen bölüm (en çok 13.000 karakter), çalışma türü ya da program ve yarıyıl. Tarayıcı maskeler (yorum.ts `hazirla`), göndermeden önce yapısal tanımlayıcıları yeniden denetler. Kişi adları ve adres, doğum tarihi, dosya numarası metinde kalabilir | Öğrencinin metnine soru ve eleştiri | Kazuist sunucusu isteği almaz; rol ve m.9 değerlendirmesi açık (aktarim.md) | Kazuist'te saklanmaz; yorum tarayıcıda (satır 32), hesapta saklanıyorsa satır 31 | Kullanıcının tarayıcısından OpenRouter, Inc. (ABD); `data_collection: deny`, seçimle `zdr: true`. Ücretsiz model ayrı onay ister (ADR-0041 madde 6) |

## Özel nitelikli veri

Kullanıcıdan özel nitelikli veri istenmez. Corpus metinlerinde geçen m.6 verisi Ek E sıkı moduyla
genelleştirilir veya maskelenir. Yazma yüklemesi ve sorgu metni kullanıcının kendi içeriğidir; kullanım koşulları
başkasının özel nitelikli verisini yüklemeyi, sorguya yazmayı, Kazu'ya göndermeyi ve hesapta saklanan çalışmaya koymayı
yasaklar.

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
4. Satır 31 ve 33: üçüncü kişi verisinde Kazuist'in rolü ve dayanağı, özel nitelikli veri ve m.6/4 önlemleri avukat
   görüşü bekliyor.
5. Yedek sağlayıcısı seçilmedi (satır 29). Seçilince konum, aktarım dayanağı ve anlık görüntü süresi bu envantere,
   aydınlatma 4'e ve gizlilik 3'e yazılır.
