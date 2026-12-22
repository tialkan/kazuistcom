# A. Kimlik: denetim ajanının raporu

Ajanın 22 Aralık 2026 tarihli son mesajı; yalnız başlık düzeyi ve yerel yollar değişti. Maddeler `review.md` bölüm 5'te özetlenir; numaralar
orada farklı olabilir. Orkestra raporu tek tek doğrulamadı.

### Sonuç
Paket A (kimlik) bitti: 10 düzeltme yapıldı, geri kalanlar karar için aşağıda.
- `src/server/auth` testleri: 171 geçti, 1 atlandı. Atlanan, yalnız gerçek PostgreSQL'de koşan `edu_claims` testi.
- `worker-node` notify ve account testleri: 69 geçti (bu klasörlerde değişiklik yok).
- Web typecheck, eslint, prettier ve `check:text` temiz.
- Makine çok yüklüyken yapılan ilk tam koşu, kurulum zaman aşımlarıyla düştü. Yukarıdaki sonuç `--maxWorkers=2` ve uzatılmış zaman aşımlarıyla alındı.
- Commit yok. Geçici sonda testi (`zz-probe.test.ts`) silindi.

**Sınır:** Yarış testleri PGlite'ta, tek bağlantıda koştu. Satır kilidi ve advisory lock, gerçek PostgreSQL'de eşzamanlı bağlantılarla sınanmadı.

### 1. Düzeltilenler
Yollar `apps/web/src/server/auth/` altında. 9. madde dışındakilerin testi eski kodda kırıldı, yeni kodda geçiyor. Yeni testler: `__tests__/yarislar.test.ts`, `__tests__/gonderen.test.ts` ve `admin-kvkk.test.ts` içine bir ek.

1. **`context.ts:97`**: Web, `MAIL_FROM` değerini yok sayıp sabit gönderen kullanıyordu; worker ise okuyor. Compose değeri web'e zaten veriyor, `DEVIR.md` de farkı not etmişti.
2. **`edu.ts:126`**: edu.tr kodunda 5 deneme sınırı, aynı anda gönderilen yanlış kodlarla aşılabiliyordu. Deneme artık kod karşılaştırılmadan önce tek sorguda düşülüyor.
3. **`account.ts:106`**: Hesap silme atomik değildi.
   - `account.purge` işi eklenemezse hesap kapanıyor ama veriler hiç silinmiyordu. Aynı anda gelen iki silme de hata veriyordu.
   - Artık tek transaction. Kuyrukta bekleyen iş varsa yeni bekleme süresiyle kullanılıyor.
4. **`auth.ts:136`**: `/two-factor/get-totp-uri`, parolasız hesabın TOTP sırrını e-posta koduyla açılmış oturuma da veriyordu. Uç kapatıldı (404); depoda kullananı yok.
5. **`takedown.ts:172`**: Kaldırma kararları transaction ve hedef kilidi altına alındı. Eskiden:
   - iki zıt karar birden "ok" dönüyordu,
   - aynı anda gelen çift "onay" ikisi de "ok" dönüyordu,
   - aynı kayıttaki son iki talep birlikte reddedilince kayıt gizli kalıyordu.
6. **`admin.ts:85`**: KVKK kuyruğunda aynı anda verilen iki zıt kararın ikisi de uygulanıyordu. Şimdi ikincisi 404 alıyor. Yalnız karar kaydeden diğer kuyruklar da aynı yoldan geçiyor.
7. **`kvkk.ts:144`**: Hesapsız KVKK başvurusunu aynı anda iki kez doğrulamak kuyruğa iki kayıt açıyordu.
8. **`kvkk.ts:47`, `takedown.ts:20`**: Kuyruk kaydı yazılamazsa yasal süresi işleyen talep, personelin görmediği bir satır olarak kalıyordu. İkisi artık birlikte yazılıyor.
9. **`review-queues.ts:240`**: Süresi geçen taleplerin sayısı için bütün satırlar çekiliyordu; artık `count` kullanılıyor. Davranış aynı, mevcut test geçiyor.
10. **`handlers.ts:263`**: Bozuk kuyruk kimliği 500 veriyordu, şimdi 400.

### 2. Karar bekleyenler

#### Yüksek
1. **Yönetici ikinci adımı e-posta kutusuna indirgeniyor** (`auth.ts:183`).
   - **Kanıt:** Parolasız bir `yonetici` hesabında, yalnız e-posta koduyla açılan oturumla denedim. `/two-factor/disable`, yeniden `/two-factor/enable` ve yeni sırla doğrulama 200 döndü; passkey kayıt seçenekleri de 200 döndü.
   - **Denenmeyen:** Passkey kaydını tamamlayıp yönetim paneline girmek.
   - **Etki:** Posta kutusunu ele geçiren kişi plan 5.6/2'deki iki koşulu kendisi kurabilir. 4. düzeltme yalnız sırrın okunmasını kapattı.
   - **Öneri:** Personel için 2FA kapatma/açma ve passkey ekleme/silme, passkey oturumu ve taze ikinci adım istesin. Ayrıca bir kurtarma yolu belirlensin.
   - **Ek (kod okuması):** `/two-factor/verify-totp` açık oturumda hesap başına kilit uygulamıyor, yalnız IP sınırı var.

#### Orta
2. **E-posta doğrulama ekranı yok.** Depoda arayüz çağrısı bulunamadı. Parolayla kaydolan kişi doğrulanmamış kalıyor; günlük ücretsiz özet (`ara/_sunucu/ozet.ts:227`) ve promosyon kredisi almıyor. E-posta koduyla girerse doğrulanıyor ama parolası siliniyor (`unproven.ts`). Öneri: `/hesap` altında doğrulama adımı.
3. **Veri indirme eksik** (`account.ts:181`). Sözleşme "Kazuist'in tuttuğu her şey" diyor. KVKK başvuruları, push abonelikleri, kitaplık, yazma projeleri, hatırlatıcılar, kart ve sınav geçmişi, sipariş, fatura ve cüzdan yok. Etkinlik listesi de sınırsız. Öneri: kapsam kararı ve modül başına dışa aktarma.
4. **Art arda "onay" kalıcı kaldırmaya dönüşüyor** (`takedown.ts:158`). İlk onay geçici gizliyor, ikincisi kalıcı kaldırıyor. Aynı anda gelen çift istek kapandı; sonradan yeniden gönderme hâlâ riskli. Öneri: istek gövdesine beklenen durum eklensin (sözleşme değişikliği).
5. **SMTP zaman aşımı yok** (`mailer.ts:50`, `apps/worker-node/src/notify/transports.ts:23`).
   - Nodemailer varsayılanları bağlantıda 2 dakika, sokette 10 dakika. Giriş isteği bu kadar asılı kalabilir; `legal-delivery.ts` bu sırada transaction tutuyor.
   - Öneri: bağlantı ve karşılama için 10 sn, soket için 60 sn. Kısa soket süresi çift posta doğurabileceği için uygulamadım.
6. **Hesap silmede fesih teyidi gitmiyor** (`packages/ledger/src/billing/service.ts`, `onAccountDeletion`). Abonelik iptal ediliyor ama `fesih_teyidi` üretilmiyor; `dispatch.ts:148` silinmiş kullanıcıyı zaten atlıyor. Hukuki gerek olup olmadığına karar verin.
7. **Worker'da `MAIL_SMTP_URL` boşsa zorunlu e-postalar kayboluyor.** Başka kanal da yoksa ödeme ve fesih bildirimi `skipped/no_channel` olarak bitiyor (`dispatch.ts:274`), açılışta uyarı yok. Öneri: açılış uyarısı ve bu türlerde işi başarısız saymak.
8. **Yeniden maskeleme sonucu doğrulanmıyor (olası)** (`takedown.ts:241`). Yalnız işin bittiğine bakılıyor. Aynı politika aynı maskeyi üretirse kayıt ek maske olmadan açılabilir. Öneri: maskeli metnin değiştiği denetlensin.
9. **Hesapsız KVKK başvurusu:** 30 dakikalık kod geçince yeniden gönderme yok. Doğrulanmamış satırlar, şifreli kimlik numarasıyla kalıyor ve temizleyen iş bulunamadı. `decryptPii` yalnız testte kullanılıyor, yani personel numarayı göremiyor.

#### Düşük
10. `edu.ts:184` `expireEduVerifications` hiç çalıştırılmıyor. Ücretsiz özet hakkı bir yılı ayrıca denetlediği için etkilenmiyor; rol ve hesaptaki "doğrulandı" bilgisi hiç düşmüyor. Plan 10.1/3 için zamanlanmış iş gerekli.
11. Bilinen açıklar: 72 saat uyarı işi yapılmadı (`docs/istekler/kimlik-kaldirma-72-saat-uyarisi.md`), bağlanmamış yönetim uçları 503 dönüyor, `feature_flags` yazılıyor ama okuyan kod bulunamadı.
12. Better Auth `/update-user` ve `/sign-up/email`, `MePatch` sınırlarını (ad uzunluğu, resim) uygulamıyor. Kod okuması; testle doğrulanmadı.
13. `recordConsent` (`account.ts:159`) rıza sürümünü yayımlanmış sürümle karşılaştırmıyor ve kanalı hep `web` yazıyor.
14. `searchUsers` (`admin.ts:255`) N+1: arama başına yaklaşık 150 sorguya kadar.
15. Valkey kesintisinde hız sınırlı uçlar 500 veriyor. Valkey `commandTimeout` ve PostgreSQL `statement_timeout` ayarlı değil.
16. `AUTH_TRUSTED_ORIGINS` boşluk kırpmadan bölünüyor (`context.ts:54`).
17. IP başına 30/dk kimlik sınırı, paylaşılan ağlarda (kampüs, yurt) gerçek kullanıcıyı engelleyebilir (olası).
18. `isEduTrEmail` (`edu.ts:14`) yorumu `edu.tr` adresinin kendisini kabul ettiğini söylüyor, kod reddediyor.
19. Ölü ya da yinelenen kod: `roleDescriptions` (`roles.ts:14`) ve `GUEST_MAX_ATTEMPTS` (`kvkk.ts:21`) depoda kullanılmıyor. `offsetOf` üç yönetim sayfasında, `doldur` `ByokAyarlari` içinde yineleniyor.
20. `docs/runbook/ilk-kurulum.md:170`, `MAIL_FROM` için yalnız worker-node diyor. Artık web de okuyor; belge güncellenmeli (yolum dışında).

### 3. Okunmayanlar
- Kapsamdaki kaynak dosyaların tamamı okundu.
- `hesap.module.css` ve `verilerim.module.css` satır satır okunmadı; yalnız kullanılmayan sınıf arandı, bulunmadı.
- `atif-kuyrugu`, `bildirim-uclari`, `legal-documents`, `log-sanitizer`, `next-context`, `yonetim-kuyruklari`, `hesap-arayuzu`, `edu-claims` ile worker notify/purge testlerinin yalnız başlıklarına (bazılarında doğrulama satırlarına da) bakıldı. `on-ele-gecirme` ve `idor-rate` kısmen okundu. `smtp.test.ts` dışındaki worker testleri tam okunmadı.
- Tarayıcı, gerçek SMTP ve gerçek PostgreSQL ile deneme yapılmadı.
