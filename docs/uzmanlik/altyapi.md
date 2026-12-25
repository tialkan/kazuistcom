# Altyapı: uzmanlık dosyası

Okuma tarihi: 25.12.2026. Kapsam: sunucu, Coolify, PostgreSQL 18 yedeği, işlem e-postası, izleme; yalnız `/kazu` ve hesap
özelliği açılırken gereken en küçük kurulum. Hiçbir hesaba girilmedi, sunucuya bağlanılmadı, bellek ölçümü yapılmadı.
[K..] dış kaynak, `yol:satır` depo bulgusu, "çıkarım" bizim yorumumuzdur.

## Bağlayıcı bilgiler

### Sunucu (Hetzner Cloud, KDV hariç aylık)

| Plan | vCPU / RAM / disk | Fiyat | 25.12.2026 durumu |
|---|---|---|---|
| CX43 | 8 / 16 / 160 GB | 16,49 EUR | Sayfada kapalı işaretli [K1] |
| CAX31 (Arm) | 8 / 16 / 160 GB | 21,49 EUR | Sayfada kapalı işaretli [K1] |
| CPX42 | 8 / 16 / 320 GB | HEL1 59,49; NBG1 69,99 EUR | Etiket yok, sipariş edilebilir görünüyor [K2] |
| CPX32 | 4 / 8 / 160 GB | HEL1 30,49; NBG1 35,99 EUR | Etiket yok [K2] |
| CCX23, CCX33 (ayrılmış) | 4 / 16 / 160 GB; 8 / 32 / 240 GB | HEL1 73,49 ve 117,99 EUR | Etiket yok; 8 vCPU ve 16 GB karşılığı yok [K3] |

- CX ve CAX sınıfının sekiz planının hepsi kapalı görünüyor [K1]. 16 GB için bugünkü gerçek seçenek CPX42'dir.
- Stok yaklaşık 15 dakikada bir güncellenir ve sipariş yine de başarısız olabilir [K4]. Karar sipariş ekranında verilir.
- Büyütme yalnız aynı mimaride olur; x86'dan Arm'a geçilmez. Disk küçültülemez. Büyütürken diski eski boyutta bırakmak, sonradan küçük plana dönebilmeyi korur [K4]. Disk büyütme bu yüzden geri alınamaz işlem sayılır.
- 25 ve 465 numaralı portlar kapalıdır; kaynak artışı gibi bunların açılması da bir ay ve ilk ödenen fatura ister. 587 açıktır [K4]; `MAIL_SMTP_URL` 587 kullanır.
- Sunucu yedeği plan fiyatının %20'sidir, 7 yuvası vardır [K5]; ek birimleri (volume) kapsamaz [K41].

### Storage Box ve restic

- BX11: 1 TB, 3,20 EUR/ay, 10 anlık görüntü, 10 eşzamanlı bağlantı, Almanya ya da Finlandiya [K6].
- SSH desteği panelden açılır, port 23, restic doğrudan SFTP ile çalışır, yalnız `/home` yazılabilir [K7].
- Anlık görüntüler `/home/.zfs/snapshot` altında salt okunurdur [K8]. Ele geçirilen sunucu restic deposunu silebilir; bu dizin o durumda kalan kopyadır (çıkarım). Otomatik anlık görüntü ilk gün açılır.
- restic parolası kaybolursa yedek geri getirilemez [K9]. `prune` sırasında depo kilitlidir, yedek alınamaz [K10].

### Coolify

- Güncel kararlı sürüm 4.7.13 (19.12.2026). 4.7.11 ve 4.7.12 erişim denetimi ve kritik üst bileşen düzeltmeleri taşır [K11].
- Duyuru listesinde 23 kritik, 28 yüksek kayıt var [K12]. Ayırt edici olanlar:
  - CVE-2026-59737: ekip üyesi, Compose dosyası üzerinden sunucuda kök yetkisi alır; 4.2.0 altı [K13].
  - CVE-2026-53936: yeniden kullanılabilen davet bağlantısı, kimlik doğrulamasız; 4.1.2 altı [K14].
  - CVE-2025-59156, 59157, 59158, 64419, 64420, 64424 ve 66209 ile 66213 arası: komut enjeksiyonu, XSS, anahtar sızması [K12].
- Başlıklarına göre kritiklerin çoğu giriş yapmış kullanıcı ister. Ürün kararı: panelde tek kullanıcı, davet yok, panel internete kapalı.
- 8000, 6001, 6002 yalnız doğrudan IP erişimi içindir. Docker ufw'yi atlar; sağlayıcı güvenlik duvarı gerekir [K15].
- Compose kaynağında kademeli dağıtım (rolling update) desteklenmez; özel konteyner adı da bunu bozar [K16] (`infra/docker-compose.prod.yml:383`). Her dağıtım kısa kesintidir.
- Ana makine için en az 2 çekirdek, 2 GB RAM, 10 GB disk istenir [K17]. Bu Coolify'ın kendi tüketimi değildir.

### Veri katmanı

- PostgreSQL 18'in son alt sürümü 18.7, desteği 14.11.2030'da biter [K18]. Depodaki `pgvector/pgvector:0.8.7-pg18-trixie` imajının yapılandırmasında `PG_VERSION` 18.7 okundu; güncel [K19].
- pgvector 1.0.0 (08.12.2026) tarama varsayılanlarını değiştirir [K20]. İlk yayında 0.8.7'de kalınır.
- Valkey 9.0.9 (09.12.2026) güvenlik aciliyetiyle çıktı [K21]. Depo 9.0.6 kullanıyor.
- `pg_dump` çıktısı WAL ile ileri sarılamaz; noktaya dönüş için temel yedek ve WAL arşivi gerekir [K22].
- `pg_dump` tutarlı ve engellemesizdir, ama belge onu basit durumlar dışında düzenli üretim yedeği için önermez. İstatistikler varsayılan olarak dökülmez [K23]; geri yüklemeden sonra `ANALYZE` gerekir.
- pgBackRest: 27.04.2026'da bırakıldığı duyuruldu, 18.05.2026'da destekçilerle sürdüğü açıklandı, son sürüm 2.60.2 (21.12.2026). 2.59.3 öncesi zayıf alt anahtar üretebilir [K24]. Kullanılacaksa taban sürüm 2.60.2'dir.

### İşlem e-postası

- Gmail: her gönderen SPF ya da DKIM, PTR, TLS ve %0,3 altı spam oranı sağlar. Günde 5.000 üstünde SPF, DKIM ve DMARC birlikte istenir; DKIM en az 1024, önerilen 2048 bit [K25].
- Tek tık abonelikten çıkma işlem iletisi için istenmez. Kasım 2025'ten beri uymayan ileti geçici ya da kalıcı reddedilir [K26].
- Outlook.com: günlük 5.000 üstünde SPF ve DKIM geçer, DMARC kaydı bulunur ve hizalanır; yoksa 550 5.7.515 [K27].
  Ürün 5.000 eşiğinin altında kalır, yine de üç kayıt da ilk günden kurulur; hacim artınca acele DNS değişikliği gerekmez (öneri).
- BIMI yalnız logo gösterir; DMARC `quarantine` ya da `reject` ve VMC ya da CMC sertifikası ister [K28]. Yapılmaz.

| Sağlayıcı | Veri yeri | Fiyat | Not |
|---|---|---|---|
| Lettermint | Sayfasında AB altyapısı yazıyor [K29] | 300/ay ücretsiz; 10.000/ay 10 EUR [K29] | SMTP var; içerik 28 gün saklanır, sıfır saklama yalnız Pro (15 EUR) [K29] |
| Resend | Hesap, günlük ve üst veri ABD'de, bölge seçimi bunu değiştirmez [K30] | bakılmadı | Elenir |
| Mailjet; Amazon SES | Fiyat sayfalarında yazmıyor [K31] [K32] | Günde 200 ücretsiz [K31]; 1.000 ileti 0,10 USD [K32] | Veri yeri doğrulanmadan seçilmez |

## Yöntem ve iyi uygulama

### "İlk dilim" kurulumu: önerilir

Dayanak: `/kazu` tarayıcıda çalışır; hesap özelliği web, PostgreSQL, Valkey ve worker-node ister. `/api/health` yalnız ortam
değişkenlerini, veri tabanını ve Valkey'i zorunlu tutar (`apps/web/src/server/health.ts`); web'in `depends_on` listesinde
worker-py yoktur (`infra/docker-compose.prod.yml:211`). web, worker-py'yi yalnız `/yazma` belge denetiminde
çağırır (`apps/web/src/app/yazma/_sunucu/denetim.ts:36`); kapalıyken o denetim çalışmaz, yanıt kodu denenmedi.

| Bileşen | Bugünkü sınır | İlk dilim önerisi (tahmin, ölçülmedi) | Dayanak |
|---|---|---|---|
| postgres | 6 GB | 2 GB; `shared_buffers=512MB`, `maintenance_work_mem=128MB`, `effective_cache_size=1GB` | Ayrılmış sunucuda %25 başlangıç, %40 üstü yararsız [K33]; burada sunucu paylaşımlı |
| web | 1 GB | 1 GB | ADR-0042: dışa aktarma 512 MB Node yığınıyla tepe 595 MB; Compose'da yığın sınırı yok, eklenmeli |
| worker-node | 512 MB | 512 MB | değişmez |
| valkey | 384 MB (`maxmemory` 192 MB) | aynı | AOF yeniden yazımı belleği 2 katına çıkarabilir [K34] |
| worker-py | 3 GB | başlatılmaz | Derlem ve gömme modeli yok |
| migrate, bakım | 512 MB, 64 MB | aynı | migrate geçicidir |
| Toplam | yaklaşık 11,5 GB | yaklaşık 4,5 GB | 8 GB sunucuda işletim sistemi, Coolify ve Traefik'e yaklaşık 3,5 GB kalır |

1. Sunucu: CPX32, NBG1 (35,99 EUR; ADR-0030 Almanya'yı önce sayar). HEL1 30,49 EUR ile yedek seçenektir. Arama derlemi açılacağı gün CPX42'ye büyütülür, disk 160 GB bırakılır.
2. 8 GB'da kabul koşulu: 24 saat provada `docker stats` toplamı 5 GB altında, takas kullanımı 200 MB altında, OOM kaydı 0. Sağlanmazsa CPX42.
3. Baştan 16 GB istenirse CPX42 alınır; Compose değişmez.

### Dağıtım

- Kesinti kabul edilir ve ölçülür: dağıtım sırasında saniyede bir `/api/version` isteği, 200 dışı süre kaydı. Hedef 60 saniye altı.
- Migration geriye uyumlu yazılır (önce ekle, sonraki sürümde sil); eski imaj yeni şemayla çalışabilmelidir.
- Sıfır kesinti gerekirse yol, web'i Compose'dan ayrı bir Coolify uygulaması yapmaktır; bu ayrı bir ADR'dir.

### Yedek

- İlk dilim için bugünkü düzen yeterlidir: 6 saatte bir `pg_dump` ve restic, RPO 6 saat, RTO 4 saat.
- Eşik: tez taslakları hesapta tutulunca 6 saatlik kayıp görünür olur. Hesaplı kullanıcı 200'ü geçince ya da ödeme açılınca
  WAL arşivi ve pgBackRest değerlendirilir (eşik bizim önerimizdir). `archive_timeout` için bir dakika makuldür [K22].
- Tatbikat: yayından önce bir kez, sonra üç ayda bir `infra/backup/restore-test.sh`; ayrıca yılda bir boş sunucuya tam kurulum.

### İzleme: en küçük set

| İş | Seçenek | Sınır |
|---|---|---|
| Kalp atışı (yedek, disk) | Healthchecks.io, ücretsiz 20 iş [K35] | Letonya şirketi, Hetzner'de çalışır [K36]; veri merkezi ülkesi yazmıyor |
| Dış HTTP denetimi | UptimeRobot, ücretsiz 50 monitör, 5 dakika aralık; 60 saniye 10 USD/ay [K37] | Veri yeri bakılmadı |
| İkisi tek yerde | Better Stack, 10 monitör ve 10 kalp atışı [K38] | AB bölgesi ücretsiz pakette yazmıyor |
| Hata toplama | GlitchTip barındırılan, Almanya, ayda 1.000 olay ücretsiz [K39] | 10 denetim 1 olay sayılır: 60 saniyelik tek monitör ayda 4.320 olay eder |

- Öneri: ilk gün Healthchecks.io ve bir HTTP monitörü. İletide kişisel veri taşınmaz, yalnız durum gider.
- Hata toplama ikinci adımdır: SDK kodda yok. Eklenince yalnız sunucu tarafı, istek gövdesi ve e-posta kapalı.
- Sentry seçilirse bölge sonradan değişmez; hesap, kurum ayarı ve kalp atışı kayıtları AB seçilse de ABD'de kalır [K40].

## Tuzaklar

- Hetzner sayfasında stok uyarısı metni açık planların HTML'inde de gizli durur; metin araması tek başına kanıt değildir.
- nodemailer varsayılanları: bağlantı 120 sn, soket 10 dakika, `requireTLS` kapalı [K42]. 587'de `requireTLS: true` yazılmazsa sunucu STARTTLS sunmadığında ileti şifresiz gidebilir.
- Uzun süren yedekte SFTP bağlantısı düşebilir; restic `ServerAliveInterval 60` ve `ServerAliveCountMax 240` önerir [K9].
- `forget --keep-last` sahte anlık görüntüyle kandırılabilir; ekleme kipinde `--keep-within` önerilir [K10].
- Sunucu ve Storage Box aynı hesaptadır: hesap kapanırsa ikisi birlikte gider. Ayda bir şifreli kopya başka yere alınır.

## Depoya etkisi

**Yayını engeller, teknik olarak biz yaparız**
1. `infra/docker/web/Dockerfile:6`, `infra/docker/worker-node/Dockerfile:7`: Node 26.12.0, uzaktan çökertilebilen kritik açığı taşır; 26.15.1 yapılır (ayrıntı `kalite-guvenlik.md`).
2. `infra/docker-compose.prod.yml:84`: Valkey 9.0.6 yerine 9.0.9 (geliştirme dosyası satır 24 de). Yalnız iç ağdan erişilir, düzeltme ucuzdur.
3. `apps/web/src/server/auth/mailer.ts:50`, `apps/worker-node/src/notify/transports.ts`: gönderen bağlantıda zaman aşımı yok (yalnız sağlık denetiminde var, `apps/web/src/server/deps.ts:123`), `requireTLS` hiçbir yerde yok. Yapıldı (PR #143): `smtpOptions` ve webde 12 sn toplam üst sınır. `requireTLS: true` tek başına yetmez, nodemailer URL'deki sorgu parametresini (`?requireTLS=false`, `?ignoreTLS=true`) seçeneğin üstüne yazar; bu yüzden URL kodda ayrıştırılır. Kalan: `/api/health` posta denetimi hâlâ şifresiz bağlantıyı "ok" sayar (`docs/istekler/kimlik-saglik-eposta-tls.md`).
4. `docs/runbook/ilk-kurulum.md:95`: kurulum betiği sürümsüz. Kurulum sonrası panel sürümü 4.7.13 ya da üstü mü denetimi eklenmeli.
5. İlk dilim için Compose profili ya da ek dosya yok; worker-py'siz ve küçültülmüş sınırlı kurulum yazılmalı.
6. `apps/web/src/app/(kabuk)/_kabuk/yayin.ts`: yalnız pratik, kalemcik ve atif-agi gizlenebiliyor. Derlemsiz açılışta `/ara`, `/yazma`, `/tespit` görünür kalır; ilk dilimde gizlenmeli.

**Yayını engeller, satın alma ya da hesap gerektirir (Tarık)**
1. Sunucu (CPX32 ya da CPX42) ve Storage Box BX11.
2. E-posta sağlayıcısı ve veri işleme sözleşmesi; `MAIL_SMTP_URL` boşken dağıtım olmaz (`infra/docker-compose.prod.yml:207`).
3. Kalp atışı ve HTTP izleme hesabı.
4. DNS onayı: SPF, DKIM, DMARC ve A kaydı.
5. KVKK m.9 dayanağı ve hukuki metin onayı (ADR-0033 ön koşulları).

**İlk sürümde olmalı**
- `infra/backup/backup.sh:97`: yarıda ölen yedeğin kilidi temizlenmiyor (review G1); başta `restic unlock` denenmeli.
- `infra/backup/restore-test.sh:87` ve `docs/runbook/yedek.md:150`: geri yükleme sonrası `ANALYZE` adımı yok.
- `infra/maintenance/traefik-dynamic.yml:15-18`: uygulamanın JSON 503 yanıtı HTML sayfaya döner (review G2); `/api` ayrılmalı.
- `docs/runbook/dagitim.md:95`: migration başarısızsa "eski sürüm ayakta kalır" iddiası Coolify Compose üzerinde denenmedi; provada sınanmalı.
- Cloudflare vekili açık kalırsa `TRUSTED_PROXY_COUNT=1` ile hız sınırı kullanıcı yerine Cloudflare adresini görebilir (çıkarım, denenmedi). ADR-0004'e uygun olarak DNS only yapılmalı ya da sayı değiştirilmeli.

**Karar çelişkileri**
- `docs/adr/0030-hetzner-barindirma.md:18` ve `docs/runbook/ilk-kurulum.md:33` Falkenstein'ı da sayıyor; CPX fiyatları yalnız NBG1 ve HEL1 için veriliyor [K2]. NBG1'de kalmanın bedeli CPX32'de ayda 5,50, CPX42'de 10,50 EUR.
- `plan.md:388` ve `:1176` Türkiye'de işletilen e-posta sağlayıcısı ister; `plan.md:423` yoksa AB'ye izin verir ama ADR ve standart sözleşme şartı koyar. AB sağlayıcısı seçilirse ADR yazılmalı.
- `plan.md:932` gönderim alt alanını `send.kazuist.com` diyor; `docs/runbook/dns-yedek.md` SPF, DKIM, DMARC değişmez diyor. Alt alan kayıtları yeni kayıttır; dns-yedek kuralı buna göre daraltılmalı.
- 25.12.2026 kendi ölçümümüz (`dig @1.1.1.1`): kök alan SPF'i yalnız alan adı kuruluşunu içeriyor, `_dmarc` ve CAA boş.

**Sonra:** WAL arşivi, hata toplama, web'in ayrı uygulama olması, BIMI.

## Kabul ölçütleri

1. `docker compose exec web node -v` 26.15.1 ya da üstü; Valkey `INFO server` 9.0.9 ya da üstü; Coolify 4.7.13 ya da üstü.
2. Dış ağdan 8000, 6001, 6002, 5432, 6379 kapalı (`nc -zv`, 5/5 kapalı); Coolify'da kullanıcı sayısı 1, 2FA açık.
3. `restore-test.sh` çıkış kodu 0; toplam süre ve `snapshot_age_seconds` yazılı; yaş 28.800 saniyeden (depodaki 8 saat eşiği) az.
4. Yedek zamanlayıcısı durdurulunca en geç 8 saat, sunucu kapatılınca en geç 15 dakika içinde uyarı e-postası gelir.
5. Kod Gmail ve Outlook.com'a 60 saniye, en az üç üniversite kutusuna 5 dakika içinde ulaşır (kod 10 dakika geçerli); başlıkta `spf=pass dkim=pass dmarc=pass`.
6. SMTP sunucusu yanıt vermezken kayıt isteği en geç 15 saniyede açık hata döner.
7. Dağıtımda 200 dışı süre ölçülmüş ve 60 saniye altındadır.

## Doğrulanamadı

1. CX43 ne zaman stoğa döner: resmî duyuru bulunamadı; sipariş ekranından izlenir.
2. İlk dilimin gerçek bellek kullanımı: ölçülmedi; prova sunucusunda `docker stats` ile.
3. Coolify ve Traefik'in kendi bellek tüketimi: belgede sayı yok; aynı ölçümle.
4. `.edu.tr` alıcılarında bilinen teslim sorunları: kaynak bulunamadı. Kendi MX sorgumuzda (`dig MX`) 24 üniversite alan adının
   5'i Google, 2'si Microsoft adresine, kalanı kendi alan adındaki sunucuya gidiyor; teslim denemesiyle doğrulanır.
5. Brevo, Mailjet, Scaleway, SES veri yeri ve Türkiye'deki sağlayıcılar: sayfalar açılmadı ya da yazmıyordu; sözleşme (DPA) istenir.
6. Healthchecks.io, UptimeRobot ve Better Stack veri merkezi ülkesi: sayfalarda yok; destekten sorulur.
7. `restic unlock` davranışı SFTP üzerinde denenmedi; CI yalnız yerel depoyla koşuyor.

## Kaynaklar (hepsi 25.12.2026'da okundu)

- K1 Hetzner Cost-Optimized: https://www.hetzner.com/cloud/cost-optimized; K2 Hetzner Regular Performance: https://www.hetzner.com/cloud/regular-performance
- K3 Hetzner General Purpose: https://www.hetzner.com/cloud/general-purpose; K4 Hetzner sunucu SSS: https://docs.hetzner.com/cloud/servers/faq/
- K5 Hetzner faturalama SSS: https://docs.hetzner.com/cloud/billing/faq/; K6 Storage Box: https://www.hetzner.com/storage/storage-box/
- K7 Storage Box SSH: https://docs.hetzner.com/storage/storage-box/access/access-ssh-rsync-borg/; K8 Storage Box anlık görüntü: https://docs.hetzner.com/storage/storage-box/snapshots/
- K9 restic depo hazırlama: https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html; K10 restic forget: https://restic.readthedocs.io/en/stable/060_forget.html
- K11 Coolify sürümleri: https://github.com/coollabsio/coolify/releases; K12 Coolify duyuru listesi: https://github.com/coollabsio/coolify/security/advisories (sayım GitHub API ile)
- K13 Coolify, Compose doğrulama açığı: https://github.com/coollabsio/coolify/security/advisories/GHSA-8g8g-9pv7-8jmg; K14 Coolify, davet bağlantısı açığı: https://github.com/coollabsio/coolify/security/advisories/GHSA-43jw-qhrv-v2g5
- K15 Coolify güvenlik duvarı: https://coolify.io/docs/knowledge-base/server/firewall; K16 Coolify rolling updates: https://coolify.io/docs/knowledge-base/rolling-updates
- K17 Coolify kurulum: https://coolify.io/docs/get-started/installation; K18 PostgreSQL sürüm politikası: https://www.postgresql.org/support/versioning/
- K19 Docker Hub etiket listesi (sürüm değeri kendi registry yapılandırma sorgumuzdan): https://hub.docker.com/v2/repositories/pgvector/pgvector/tags?page_size=30&name=pg18; K20 pgvector değişiklik günlüğü: https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md
- K21 Valkey sürümleri: https://github.com/valkey-io/valkey/releases; K22 PostgreSQL 18, sürekli arşivleme: https://www.postgresql.org/docs/18/continuous-archiving.html
- K23 PostgreSQL 18, pg_dump: https://www.postgresql.org/docs/18/app-pgdump.html; K24 pgBackRest haberleri: https://pgbackrest.org/news.html
- K25 Gmail gönderen kuralları: https://support.google.com/a/answer/81126; K26 Gmail gönderen SSS: https://support.google.com/a/answer/14229414
- K27 Outlook.com 5.7.515: https://support.microsoft.com/en-us/outlook/fix-ndr-error-550-5-7-515-in-outlook-com; K28 Google BIMI: https://knowledge.workspace.google.com/admin/security/set-up-bimi
- K29 Lettermint fiyat: https://lettermint.co/pricing; K30 Resend bölgeler: https://resend.com/docs/dashboard/domains/regions
- K31 Mailjet fiyat: https://www.mailjet.com/pricing/; K32 Amazon SES fiyat: https://aws.amazon.com/ses/pricing/
- K33 PostgreSQL 18, kaynak ayarları: https://www.postgresql.org/docs/18/runtime-config-resource.html; K34 Valkey yönetim: https://valkey.io/topics/admin/
- K35 Healthchecks.io fiyat: https://healthchecks.io/pricing/; K36 Healthchecks.io hakkında: https://healthchecks.io/about/
- K37 UptimeRobot fiyat: https://uptimerobot.com/pricing/; K38 Better Stack fiyat: https://betterstack.com/pricing
- K39 GlitchTip fiyat: https://glitchtip.com/pricing; K40 Sentry veri yeri: https://docs.sentry.io/organization/data-storage-location/
- K41 Hetzner yedek ve anlık görüntü: https://docs.hetzner.com/cloud/servers/backups-snapshots/overview/; K42 Nodemailer SMTP: https://nodemailer.com/smtp
