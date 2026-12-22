# D. Ödeme ve temel: denetim ajanının raporu

Ajanın 22 Aralık 2026 tarihli son mesajı; yalnız başlık düzeyi ve yerel yollar değişti. Maddeler `review.md` bölüm 5'te özetlenir; numaralar
orada farklı olabilir. Orkestra raporu tek tek doğrulamadı.

## Paket D denetim raporu (ledger, contracts, db, log, web billing, (odeme), worker-node kökü ve billing)

### Sonuç
9 hata düzeltildi, commit atılmadı. `packages/contracts`, `packages/db`, `packages/log` ve `(odeme)` değişmedi. Ödeme ilk yayında kapalı olduğundan para bulgularının çoğu, `IYZICO_*` tanımlanınca etkili olur. Satış açılmadan önce ilk 5 karar maddesinin kapanmasını öneririm.

**Son koşu (makine sakinken):**

| Kapsam | Sonuç | Düzeltmeden önce |
|---|---|---|
| ledger | 182/182 | 174/174 |
| worker-node | 126 geçti, 1 atlandı | 123 geçti, 1 düştü, 1 atlandı |
| web `server/billing` ve `(odeme)` | 36/36 | 35/35 |

- Üç paketin `tsc` denetimi, değişen dosyalarda eslint ve prettier, ayrıca `check:text` temiz.
- Düzeltme sonrası ilk ledger koşusunda çok sayıda test düştü. Makine yükü 400-800 iken alınmıştı; düşen testler sakin tekrarda aynı kodla geçti.
- Tarayıcı, e2e, üretim derlemesi ve gerçek PostgreSQL koşusu yapılmadı; veri tabanı testleri PGlite iledir. Canlı ödeme API'si çağrılmadı.

### 1. Düzeltilenler
Aksi yazılmadıkça her biri için önce düşen test yazıldı, sonra geçti.

1. **`packages/ledger/src/engine.ts:497` (`giveBack`):** Ters ibraz borcu varken çözülen rezervasyonun kredisi borçtan düşülmüyordu. Bakiye 100 görünürken yeni işlem `negative_balance` ile reddediliyordu.
   - Test: `index.test.ts` ve yeniden yüklemeli `pg.test.ts`.
   - Tasarım tercihi: `grant` ile aynı desen izlendi, borç kredi dönerken kapanıyor. Diğer yol, `reserve` içinde borç yerine bakiyeye bakmaktı.
   - Süresi dolmuş promosyon kredisi borcu kapatmaz. Bunun testi koruma testidir, düzeltmeden önce de geçiyordu.
2. **`service.ts:1187` (`refundTarget`):** Çöken sürecin bıraktığı 5 dakikalık rezervasyon, süresi dolsa da 14 günlük otomatik iadeyi yönetici kuyruğuna düşürüyordu (plan 4.5/2). Test: `audit.test.ts`.
3. **`service.ts:1370` (`chargeback`):** Aynı durum ters ibrazı 409 ile durduruyordu. Test: `audit.test.ts`.
4. **`service.ts:1434` (`onAccountDeletion`):** Kalan kredinin tamamı böyle bir rezervasyondaysa hesap silmede iade talebi hiç açılmıyordu. Test: `audit.test.ts`.
5. **`deletion-review.ts:111`:** Silinmiş kullanıcının iade onayı kalıcı 409 alıyordu, çünkü rezervasyonu çözecek başka kod çalışmıyor. Test: `deletion-review.test.ts`.
6. **`service.ts:1114` (`closeEndedPeriods`):** Tek aboneliğin hatası diğerlerinin kapanmasını durduruyordu (Y-N6). Artık yalıtılıyor ve `donem_kapatma_hatasi` uyarısı yazılıyor.
7. **`apps/web/src/server/billing/context.ts:68,92`:** İlk istekte veri tabanı kapalıysa reddedilen promise saklanıyordu ve bütün ödeme uçları yeniden başlatmaya kadar hata veriyordu. Artık sonraki istek yeniden deniyor. Test: yeni `test/context.test.ts`.
8. **`apps/worker-node/src/queue.ts:113`:** İşler 5'li alınıyor, yalnız çalışanın kilidi yenileniyordu. 15 dakikadan uzun bekleyen iş başka işçiye geçse de burada ikinci kez çalışıyordu. Artık başlamadan önce kilit yenileniyor, kayıpsa iş atlanıyor.
9. **`queue.ts:41` ve `main.ts:85`:** İşçi kimliği yalnız PID'di. Konteynerde PID 1 olduğundan, dağıtımda çakışan iki işçi aynı kimliği taşıyor ve kilit sahipliği denetimi boşa düşüyordu. Kimliğe rastgele ek kondu. Çakışma Dockerfile ve kod okunarak bulundu; test yalnız kimliğin benzersizliğini doğruluyor.

**Test düzeltmesi:** `queue.test.ts` kalp atışı testi sabit 70 ms bekliyordu ve değişmemiş kodda yük altında düştü. Artık iki yenilemeyi bekliyor.

8 ve 9'un Python karşılığı (`services/worker-py/core/jobs.py`, `main.py`) çalışma ağacında başka bir ajanca yapılmış; ben dokunmadım.

### 2. Karar bekleyenler
"Olası" yazmayanlar kod okunarak doğrulandı, testle üretilmedi.

#### Yüksek
1. **Ödenmiş siparişe "ücret alınmadı" deniyor** (`handlers.ts:218,229`)
   - Ne olur: dönüş `odendi` dışındaki her durumda `durum=basarisiz` veriyor. Kullanıcı ikinci kez ödeyebilir.
   - Tetik: ödeme iyzico'da dolandırıcılık incelemesinde (`inceleniyor`) ya da henüz `bekliyor`.
   - Neden düzeltmedim: `openapi.yaml:2424` yalnız iki değere izin veriyor.
   - Öneri: sözleşmeye `kontrol` eklenip bu durumlarda kullanılsın. `/odeme/donus` bu metni zaten gösteriyor. Bilinmeyen token da JSON 404 yerine 303 dönsün.
2. **Ödeme uyarılarını okuyan yok** (`pg-store.ts:824`)
   - Ne olur: `mutabakat_farki`, `odeme_uyusmazligi`, `iade_sonucu_bilinmiyor`, `fatura_bekliyor` yalnız `audit_log`'a yazılıyor. Depoda bunları listeleyen ya da bildiren kod bulamadım. Tutar uyuşmazlığında para alınır, kredi verilmez, kimse haber almaz.
   - Öneri: yönetici ekranı ya da e-posta bildirimi.
3. **Çökme penceresi, ödeme** (`service.ts:420-436`)
   - Ne olur: sipariş `odendi` kaydedilip `addPayment` öncesinde süreç ölürse ödeme satırı ve fatura hiç oluşmaz. Tekrar çağrı 359. satırda erken döner. Silme iadesi de tahsilatı bulamaz.
   - Öneri: tek transaction, ya da `odendi` siparişte eksik ödeme satırını tamamlama.
4. **Çökme penceresi, iade** (`service.ts:1251-1270`)
   - Ne olur: iyzico iadesi başarılı olup `finishHeldRefund` öncesinde süreç ölürse 30 gün sonra krediler geri gelir, para da iade edilmiştir. Bekleyen iadeler listesi yalnız `bekliyor` satırlarını gösterir.
   - Öneri: günlük iş, `basarili` iade ile açık tutmayı eşleştirip kapatsın.

#### Orta
5. **`packages/db/src/schema/billing.ts`, eksik indeksler:** `reservations.wallet_id` (her kredi işleminde sorgulanıyor), `orders.provider_payment_id` (halka açık IFN ucu), `payments.order_id`, `refund_requests.user_id`, `invoices.user_id`. Öneri: tek migration.
6. **`packages/ledger/src/pg.ts` (`loadWallet`, `persist`):** Her işlemde cüzdanın bütün geçmişi okunuyor, bütün partiler ve rezervasyonlar yeniden yazılıyor. Maliyet geçmişle büyür. Öneri: yalnız değişeni yazma, sonra kontrol noktası.
7. **`service.ts:1487` (`reconcileDay`):** İade, satırın açıldığı güne sayılıyor. Başka gün sonuçlanan iade sahte `mutabakat_farki` üretir. Öneri: sonuçlanma tarihi alanı (şema).
8. **`apps/worker-node/src/billing/deps.ts:33`:** Günlük adım hataları loglanmadan sonuca yazılıyor ve iş `done` oluyor. İşçinin bütün gün kapalı kaldığı günün mutabakatı da sonradan yapılmıyor (`handlers.ts`, yalnız dün kuyruğa giriyor). Öneri: log ve kaçan günleri tamamlama.
9. **`service.ts:460`:** İşçi 7 günden uzun kapalı kalırsa eski `bekliyor` siparişler hiç sorgulanmaz, kupon hakları tutulu kalır. Öneri: alt sınırı kaldırmak.
10. **`checkout-step.tsx:29`:** Idempotency-Key sayfa açılışında bir kez üretiliyor. Sipariş `basarisiz` olduktan sonra aynı sayfadan tekrar deneme hep 409 alır. Öneri: `order_failed` için ayrı yanıt ve yeni anahtar.
11. **Kuponlar** (satış öncesi karar)
    - Kupon oluşturan kod yok.
    - `coupons.ts` tr-TR büyütmesi `indirim` girdisini `İNDİRİM` yapıyor; `INDIRIM` kayıtlı kuponla eşleşmez.
    - Yüzde 100 kupon iyzico'ya 0 kuruş gönderir. iyzico'nun reddedeceği olası.
    - `percent_off` ve `credits` için DB CHECK yok.
12. **Kayıt hediyesi** (`auth/context.ts`, `billingHooks.onSignup`): Ödeme kapalıyken 50 kredi verilmiyor. `/fiyatlar` bunu doğru biçimde vaat etmiyor, ama satış açıldığında eski üyelere geriye dönük verme yolu yok. Öneri: verilip verilmeyeceğine karar.
13. **`service.ts:1582`:** `dailyFreeRemaining` hep 0 dönüyor. Sözleşmede zorunlu alan, plan 4.2'de günlük 2 ya da 5 hak var. Öneri: gerçek değeri bağlamak ya da alanı kaldırmak.
14. **OpenAPI sapması:**
    - `/v1/checkout/topup` 409, 429 ve 503 dönebiliyor, sözleşmede yok.
    - `/v1/wallet` ve diğer billing uçlarında 503 (ödeme kapalı) yazılı değil.
    - `/v1/admin/chargebacks` için 409 eksik.
15. **`handlers.ts:50` (`withService`):** `LedgerError` eşlenmiyor. Ödenmemiş siparişe ters ibraz (`lot_not_found`) ya da eşzamanlı iade (`refund_not_allowed`) 409 yerine 500 verir.

#### Düşük
16. **`service.ts:253`:** Aynı anahtarla eşzamanlı iki ödeme başlatmada kaybeden, tekrar yanıtı yerine 502 alır (olası).
17. **`main.ts` tick:** `kalemcik()` hata verirse o turda faturalama, `daily()` hata verirse bildirimler atlanır. Sonraki tur yeniden dener.
18. **Temizlik yok:** `idempotency_keys.expires_at` hiçbir silmede kullanılmıyor, `webhook_events` için saklama süresi yok.
19. **`checkout-step.tsx`:** Ağ hatasında tarayıcının ham İngilizce iletisi gösterilir.
20. **DB CHECK eksik:** `orders`, `subscriptions` ve `refund_requests` durum alanları.
21. **Eski abonelik kodu** (satış kapalı):
    - `announcePriceChange` yalnız yerel fiyatı değiştirir, iyzico planını değiştirmez.
    - `contract-doc.ts:88` kullanıcı metninde "plan 4.2 tablosundadır" diye iç belgeye gönderme yapıyor (hukuki metin).
22. **`packages/db/src/seed.ts`:** Tekrar çalıştırılamaz; işlem adları `PRICE_TABLE_V1` ile uyuşmuyor.
23. **Çift migration kodu:** `infra/scripts/migrate.mjs` ve `run-migrations.ts` aynı işi yapıyor. Kilit sabiti ikisinde de elle tutuluyor.

#### Kullanılmayanlar (bütün depo arandı; silme kararı sizin)
- **Uygulama kodunda okuyanı ve yazanı olmayan tablolar:** `live_cache`, `eval_runs`, `provider_costs`, `institution_profiles`, `norm_refs` tablosu (aynı adlı `records.norm_refs` sütunu kullanımda).
- **`iap_transactions`:** Yalnız hesap silme kodunda geçiyor. App Store ucu "planlandı" olduğundan `apple_iade` ile birlikte kalabilir.
- **`kampus` (ADR-0031 ile kapsam dışı):** şema, `Kampus*Input` şemaları, `kampus.*` iş türleri ve `prices.ts:97-98`. Fiyat satırını silmek `PRICE_TABLE_V1` içeriğini değiştirir ve yazılı katalogda `price_version_content_mismatch` verir; yeni sürüm gerekir.

### 3. Okunmayanlar
- `openapi.yaml`: billing, cüzdan, ödeme yönetimi ve iş uçları dışındaki bölümler.
- `migrations/0001_init.sql`: tablo gövdeleri (yalnız yabancı anahtarlar ve indekslerin bir bölümü okundu); `migrations/meta`.
- `packages/contracts/src/generated/api.ts`.
- contracts, db ve log testlerinin çoğu; ledger testlerinin ilgili dosyalar dışındaki bölümü.
- plan.md ve ADR'lerin tamamı değil, yalnız ilgili bölümleri.

`DEVIR.md` ve `docs/ilerleme.md` güncellenmedi; birleştirme sizde.

**Değişen dosyalar** (`` altında):
- `packages/ledger/src/engine.ts`, `packages/ledger/src/billing/{service,deletion-review}.ts`
- `packages/ledger/test/{index,pg}.test.ts`, `packages/ledger/test/billing/{audit,deletion-review}.test.ts`
- `apps/worker-node/src/{queue,main}.ts`, `apps/worker-node/test/queue.test.ts`
- `apps/web/src/server/billing/context.ts`, `apps/web/src/server/billing/test/context.test.ts` (yeni)
