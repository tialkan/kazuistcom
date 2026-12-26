# Hukuki metinlerdeki sözler ve kanıtları

hukuk-uyum, 26 Aralık 2026 (yol haritası H8). Metin sürümü 2026-12-26.1, taslak. Kod `hukuk-uyum/tek-surum` dalında okundu;
birim testleri 26 Aralık 2026'da birleşik dalda geçti, e2e testleri CI koşar; kanıt sütunu sözü hangi testin tuttuğunu gösterir. Metin ya da kod değişince satır
aynı değişiklikte güncellenir. `content/hukuki/README.md`'deki eski tablonun yerine geçer.

Yol kısaltmaları: `K/` = `apps/web/src/app/kazu/_cekirdek/`, `B/` = `apps/web/src/app/kazu/_bilesen/`, `A/` =
`apps/web/src/server/auth/`, `G/` = `packages/ai-gateway/`, `E/` = `tests/e2e/specs/`.

Durum: **test** (bir test düşer), **kod** (kod okumasıyla doğrulandı, onu tutan test gösterilmedi), **kurulumda** (sunucu
kurulunca denetlenir), **elle** (ekibin yapacağı iş; kodda karşılığı yok), **kanıt yok** (yayından önce karar ister). "Elle" ve "kurulumda" satırlarının da bugün kanıtı yoktur: ilki
ekibin taahhüdü, ikincisi kurulumda denetlenecek ayardır.

## Kazu'ya sor

| Söz | Metin | Kanıt | Durum |
|---|---|---|---|
| Yalnız düğmeyle çalışır; anahtar yoksa hiçbir şey gitmez | yapay-zeka 1, 4 | `B/KazuyaSor.tsx`; `E/kazu-sor.spec.ts:64` | test |
| İstek ve cevap Kazuist sunucusundan geçmez; tarayıcı dışarıda yalnız openrouter.ai'ye bağlanabilir | yapay-zeka 4, aydinlatma 4, gizlilik 1 | `apps/web/src/server/security-headers.ts:25`; `apps/web/test/security-headers.test.ts`; `K/__tests__/kural.test.ts:110` | test |
| Bir seferde en çok dört yorum | yapay-zeka 1 | `K/yorum.ts:71`; `K/__tests__/yorum.test.ts:170` | test |
| Bir seferde en çok 13.000 karakter | yapay-zeka 4 | `K/yorum.ts:70` | kod |
| Alıntısı metinde olmayan yorum gösterilmez | yapay-zeka 1 | `K/yorum.ts` `denetle`; `K/__tests__/yorum.test.ts:101` | test |
| Kaynak, kişi adı, yüzde, ondan büyük sayı içeren yorum elenir; eleme hata yapabilir | yapay-zeka 1 | `K/yorum.ts:191`; `K/__tests__/yorum.test.ts:211` | test |
| Hazır cümle, soru, başlık ve yeterlik ya da özgünlük hükmü elenir; hepsi yakalanmaz | yapay-zeka 1, `packages/i18n/tr/kazu.json:35` | `K/yorum.ts:222`, `K/yorum.ts:240`, `K/suzgec.ts`; `K/__tests__/suzgec.test.ts:18` | test |
| Kendiliğinden kayıt Kazu'ya metin göndermez | yapay-zeka 4 | Sağlayıcıyı çağıran tek yol `K/kural.ts:60`: `K/__tests__/kural.test.ts:110` | test |
| Kural cevabı tarayıcıda durur, değiştirilebilir | yapay-zeka 1, cerezler 2 | `K/__tests__/kural.test.ts:126` | test |
| Kurala verilen cevap denetlenmez; doğruluğu kullanıcıya aittir | yapay-zeka 1 | Cevabı doğrulayan kod yok | kod |
| Üniversite kuralı sorulmadan metin gitmez; "izin vermiyor" her isteği kapatır | yapay-zeka 1 | `K/kural.ts:32`; `K/__tests__/kural.test.ts:47`; `E/kazu-kural.spec.ts:86` | test |
| "Taslak yasak" ve "bilmiyorum"da yalnız tez konusu ve yeterlik açık | yapay-zeka 1 | `K/kural.ts:17`; `K/__tests__/kural.test.ts:58`; `E/kazu-kural.spec.ts:121` | test |
| Ücretsiz model yalnız tez konusu ve yeterlikte, ayrı onayla | yapay-zeka 4, cerezler 2 | `K/kural.ts:49`; `K/__tests__/kural.test.ts:91`; `E/kazu-kural.spec.ts:140`; `E/kazu-sor.spec.ts:202` | test |
| Yarıda kesilen cevap gösterilmez | yapay-zeka 2 | `K/__tests__/yorum.test.ts:326`, `K/__tests__/yorum.test.ts:345` | test |
| Gösterilecek yorum kalmazsa söylenir, hazır sorular çıkar | yapay-zeka 2 | `E/kazu-sor.spec.ts:252` | test |
| İlk kullanımda metin gösterilir ve sorulur | yapay-zeka 4 | `E/kazu-sor.spec.ts:75` | test |
| Uzun sayı yeniden gösterilir ve sorulur, gizlenmez | yapay-zeka 4 | `G/src/pii.ts` `longNumbers`; `E/kazu-sor.spec.ts:272` | test |
| Tanıdığı biçimdeki kimlik no, telefon, e-posta, IBAN, kart no ve plaka etiketlenir | yapay-zeka 3 | `G/src/pii.ts` `RULES`; `G/test/pii-variants.test.ts`, `G/test/telefon-uzun-sayi.test.ts`, `G/test/plaka-kunye.test.ts` | test |
| Gönderimden önce ikinci denetim; tanıdığı tanımlayıcı kalmışsa istek gitmez | yapay-zeka 4, aydinlatma 4 | `G/src/byok/client.ts:138`, `G/src/byok/client.ts:277`; `G/test/browser.test.ts:403` | test |
| Adlar unvanla ya da bilinen ön adla tanınır; gerisi kaçabilir | yapay-zeka 3 | `packages/casuist/src/answer/names.ts` | kod |
| Adres, doğum tarihi, öğrenci no ve dosya no maskelenmez | yapay-zeka 3 | `G/src/pii.ts` (kural yok); `packages/i18n/tr/kazu.json:933` ekranda da söyler | kod |
| Etiketlerin karşılığı yalnız tarayıcı belleğinde | yapay-zeka 3 | `K/yorum.ts:139` (dönen nesnede; depoya yazan kod yok) | kod |
| Masada yalnız seçilen bölüm ve iddia gider | yapay-zeka 4 | `E/kazu-sor.spec.ts:137` | test |
| Dipnot metni gitmez | yapay-zeka 4 | `K/__tests__/yorum.test.ts:501`; `E/kazu-sor.spec.ts:304` | test |
| Program, yarıyıl, çalışma türü ve alanı, doktora niteliği de gider, önizlemede görünür | yapay-zeka 4, aydinlatma 4 | `B/KazuyaSor.tsx` `baglam`, `Giden` | kod |
| `data_collection: deny` her istekte, `zdr` seçimle | yapay-zeka 4, gizlilik 1 | `G/test/adapters.test.ts:52` | test |
| Kullanım kaydı metin çıkarken yazılır; cevap gelmezse de kalır; metin içermez | yapay-zeka 5, cerezler 2 | `K/yz-kayit.ts`; `K/__tests__/yorum.test.ts:399`, `K/__tests__/yorum.test.ts:409`; `E/kazu-sor.spec.ts:222`. Metin çıkmadan durdurulan istek yazılmaz (`K/__tests__/yorum.test.ts:420`) | test |
| Teslim adımında kayıttan kullanım beyanı taslağı çıkar | yapay-zeka 5 | `K/beyan.ts`; `E/kazu-sor.spec.ts:169` | test |
| Kayıt yazılamazsa Kazu söyler | yapay-zeka 5 | `B/KazuyaSor.tsx` `S.kayitsiz` | kod |
| Kayıt sunucuya gönderilmez | yapay-zeka 5, gizlilik 1 | `apps/web/src/app/(kabuk)/_kabuk/yayin.ts` `kazuHesabiAcik`; `infra/docker-compose.launch.yml:183` | kod; hesapta saklama açılırsa değişir |
| OpenRouter IP adresini ve hesabı görür, bedeli kullanıcı öder | yapay-zeka 4, aydinlatma 4 | İstek tarayıcıdan kullanıcının anahtarıyla gider (`G/src/byok/client.ts`) | kod |
| Gerçek model cevabıyla davranış | yapay-zeka 1-4 | Ölçülmedi (yol haritası 1.5, H10) | kanıt yok |

## Anahtar ve tarayıcı deposu

| Söz | Metin | Kanıt | Durum |
|---|---|---|---|
| Anahtar yalnız oturum deposunda; "Anahtarı sil" siler; Kazuist'e gitmez | yapay-zeka 4, gizlilik 1 ve 3, kosullar 5, cerezler 2 | `G/src/byok/settings.ts`; `G/test/browser.test.ts:100`, `G/test/browser.test.ts:162`; `E/byok.spec.ts:112` | test |
| Tarayıcı kapanan sekmeyi geri açarsa anahtar geri gelebilir | aynı | Tarayıcının kendi özelliği; denenmedi, olasılık olarak yazıldı | kanıt yok (uyarı) |
| "Anahtarı dene" doğrudan OpenRouter'a sorar; sınırsız anahtarda uyarır | yapay-zeka 4 | `E/byok.spec.ts:151`; `packages/i18n/tr/byok.json:63` | test |
| Kurtarma kaydı ve ayrılan kopyalar çalışmayı korur | cerezler 2 | `E/kazu-kayip.spec.ts:80`, `E/kazu-kayip.spec.ts:157` | test |
| Son yedeğin günü | cerezler 2 | `E/kazu-kayip.spec.ts:446` | test |
| Son açılan adım yeni çalışmada silinir | cerezler 2 | `E/kazu-duzeltme.spec.ts:214` | test |
| Yedek masadan ya da yol haritasından indirilir | gizlilik 4 | `E/kazu-kayip.spec.ts:299`; `E/kazu-duzeltme.spec.ts:193` | test |
| Yol haritası kaydının öteki alanları (program, yarıyıl, kararlar, izin bilgileri, yanıtlar) | cerezler 2 | `K/yolculuk.ts`; `E/kazu-yol.spec.ts:223`, `E/kazu-yol.spec.ts:240` | kod; iki alan test |
| Analitik paneli metni | cerezler 3 ve 4 | Panel yok; metin analitik açılırsa uygulanır diye yazıyor | uygulanmıyor |
| Tablodaki anahtarlar koddakilerle aynıdır | cerezler 2 | `apps/web/test/cerez-anahtarlari.test.ts:44` | test |
| Taslak, yol haritası, rehber işaretleri cihazda kalır | gizlilik 1 ve 3, aydinlatma 2, kosullar 7 | `infra/docker-compose.launch.yml:183`; `apps/web/src/app/rehberler/_alan/ilerleme.ts` | kod |
| Düzeltme listesi: en çok 300 satır, sağlayıcıya ve hesaba gitmez, yedeğe girer | cerezler 2, gizlilik 1 | `K/__tests__/duzeltme.test.ts:52`; `E/kazu-duzeltme.spec.ts:137`, `E/kazu-duzeltme.spec.ts:321` | test |
| Kullanım kaydı en çok 1.000 satır | cerezler 2 | `K/yz-kayit.ts:10` | kod |
| `kazu.yol.v1`: yönteminiz, veri toplama ve çözümleme notlarınız | cerezler 2 | `K/yolculuk.ts` `YONTEM`, `VERI`; kaydın yazıldığı: `E/kazu-veri.spec.ts:43`; sağlayıcıya ve sunucuya gitmediği: `E/kazu-veri.spec.ts:99` | test |
| Çıkış ve hesap silme bu kayıtları kaldırmaz | cerezler 2, gizlilik 3 | `kazu.` anahtarlarını temizleyen kod yok | kod |
| Dört giriş çerezi, süreleri; "Beni hatırla" boşsa oturum en geç bir günde biter | cerezler 1 | `A/auth.ts:202`; `A/__tests__/beni-hatirla.test.ts:277` (kutu boş), `A/__tests__/beni-hatirla.test.ts:286` (kutu işaretli); `E/hesap.spec.ts:378` | test |
| Çerezler HttpOnly, Secure, SameSite=Lax | cerezler 1, gizlilik 2 | `A/auth.ts:204`; `E/hesap.spec.ts:24` | test; Secure yalnız üretimde |
| Reklam, izleme ve analitik yok | cerezler 1, gizlilik 1 | `apps/web/src` içinde böyle bir betik yok; `apps/web/src/server/security-headers.ts:25` | kod |

## Hesap, silme, sayaçlar

| Söz | Metin | Kanıt | Durum |
|---|---|---|---|
| Silme talebinden sonra 14 gün; kodla ve seçimle geri açılır, kendiliğinden açılmaz | gizlilik 3, kosullar 9 | `A/restore.ts`; `A/__tests__/hesap-geri-acma.test.ts:68`; `E/hesap.spec.ts:161` | test; süre `ACCOUNT_PURGE_GRACE_DAYS` ile değişir |
| Kapatma iletisi yalnız doğrulanmış adrese gider, son günü yazar | gizlilik 3 | `A/__tests__/hesap-geri-acma.test.ts:168`, `A/__tests__/hesap-geri-acma.test.ts:178` | test |
| Süre bitince hesap verileri silinir; onay ve denetim kayıtlarında özet kalır | gizlilik 3 | `apps/worker-node/src/account/purge.ts:105`; `apps/worker-node/src/account/__tests__/purge-integration.test.ts:425`; `packages/db/test/migration-0011.test.ts:251` | test |
| KVKK başvurusunun türü, durumu, tarihleri ve cevap özeti kalır | gizlilik 3 | `apps/worker-node/src/account/purge.ts:111` | kod |
| Sayaçta e-posta özeti; hesabı olmayan adres için de | aydinlatma 2 | `A/hash.ts:12`, `A/hash.ts:21`; `A/__tests__/kod-butcesi.test.ts:203`; `A/__tests__/parola-bekleme.test.ts:21` | test |
| IPv6'da ilk 64 bit | aydinlatma 2 | `A/rate-limit.ts` `ipSubject`; `A/__tests__/idor-rate.test.ts:207` | test. Kapalı modüllerin sayacı açılmadan önce eşleştirilir |
| Sayaç en çok bir gün tutulur | aydinlatma 2 | `A/rate-limit.ts` `rules`, `passwordBackoff`; `A/mail-budget.ts` | kod |
| İndirilen dosyanın kapsamı ve içermedikleri | gizlilik 4 | `A/account.ts:193`; `A/__tests__/kimlik.test.ts:174` | gizli bilgi yokluğu test, kapsam listesi kod |
| Koşul kabulü 18 yaş beyanıyla; kodla açılan hesapta hesap sayfasında istenir | kosullar 4, gizlilik 6 | `apps/web/src/app/(hesap)/_bilesen/riza-kaydi.ts:9`; `E/hesap.spec.ts:285`, `E/hesap.spec.ts:320` | test |
| Yazım masası, yol haritası ve rehberler hesapsız kullanılır | kosullar 4 | `E/kazu-kapi.spec.ts:40`, `E/kazu-kapi.spec.ts:81` | test (rehberler: kod) |
| İki adımlı doğrulama anahtarı ve KVKK kimlik no şifreli | gizlilik 2, aydinlatma 2 | Better Auth two-factor eklentisi; `A/kvkk.ts:100`; `A/__tests__/admin-kvkk.test.ts:675` | kimlik no test, TOTP kod |
| edu.tr doğrulaması | aydinlatma 2 | `A/edu.ts:72`; `A/__tests__/kimlik.test.ts:214` | test. "Yılda bir yenilenir" çıkarıldı: `A/edu.ts:184` hiçbir işten çağrılmıyor |
| Biten oturum kaydının ne kadar durduğu (metinde yazmıyor) | aydinlatma 2 | Süresi dolan oturum satırını silen iş yok | kanıt yok; süre kararı bekliyor |
| Ağır ihlalde hesap askıya alınabilir, gerekçesi bildirilir | kosullar 9 | Askıya alma ekranı yok | elle |
| Kayıttan sonra adresin size ait olduğu kodla doğrulanır | aydinlatma 2 | `A/__tests__/eposta-dogrulama.test.ts:47` | test |
| Oturumda giriş yöntemi tutulur | aydinlatma 2 | `A/__tests__/admin-kvkk.test.ts:66` | test |
| Hedef meslek ve bildirim tercihleri | aydinlatma 2 | `A/account.ts:61`, `A/account.ts:82`; `A/__tests__/kimlik.test.ts:96` | test |
| Koşul, beyan ve bilgilendirme kaydı sürümüyle tutulur | aydinlatma 2 | `A/__tests__/kimlik.test.ts:130`; `E/hesap.spec.ts:285` | test |
| Kod iletisiyle giriş | aydinlatma 2 | `A/auth.ts:240`; `A/__tests__/kimlik.test.ts:70` | test |

## Hizmetin kapsamı

| Söz | Metin | Kanıt | Durum |
|---|---|---|---|
| Yalnız yazım masası, yol haritası ve rehberler sunulur | kosullar 2 | `infra/docker-compose.launch.yml:181`; `E/dar-yayin.spec.ts:52`, `E/dar-yayin.spec.ts:109` | test |
| Yargı kararı ve makale yayımlanmaz | gizlilik 5, kaldirma 1 | `/ara` ve uçları 404: `E/dar-yayin.spec.ts:57` | test |
| Hiçbir şey satılmaz | kosullar 1, gizlilik 3 | `apps/web/src/server/billing/acik.ts` `odemeAcik` | kod; iyzico anahtarı girilirse değişir |
| Kullanıcılar arası paylaşım yok | kosullar 2 | ADR-0031; böyle bir sayfa yok | kod |
| Süreler yönetmelikteki en uzun sürelerdir | kosullar 3 | `K/yolculuk.ts:6` (yönetmelik adresi) | kod |
| Talep formu yok, yol e-posta | kaldirma 2, basvuru | Sitede form ve bağlantı yok; `/hesap/kvkk` oturum ister | kod |

## Sunucu, yedek ve ekibin sözleri

| Söz | Metin | Kanıt | Durum |
|---|---|---|---|
| Sunucular Almanya'da, Hetzner | uyari, gizlilik 1, aydinlatma 4-5 | ADR-0030, ADR-0033 | kurulumda |
| Standart sözleşme imzalanmadan kişisel veri işlenmez | aydinlatma 5 | `docs/kvkk/hetzner-standart-sozlesme-bildirimi.md` | elle; metindeki işaret yayını durdurur |
| Bağlantılar TLS ile şifrelenir | gizlilik 2 | `apps/web/src/server/security-headers.ts:55` (HSTS); sertifika | kurulumda |
| Veri tabanı internete kapalı | gizlilik 2 | `infra/docker-compose.launch.yml` içinde `ports:` yok; `docs/runbook/dagitim.md`, "Dış kabul testleri" | kurulumda |
| Erişim günlüğü tutulmaz (metinde satır yok) | aydinlatma 2 | `docs/runbook/ilk-kurulum.md`, "Erişim günlüğü" | kurulumda |
| Cloudflare veri almaz (metinde satır yok) | aydinlatma 4 | ADR-0004; `docs/kvkk/aktarim.md` | kurulumda |
| Yazılan metin ve yorum sunucu kaydına girmez | gizlilik 1, yapay-zeka 5 | İstek sunucuya gelmez; hata kayıtları `A/__tests__/log-sanitizer.test.ts:56` | test |
| Yönetici işlemleri denetim kaydına yazılır | gizlilik 2 | `A/__tests__/admin-kvkk.test.ts:161`; sunucudan elle verilen rol `docs/runbook/basvurular.md` | test; sunucudan yapılan iş elle |
| Yedekte en çok 30 gün; 21 gün yedek ömrü | gizlilik 3 | `infra/backup/lib.sh` `check_retention`; `infra/backup/retention-test.sh` | test; sağlayıcı süresi seçilince |
| Yedek alınamazsa son veri tabanı yedeği durur | gizlilik 3 | `infra/backup/lib.sh` `old_snapshots`; `infra/backup/retention-test.sh:102` | test; zamanlayıcı kurulumda |
| Silme listesi: numara ve iki tarih, 23 gün; geri açılan hesap listeden çıkar | gizlilik 3, aydinlatma 2 | `infra/backup/sql/deletions-export.sql`; `infra/backup/lib.sh` `list_keep_days`, `export_deletions` | kod |
| Geri dönüş kullanıcılara duyurulur | gizlilik 3 | `docs/runbook/yedek.md` | elle |
| İhlal 72 saatte Kurul'a bildirilir | gizlilik 2 | `docs/runbook/ihlal.md` | elle |
| KVKK başvurusu 30 günde cevaplanır | aydinlatma 6, basvuru | `apps/worker-node/src/notify/__tests__/staff-notices.test.ts:81`; `docs/runbook/basvurular.md` | hatırlatma test, cevap elle; e-postayla gelene hatırlatma yok |
| Başvuru formunun alanları | basvuru | Hesaplı form `/hesap/kvkk`; hesapsız başvuru e-posta ya da yazılı, alanları başvuran doldurur | elle |
| Kaldırma: alındı bildirimi, 72 saatte gizleme, kararın kaydı | kaldirma 3 | `docs/runbook/basvurular.md`, "E-postayla ya da postayla gelen başvuru" | elle |
| Esaslı değişiklik e-postayla, koşullarda 30 gün önce bildirilir | gizlilik 7, kosullar 10 | Toplu ileti gönderen kod yok | kanıt yok; süre ve yol kararı bekliyor |
| Erişilebilirlik bildirimine 10 iş gününde dönülür | erisilebilirlik | Kodda karşılığı yok | elle; süre kararı bekliyor |
| Klavye, başlık yapısı, karşıtlık, hareket azaltma | erisilebilirlik | `E/erisilebilirlik.spec.ts`, `E/kazu-klavye.spec.ts`, `E/kazu-kapi.spec.ts` | test; gerçek ekran okuyucuyla denenmedi |
| Künye | uyari | Unvan, MERSİS, sicil, adres: docs/kararlar.md, 20 Ekim 2026 | açık yer tutucular yayını durdurur |
| Yedek ve e-posta sağlayıcısı | aydinlatma 4 ve 5 | Seçilmedi | kanıt yok; yer tutucu yayını durdurur |

## Metinden çıkarılanlar

| Eski söz | Neden |
|---|---|
| "Hazır cümle vermez, kaynak önermez" (kesin söz) | Süzgeç hepsini yakalamaz |
| "Bir tanımlayıcı kalmışsa istek gönderilmez" (koşulsuz) | Denetim yalnız tanıdığı biçimleri görür |
| edu.tr doğrulaması yılda bir yenilenir | Yenileme işi çalışmıyor |
| Arama, kaynaklı özet, Kaydettiklerim, yazma araçları, /tespit, yargı kararı ve makale gösterimi | İlk yayında kapalı (ADR-0047); eski metin `content/hukuki/README.md`, "Kapalı özellikler" |
| Koyu tema, virüs taraması | Kodda yok (önceki sürümlerde çıkarıldı) |

## Kapsam dışı

`acik-riza`, `on-bilgilendirme`, `mesafeli-satis`, `abonelik` ve `iade-ve-kredi` bu sürümde değişmedi: anlattıkları işlemler
ilk yayında kapalıdır. Açılmadan önce kendi sözleri de bu tabloya yazılır.
