# ADR-0046: Silinen hesabın numarası denetim kaydından çıkar

- Tarih: 2026-12-25
- Karar kodu: yok
- Kaynak: `docs/istekler/altyapi-denetim-kaydinda-kimlik.md`
- Durum: Kabul edildi (Tarık İsmet Alkan, 26 Aralık 2026, sohbette). Migration 0011 ve `purge.ts` adımı bu ADR ile aynı daldadır.
- İlgili kararlar: ADR-0023 (silmeden sonra rıza ve denetim kaydında yalnız özet kalır), ADR-0028 (silme iadesi)

## Bağlam

ADR-0023'e göre hesap silinince `audit_log` satırları kalır, hesabı yalnız özet temsil eder. `purge.ts` ise yalnız
`actor_id` sütununu boşaltıyordu ve 0002 tetikleyicisi de yalnız buna izin veriyordu. Ham numara başka alanlarda
kalıyordu.

### Tarama: hesap `audit_log`'a nereden giriyor

| # | Yer | Yazan | Bugüne kadar silmeden sonra | 0011'den sonra |
|---|---|---|---|---|
| 1 | `subject_id`, `subject_type = 'user'` | `user.*` ve `edu.*` satırları (web) | ham numara | `[silindi]` |
| 2 | `subject_id`, `subject_type = 'notification_prefs'` | `notifications.preferences.set` (web) | ham numara | `[silindi]` |
| 3 | `diff.userId` | `billing.fatura_bekliyor`, `billing.silme_kancasi_hatasi`, `billing.silme_iade_fatura_gerekli` (ledger). Bu satırlarda `actor_id` yoktur | ham numara | `[silindi]` |
| 4 | `diff.actorId` | `billing.iade_cozuldu` (ledger); görevlinin numarası | ham numara | `[silindi]` |
| 5 | `diff.resolvedBy` | 0006 tetikleyicisi, `billing.deletion_refund.item`; görevlinin numarası | ham numara | `[silindi]` |
| 6 | `actor_hash`, anahtarsız | 0006 tetikleyicisi, iki eylemde | numarayı bilen herkes hesaplar | boş |
| 7 | `reason`, `diff.resolutionReason` | Görevlinin serbest metni. Kod buraya numara ya da e-posta yazmıyor, kişi yazabilir | yazıldıysa kalır | hesabın numarası ve son e-postası `[silindi]` |
| 8 | `actor_hash`, anahtarlı | Web ve `purge.ts` (`HMAC-SHA256`, sunucu sırrı) | kalır | kalır; ADR-0023'ün istediği kanıt budur |

Dolaylı bağlar (satır numara taşımaz, başka tabloya götürür):

| Bağ | Ne zaman kopar |
|---|---|
| `diff.purgeJobId` ve `jobs.payload.userId` | İş satırı silinince: biten 14 gün, başarısız 90 gün (`JOB_RETENTION_DAYS`). Yedeğin silme listesi biten işi okuduğu için iş satırına dokunulmaz |
| Sipariş, abonelik ve iade talebi numaraları | Kopmaz: saklanan mali kayıt, adsız `users` satırına bağlıdır (`retainedReferences`) |
| `kvkk_request` numarası | Kopmaz: `kvkk_requests.contact_email` alanına `silindi-<numara>@kazuist.invalid` yazılıyordu; aynı PR'da sabit adres oldu. Tetikleyici bunu değiştirmiyor, "Açık kalanlar" 2 |
| Oturum ve bildirim cihazı numaraları | Hesapla birlikte; o satırlar silinir |

**İki özet farkı.** Web tarafı numarayı sunucu sırrıyla özetler; veritabanı tek başına eşleyemez. 0006 tetikleyicisi
sırrı bilmediği için düz SHA-256 yazar. İade kararı veren görevlinin `users` satırı silmeden sonra da kaldığından, o
özet yalnız veritabanıyla kişiye bağlanır. Web aynı iade işlemleri için anahtarlı özetli bir satır daha yazar
(`apps/web/src/server/billing/handlers.ts`); anahtarsız olanı silmek "kim yaptı" kanıtını kaybettirmez.

## Karar

1. **Tek sonuç, veritabanında tanımlı.** `audit_log_without_user(satır, numara, e-posta)` bir satırın silmeden sonraki
   tek izinli hâlini verir: `actor_id` boş, anahtarsız `actor_hash` boş, `subject_id`, `reason` ve `diff` içinde numara
   ve e-posta yerine `[silindi]`. Başka hiçbir karakter değişmez.
2. **Tetikleyici bütün satırı karşılaştırır.** Güncelleme iki durumda geçer: bugünkü gibi yalnız `actor_id` boşalırsa,
   ya da yeni satır madde 1'deki sonuca birebir eşitse. İkincisi için hesap `kazuist.forget_user` ile adlandırılır ve
   `deleted_at` dolu olmalıdır. Hesabı adlandırmak tek başına izin vermez. Satır silme ve `TRUNCATE` yine reddedilir.
3. **Silme işi tek çağrı yapar:** `select audit_log_forget_user($1)`. `users` satırı silinmeden ya da adsızlaştırılmadan
   önce, aynı işlem içinde çalışır; hata olursa silmenin tamamı geri alınır ve iş yeniden denenir.
4. **Arama bütün tabloda yapılır**, eylem ya da tür listesine bakılmaz: uyarı satırlarında hesap yalnız `diff` içindedir
   ve yeni bir yazım yeri listeyi eskitmesin. Süresi ve kilitleri aşağıdadır.
5. **Güvendiği iki alan `users.deleted_at` ve `users.email`'dir.** `users`'a yazabilen biri hesabı silinmiş işaretleyip
   o hesabın izini çıkarabilir; başka hesabın izine ve satırların kalanına dokunamaz. E-posta yalnız adres biçimindeyse
   aranır, yoksa `basarili` gibi bir kelime yazılan alan başka satırları da silerdi. Çıkarılan bilgi geri gelmez; bu
   yüzden çağrı yalnız bekleme süresinin sonundaki silme işindedir.
6. `consents` ve 0002'deki ortak işlev değişmez. Sözleşme değişmediği için sürüm 1.8.0 kalır.

## Değerlendirilen seçenekler

- **Tetikleyicide `subject_id` boşalabilir demek:** kısa, ama her yazan her satırın konusunu silebilirdi; `diff` de
  kalırdı.
- **Numara yerine anahtarlı özet yazmak:** veritabanı sırrı bilmez, özetin doğru olduğunu denetleyemez; rastgele bir
  değer de geçerdi. Özet çoğu satırda zaten `actor_hash` içindedir. Tek kayıp `edu.expired`: kimin olduğu artık
  bilinmez.
- **Ham numarayı hiç yazmamak** (`subject_id` yerine `users`'a bağlı ayrı sütun): yeni satırlar için en temizi. Kimlik,
  ödeme ve 0006 birlikte değişirdi, serbest metin ve eski satırlar yine kalırdı. Yazım yerleri bir gün elden geçerse
  eklenebilir.
- **Silme sırasında tetikleyiciyi kapatmak:** o an her değişiklik serbest kalırdı.
- **Satırları silmek:** denetim kaydı kaybolurdu.

## Kilitler ve süre

Yerel PostgreSQL 18.6'da, 200.000 satırda ölçüldü: 3,7 ile 4,0 saniye; süre satır sayısıyla artar.

- **Denetim satırı yazan istekler beklemez.** Tabloda yalnız `ROW EXCLUSIVE` kilidi vardır, eklemeyle çakışmaz. Temizlik
  sürerken başka hesaplar adına yapılan 164 eklemenin en uzunu 2,4 ms sürdü; okuma ve `users` güncellemesi de beklemedi.
- **Yalnız silinen hesabın kendisi adına yazan bekler:** silme işi `users` satırını baştan kilitler, `actor_id` yabancı
  anahtarı onu bekler. Bu kilit önceden de vardı, şimdi temizlik kadar uzun sürer. Hesabın oturumları silme isteğinde
  kapandığı için böyle bir istek beklenmez; gelirse satır silindikten sonra 23503 ile düşer.
- **İşin süre sınırı aşılmaz.** İş kilidi 5 dakikada bir ayrı bağlantıdan yenilenir (`JOB_HEARTBEAT_SECONDS`) ve
  temizlik onu bekletmez; sorgu süresi sınırı da yoktur.
- **worker-node işleri sırayla yürütür:** temizlik sürerken e-posta ve öteki işler bekler. Geri yüklemeden sonra süre,
  yeniden silinen hesap sayısıyla çarpılır. Bugünkü boyutta dizin gerekmez. Tek silme bir dakikayı bulursa (yerel hızla
  yaklaşık 3 milyon satır) önce ucuz bir metin aramasıyla satır elenir, yetmezse `pg_trgm` dizini eklenir.

## Geri uyumluluk

- 0011 satır okumaz ve değiştirmez. Önceki sürümün `actor_id` güncellemesi yeni tetikleyiciden de geçer.
- Sıra: önce migration, sonra worker-node; iki compose dosyasında da worker-node `migrate` bitmeden başlamaz. Ters
  sırada silme işi hata verir, hesap olduğu gibi kalır ve iş en çok beş kez denenir. 0011'den eski bir yedek geri
  yüklenirse bu yüzden `docs/runbook/yedek.md` adım 5'teki gibi Redeploy gerekir; yalnız worker-node'u yeniden
  başlatmak migration'ı çalıştırmaz.
- 0011'den önce tamamen silinmiş bir hesabın satırları temizlenmez: `users` satırı yoktur, tetikleyici izin vermez.
  Yayın öncesinde böyle bir hesap yok.
- Mezar taşı e-postası ve `account.purge` işleri aynı kaldı; `infra/backup/sql/` değişmedi. Geri yüklenen hesap aynı
  işle yeniden silinir, denetim kaydı da yeniden temizlenir.

## Doğrulama

- `packages/db/test/migration-0011.test.ts`: her yazım yolundan bir satır; izin verilmeyen değişiklikler (tek tek her
  sütun, yarım temizlik, izinli değişikliğin yanında başka değişiklik, açık hesap, başka silinmiş hesap, hesap olmayan
  numara, `DELETE`, `TRUNCATE`) hata veriyor. Adres olmayan bir `users.email` başka satırı değiştirmiyor.
- `purge-integration.test.ts`: silinen ve adsızlaştırılan hesapta numara, e-posta ve düz özet hiçbir `audit_log`
  satırında yok; başka hesabın satırları duruyor. PGlite ve geçici PostgreSQL 18.6'da geçti.
- Geçici PostgreSQL 18.6: dolu veri tabanında 0011 satırları değiştirmedi. Yedek al, sil, geri yükle, silme listesini
  uygula, yeniden sil sırası depodaki SQL dosyalarıyla, mali kaydı olan ve olmayan hesapta denendi; sonunda iz kalmadı.
  #160 `infra/backup/sql/` dosyalarına dokunmuyor. Docker'lı `restore.sh` denenmedi.

## Açık kalanlar

1. **Silmeden sonra yazılan satırlar.** Mali kaydı olan hesap adsız kalır ve numarası değişmez; tablodaki 3. sıradaki üç
   uyarı silmeden sonra da yazılabilir ve ham numarayı yeniden koyar. Düzeltme yazım yerindedir:
   `docs/istekler/mimar-denetim-kaydi-odeme.md`.
2. **`kvkk_requests.contact_email`** kapandı: alan artık herkeste aynı sabit adresi taşır (`docs/istekler/mimar-kvkk-mezar-tasi-kimlik.md`).
3. Serbest metinde yalnız hesabın son e-postası aranır. Ad, telefon ya da eski adres yazıldıysa kalır.
