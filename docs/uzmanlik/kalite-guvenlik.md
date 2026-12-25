# Kalite ve güvenlik: uzmanlık dosyası

Okuma tarihi: 25.12.2026. Kapsam: yalnız `/kazu` ve hesap özelliği açılırken güvenlik, erişilebilirlik, performans ve yayın kapısı.
Depo yalnız okundu, test koşulmadı. [K..] dış kaynak, `yol:satır` depo bulgusu, "çıkarım" bizim yorumumuzdur.

## Bağlayıcı bilgiler

### Sürümler ve açıklar

| Bileşen | Depodaki | Düzeltilmiş | Durum |
|---|---|---|---|
| Node.js (üretim imajı) | 26.12.0 | 26.15.1 (17.12.2026) | **Etkilenir.** CVE-2026-143945, kritik: `JSON.parse` bellek bozulması, kimliksiz uzaktan çökertme, kod çalıştırma gösterildi; tek çözüm yükseltme, ters vekil yerine geçmez [K1] |
| Node.js, önceki turlar | 26.12.0 | 26.12.1, 26.13.1, 26.15.0 | **Etkilenir.** Üç güvenlik sürümü daha atlanmış [K2]; 26.15.0 tek başına 17 CVE kapatır, 4'ü yüksek [K3] |
| next | 16.4.5 | 16.5.2 (15.12.2026) | **Etkilenen aralıkta** [K4]; maruziyet aşağıda |
| react, react-dom | 19.3.1 | 19.3.1 | Etkilenmez: CVE-2026-126187 bu sürümde kapandı [K5] |
| better-auth | 1.7.31 | 1.7.16 ve altı düzeltmeler | Okunan duyurulardan etkilenmez [K6]. 1.7.32 (23.12.2026) OTP davranışını değiştirir [K7] |

- Next.js 16.4.5'in bu depodaki maruziyeti (kod okundu, denenmedi):
  - HEAD ile bellek tüketme (GHSA-88fg-wmqf-r2vf): kendi sunucusunda çalışan, yalnız GET veren akışlı uçlar [K8].
    `apps/web/src/app/api/v1/me/export/route.ts` bu kalıptadır, ama oturum ister ve istemci okudukça üretir. Düşük, sıfır değil.
  - Görsel iyileştirme ve Server Action açıkları [K4]: `next/image` ve `'use server'` kullanımı bulunamadı.
  - Proxy atlatma [K4]: yetki proxy'de değil uçlarda denetleniyor; doğru kalıp.
- Next.js güvenlik sürümleri önceden duyurulan, yaklaşık aylık bir takvimle çıkar [K9]. Aylık yükseltme işi planlanır.
- 2025'in kritik kaydı CVE-2025-66478 (React Server Components, uzaktan kod çalıştırma) 03.12.2025'te duyuruldu [K10]; 16.4.5 sonraki daldır.
- **Yeşil `pnpm audit` kanıt değildir.** 25.12.2026'da npm toplu duyuru ucu next 16.4.5 için boş, 16.4.0 için 10 kayıt döndürdü [K11].
  better-auth'un 03.11.2026 tarihli duyurusu GitHub veri tabanına 22.12.2026'da girdi [K12]. Node.js açığını `pnpm audit` hiç görmez.

### OWASP

- ASVS'nin kararlı sürümü 5.0.0 (30.05.2025); madde `v5.0.0-7.4.1` biçiminde anılır [K13]. Hedef: L1 tam, aşağıdaki L2 maddeleri.
- Top 10'un güncel sürümü 2025: A01 erişim denetimi, A02 yanlış yapılandırma, A03 yazılım tedarik zinciri, A04 kriptografi, A05 enjeksiyon,
  A06 güvensiz tasarım, A07 kimlik doğrulama, A08 bütünlük, A09 günlük ve uyarı, A10 istisnai durumların yönetimi [K14]. Bu ürün için ilk sıradaki risk A03 (yukarıdaki sürümler) ve A01'dir (taslakların başkasına görünmesi) (çıkarım).

En küçük madde listesi [K15] [K16] [K17] [K18] [K19]:

| Konu | Madde | Ölçüt | Depo |
|---|---|---|---|
| Parola | 6.2.1 L1 | En az 8, önerilen 15 karakter | 10 (`apps/web/src/server/auth/auth.ts:150`), uygun |
| Parola | 6.2.4 L1 | Uygulamanın parola kuralına uyan (bizde en az 10 karakter) en yaygın 3.000 parola reddedilir | Var: `common-passwords.ts` (PR #143) |
| Parola | 6.2.7 L1 | Yapıştırma ve parola yöneticisi serbest | e2e ile sınanmalı |
| Deneme sınırı | 6.3.1 L1 | Kaba kuvvete karşı belgeli önlem | Valkey sınırlayıcı var |
| Kod | 6.5.5 L2 | Bant dışı kod en çok 10 dakika | 600 sn, 5 deneme (`auth.ts:170`), uygun |
| Passkey | 6.3.3 L2; 6.7.2 L3 | Çok etken ya da etken birleşimi; tek kullanımlık, en az 64 bit sınama değeri | Eklenti kurulu (`auth.ts:184`), personelde iki etken; sınama değeri kitaplıkta, bakılmadı |
| Kurtarma | 6.4.4 L2 | Kaybolan etken için kimlik kanıtı | Personelde yol yok (review A1) |
| Oturum | 7.4.1, 7.4.2 L1 | Çıkışta ve hesap kapanınca oturum sunucuda biter | Silme oturumları siler (`account.ts:112`), uygun |
| Oturum | 7.5.2 L2 | Kullanıcı açık oturumları görür ve kapatır | Arayüz bulunamadı |
| Çerez | 3.3.1 L1 | `Secure` ve `__Host-` ya da `__Secure-` öneki | Başlık testiyle doğrulanmalı |
| HSTS | 3.4.1 L1 | En az 1 yıl | 2 yıl (`security-headers.ts:55`), uygun |
| CSP | 3.4.3 L2 | `object-src 'none'` ve `base-uri 'none'` | `base-uri 'self'` (`security-headers.ts:27`), sapma |
| CSRF | 3.5.1 L1 | Durum değiştiren istek kökeni denetlenir | Better Auth'u doğrudan çağıran özel uçlar kitaplığın denetimini atlar [K20]; taslak ucunda ayrı köken testi var (`kazu-documents.test.ts:90`) |
| Dosya | 5.2.1, 5.2.2 L1; 5.2.3 L2 | Boyut, tür ve içerik; açılmış boyut ve dosya sayısı | `tests/security/http/yukleme.spec.ts` var |
| Otomasyon | 2.4.1 L2 | Pahalı işlemlere hız sınırı | dışa aktarma saatte 3, var |

### CSP

- Nonce her istekte üretilir ve sayfanın dinamik işlenmesini gerektirir; durağan önbellek ve kısmi ön işleme ile bağdaşmaz [K21]. Depodaki `proxy.ts` kalıbı belgeyle aynıdır, korunur.
- `style-src 'unsafe-inline'` bilinçli istisnadır (`security-headers.ts:15`). `script-src` için istisna açılmaz.

### Erişilebilirlik

- WCAG 2.2 yürürlükteki sürümdür, ISO/IEC 40500:2025 olarak da yayımlandı; WCAG 3 erken taslaktır [K22]. Hedef 2.2 AA.
- EN 301 549 V4.1.1, 02.09.2026'da yayımlandı ve web maddelerini WCAG 2.2 AA'ya taşıdı [K23]. Komisyon sayfası uyumlaştırılmış sürüm olarak hâlâ V3.2.1'i gösteriyor [K24].
- Türkiye: Cumhurbaşkanlığı Genelgesi 2025/10 (RG 21.06.2025, 32933) [K25].
  - Bir yıl içinde: kamu, üniversite, belediye, banka, özel hastane, MEB izinli özel öğretim kurumu, yolcu taşıma, A grubu acente, 200.000 üstü
    aboneli işletmeci. İki yıl içinde: 6563 sayılı Kanun kapsamında elektronik ticaret yapan hizmet sağlayıcılar.
  - Ölçüt: Bakanlığın "Kontrol Listesi - A Seviyesi" ve WCAG 2.2. Dayanak 5378 sayılı Kanun.
  - Ürün satış açarsa ikinci gruba girebilir, iki yıl Haziran 2027'de dolar (çıkarım). Kapsam kararı hukuk-uyum'undur. Üniversiteye satışta
    kurum kendi yükümlülüğü için kanıt isteyebilir (çıkarım); axe raporu ve elle test tutanağı saklanır.
- Denetim üç aşamalıdır: otomatik araç, elle inceleme, engelli kullanıcı testi [K26]. axe yalnız ilk aşamadır.
- Araç çubuğu (APG): tek Tab durağı, Sol ve Sağ ok ile gezinme, `aria-label`; en az üç denetim varsa kullanılır [K27].
- Radyo grubu: araç çubuğu dışındayken ok tuşu odağı ve seçimi birlikte taşır, Boşluk seçer [K28].
- Klavye tuzağı (2.1.2, A): odak yalnız klavyeyle çıkabilmeli. Editör Tab'ı girinti için kullanırsa çıkış yolu yazıyla bildirilir;
  belgenin örneği Alt+F10 ile araç çubuğuna geçiştir [K29]. TipTap da aynı kısayolu ve ok tuşlarını önerir, arayüzü geliştiriciye bırakır [K30].
- Erişilebilir kimlik doğrulama (3.3.8, AA): kodun elle yazılmasını zorunlu kılmak uygun değildir, yapıştırma engellenmez [K31].

### Core Web Vitals

- İyi eşik, 75. yüzdelikte, mobil ve masaüstü ayrı: LCP en çok 2,5 sn, INP en çok 200 ms, CLS en çok 0,1 [K32].
- INP laboratuvarda ölçülmez, TBT vekildir [K32]. Laboratuvar tek cihaz ve ağdır; gerçek kullanıcı verisi farklı çıkabilir [K33].
- CrUX `noindex` sayfayı dışlar ve yeterli trafik ister, eşiği açıklanmaz [K34]. Provada ve ilk haftalarda veri gelmez; "geçti" yazılamaz.

## Yöntem ve iyi uygulama

### Yayın kapısı (yalnız `/kazu` ve hesap)

Zorunlu; biri kırmızıysa yayın yok:

| # | Risk | Komut ya da adım | Geçme ölçütü |
|---|---|---|---|
| 1 | Bilinen kritik açık | `docker run --rm <web imajı> node -v`; `pnpm --filter @kazuist/web list next react better-auth` | Tablodaki düzeltilmiş sürümler ya da üstü |
| 2 | Audit gecikmesi | Next.js, Node.js, Better Auth duyuru sayfaları elle okunur, tarih yazılır | Son 7 gün içinde okundu, açık kayıt 0 |
| 3 | Taslak kaybı | `pnpm e2e` (`kazu.spec.ts`, `kazu-hesap.spec.ts`) | 0 hata, 0 yeniden deneme |
| 4 | Başkasının taslağını görme | `pnpm test` (`kazu-documents.test.ts:144`); `yetki-idor.spec.ts` listesine `/api/v1/kazu-documents` eklenir | B'nin kaydına A ile okuma, yazma, silme 404; oturumsuz 401 |
| 5 | Metnin onaysız dışarı gitmesi | `kazu-sor.spec.ts`; ağ kaydında yalnız `openrouter.ai` ve kendi alanımız | Onaydan önce dış istek 0 |
| 6 | XSS | `basliklar.spec.ts` listesinde `/kazu`, `/kazu/yol`; yapıştırılan HTML ile elle deneme | Konsolda CSP ihlali 0, betik çalışmaz |
| 7 | Anahtar sızması | `pnpm --dir tests/security tarama`; günlükte test anahtarı aranır | gitleaks 0, günlükte 0 eşleşme |
| 8 | Hesaba giriş yapılamaması | Kayıt, kod, parola sıfırlama, passkey: gerçek e-postayla prova | 4 akış 4 başarı |
| 9 | Silme hakkı | Hesap sil, worker sonrası `kazu_documents` ve `sessions` satırı say | 0 satır |
| 10 | Geri dönememe | `infra/backup/restore-test.sh`; önceki imaj etiketine dönüş | Çıkış kodu 0; dönüş 10 dakika altı |
| 11 | Klavye ile kullanılamama | axe 375, 768, 1440 px; `/kazu` baştan sona yalnız klavyeyle | Kritik ve ciddi 0; tuzak 0 |
| 12 | Yavaş açılış | Lighthouse listesinde `/kazu` | LCP en çok 2,5 sn, CLS en çok 0,1, erişilebilirlik en az 0,95 |

Sonraya kalabilir: yük testi, Python arama ve anonimleştirme değerlendirmeleri, ödeme testleri, engelli kullanıcı testi (ilk ay), CSP raporlama,
COOP, dış sızma testi (ödeme açılmadan önce). Koşul: ilgili modül üretimde kapalı ve adresi 404 dönüyor olmalı.

### Olay tatbikatı listesi

| Tatbikat | Adım | Ölçüt | Sıklık |
|---|---|---|---|
| Yedekten dönme | Boş sunucuda `docs/runbook/yedek.md` "Felaket kurtarma" | 4 saat altında açık site; kayıp en çok 6 saat | Yayından önce, sonra 3 ayda bir |
| Hesap silme ve yedek | Silinen hesap varken eski yedeği dön, silmeleri yeniden uygula | Dönen veri tabanında silinmiş hesap 0 | Yayından önce |
| Anahtar sızması | Sahte bir iç token'ı sızmış say: yenile, dağıt, eskisini dene | 60 dakika altında; eski değer 401 | 6 ayda bir |
| Oturum sırrı sızması | Auth sırrını değiştir, bütün oturumları düşür | Eski çerez 401; şifreli OAuth token'larının okunabilirliği yazılı | Yayından önce bir kez |
| Kötüye kullanım | Kod gönderme ucuna 100 istek; tek hesapla dakikada 200 taslak yazma | 429 döner, giden e-posta 5'i geçmez, diğer kullanıcı etkilenmez | Yayından önce |
| Kritik sürüm duyurusu | Duyurudan düzeltilmiş üretime kadar süreyi ölç | Kritik 48 saat, yüksek 7 gün | Her duyuruda |
| Kişisel veri ihlali | `docs/runbook/ihlal.md` masa başı | T0 yazılı, bildirim taslağı 48 saatte | Yılda bir |

Süre hedefleri ve sıklıklar bizim önerimizdir.

## Tuzaklar

- CI `.nvmrc` ile kayan Node 26'yı, üretim Dockerfile'daki sabit 26.12.0'ı kullanır: test edilen ile çalışan aynı değildir.
- Yarış koşulu ve OTP düzeltmeleri içeren kimlik kitaplığı "küçük sürüm" diye testsiz yükseltilmez; 1.7.32 doğrulama kodunun oturum açma davranışını değiştirir [K7].
- Passkey alan adına bağlıdır (`auth.ts:95`): prova alt alanında kurulan passkey `kazuist.com`'da çalışmayabilir; yönetici etkeni yayın günü yeniden kurulur (çıkarım, denenmedi).
- `X-Forwarded-For` istemci tarafından uydurulabilir [K20]; hız sınırının dayandığı vekil sayısı üretimde denenir.
- axe'ın yeşil olması klavye kullanımını kanıtlamaz: ok tuşu desteğini ve odak sırasını elle ya da e2e ile sınamak gerekir.

## Depoya etkisi

**Yayını engeller, teknik olarak biz yaparız**
1. `infra/docker/web/Dockerfile:6`, `infra/docker/worker-node/Dockerfile:7`: 26.12.0 yerine 26.15.1; `.nvmrc` aynı tam sürüme sabitlenmeli. CI'da başka bir geçersiz kılma bulunamadı.
2. `apps/web/package.json:32`: next 16.5.2. Yükseltme gecikirse dışa aktarma ucuna gövdesiz `HEAD` eklenir [K8].
3. `/kazu` kapı listelerinde yok: `tests/security/http/basliklar.spec.ts:9`, `tests/e2e/adresler.ts:75`,
   `infra/lighthouse/lighthouserc.json:5-11`. Üçü de `/ara`, `/yazma` gibi ikincil sayfaları ya da kabuğu ölçüyor, ürünün merkezini değil.
   `/kazu`da axe yalnız `kazu-hesap.spec.ts:41` içinde koşuyor; `wcag22aa` etiketi ve üç genişlik yok.
4. `tests/security/tarama/tarama.sh:33`: audit gecikmesini telafi eden elle duyuru okuma adımı yayın listesine yazılmalı.
5. `tests/security/http/yetki-idor.spec.ts:10-26`: `/api/v1/kazu-documents` listede yok; sahiplik yalnız birim testinde sınanıyor.
6. `apps/web/src/server/auth/mailer.ts:50`: SMTP zaman aşımı yok (ayrıntı `altyapi.md`).
7. `infra/lighthouse/lighthouserc.json:51,105`: LCP yalnız `warn`; 12. kapı bugünkü hâliyle yayını durdurmaz. `/kazu` için `error` yapılır.
8. review O1: canlı ana sayfa `noindex` ve `localhost` canonical ile çıkıyor. Yayın imajı `APP_URL=https://kazuist.com` ve `KAZUIST_ENV=production` ile üretilir, `curl` ile doğrulanır.

**Yayını engeller, satın alma ya da hesap gerektirir (Tarık)**
1. Kapı 8 için e-posta sağlayıcısı ve DNS onayı.
2. Kapı 10 için sunucu ve Storage Box.
3. Hesap özelliği için hukuki metin onayı; `KAZUIST_KAZU_HESAP` o zamana kadar boş kalır (`docs/runbook/ilk-kurulum.md:162`).

**İlk sürümde olmalı**
- `apps/web/src/app/kazu/_bilesen/YazimMasasi.tsx:336`: `role="toolbar"` var, tek Tab durağı ve ok tuşu yok; APG kalıbına aykırı [K27].
  `:116` ve `KazuPanel.tsx:378` radyo gruplarında ok tuşu yok [K28]. Alt+F10 ve çıkış ipucu eklenmeli.
- Yaygın parola denetimi (6.2.4, L1): `grep -rniE "pwned|common.?password|yaygin.?parola" apps packages` sonuç vermedi.
- `security-headers.ts:27`: `base-uri 'none'` yapılabilir mi denenmeli; `<base>` kullanımı yoksa risksizdir.
- Kritik duyuruda anahtar yenileme adımları için ayrı runbook bulunamadı; `ihlal.md` yalnız "iptal et ve yenile" diyor.
- better-auth 1.7.32, OTP e2e testleriyle birlikte.
- review A2: e-posta doğrulama ekranı yok. `/kazu` kayıt kodunda doğrulanmış adres şartı bulunamadı, bu yüzden yayını engellemez; yanlış adresle açılan hesap parolasını sıfırlayamaz (çıkarım).

**Sonra:** açık oturum listesi (7.5.2), `security.txt` ve SECURITY.md (review H6), CSP raporlama, gerçek kullanıcı Web Vitals ölçümü.

## Kabul ölçütleri

1. Kapı tablosundaki 12 maddenin 12'si tarih ve çıktıyla kayıtlı; ölçülemeyen madde geçmedi sayılır.
2. `/kazu` ve `/kazu/yol` üç kapı listesinin üçünde de var; axe etiketleri `wcag22aa` içeriyor.
3. Araç çubuğunda Tab durağı sayısı 1; ok tuşlarıyla bütün düğmelere ulaşılıyor; editörden klavyeyle çıkış e2e testi var.
4. Üretim imajında, CI'da ve `.nvmrc` içinde Node sürümü aynı.
5. En yaygın 20 paroladan 20'si kayıtta reddediliyor.
6. Yayından önce koşulacak dört tatbikatın sonucu yazılı.

## Doğrulanamadı

1. EN 301 549 V4.1.1'in AB Resmî Gazetesi'nde anılıp anılmadığı: kaynaklar farklı tarih veriyor; EUR-Lex'ten bakılır.
2. Ürünün 6563 sayılı Kanun kapsamında hizmet sağlayıcı sayılıp sayılmadığı: hukuk-uyum görüşü gerekir.
3. HEAD açığının dışa aktarma ucunda tetiklenip tetiklenmediği: denenmedi; yerelde oturumlu `curl -I` ve bellek ölçümüyle bakılır.
4. Editörde klavye tuzağı olup olmadığı: sınanmadı; liste içinde Tab ile elle denenir.
5. Çerez önekinin üretimdeki gerçek değeri: başlık okunmadı; provada `curl -I` ile.
6. better-auth 1.7.32 düzeltmelerinin güvenlik duyurusu olup olmadığı: yalnız sürüm notu görüldü, duyuru yok.

## Kaynaklar (hepsi 25.12.2026'da okundu)

- K1 Node.js, JSON.parse açığı: https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability; K2 Node.js sürüm dizini: https://nodejs.org/dist/index.json
- K3 Node.js Aralık 2026: https://nodejs.org/blog/vulnerability/december-2026-security-releases; K4 Next.js Aralık 2026: https://nextjs.org/blog/december-2026-security-release
- K5 React: https://github.com/facebook/react/security/advisories/GHSA-xqc2-xf4c-x3h3; K6 Better Auth duyuruları: https://github.com/better-auth/better-auth/security/advisories
- K7 Better Auth sürümleri: https://github.com/better-auth/better-auth/releases; K8 Next.js HEAD: https://github.com/vercel/next.js/security/advisories/GHSA-88fg-wmqf-r2vf
- K9 Next.js güvenlik sürüm programı: https://nextjs.org/blog/next-security-release-program; K10 Next.js blog dizini: https://nextjs.org/blog
- K11 npm toplu duyuru ucu (POST sorgusu): https://registry.npmjs.org/-/npm/v1/security/advisories/bulk; K12 GitHub duyuru veri tabanı, better-auth kaydı: https://github.com/advisories/GHSA-q747-mqgr-4gh7
- K13 OWASP ASVS: https://asvs.owasp.org/; K14 OWASP Top 10:2025: https://owasp.org/Top10/2025/
- K15 ASVS V2: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x11-V2-Validation-and-Business-Logic.md; K16 ASVS V3: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x12-V3-Web-Frontend-Security.md
- K17 ASVS V5: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x14-V5-File-Handling.md; K18 ASVS V6: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x15-V6-Authentication.md
- K19 ASVS V7: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x16-V7-Session-Management.md; K20 Better Auth güvenlik belgesi: https://www.better-auth.com/docs/reference/security
- K21 Next.js CSP kılavuzu: https://nextjs.org/docs/app/guides/content-security-policy; K22 W3C WCAG: https://www.w3.org/WAI/standards-guidelines/wcag/
- K23 NDA, EN 301 549 (ikincil; ETSI dizini 04.01.01 klasörünü 02.09.2026 tarihiyle gösteriyor): https://nda.ie/news/en301549-published; K24 Avrupa Komisyonu: https://digital-strategy.ec.europa.eu/en/policies/web-accessibility-directive-standards-and-harmonisation
- K25 Resmî Gazete, Genelge 2025/10: https://www.resmigazete.gov.tr/eskiler/2025/06/20250621-17.pdf; K26 Genelge uygulama yönergesi (üniversite sitesindeki kopya, ikincil): https://engelsiz.omu.edu.tr/wp-content/uploads/2026/04/web_siteleri_ve_mobil_uygulamalarin_erisilebilirligi_genelgesi_uygulama_usul_ve_esaslari_hakkinda_yonerge-1.pdf
- K27 APG araç çubuğu: https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/; K28 APG radyo grubu: https://www.w3.org/WAI/ARIA/apg/patterns/radio/
- K29 WCAG 2.1.2 açıklaması: https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html; K30 TipTap erişilebilirlik: https://tiptap.dev/docs/guides/accessibility
- K31 WCAG 3.3.8 açıklaması: https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html; K32 Web Vitals: https://web.dev/articles/vitals
- K33 Laboratuvar ve saha verisi: https://web.dev/articles/lab-and-field-data-differences; K34 CrUX yöntemi: https://developer.chrome.com/docs/crux/methodology
