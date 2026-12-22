# Tam depo denetimi (22 Aralık 2026)

Bu belge denetimin yönetim dosyasıdır: iş bölümü, ajan kuralları, bulgular ve Tarık'ın kararını bekleyenler
burada tutulur. Taban: `main` 2c1b290, dal `denetim/tam-tarama`. Önceki denetim (12 Kasım, T1 ile T11 ve P1 ile
P11 numaraları) `docs/denetim/2026-11-12-yayin-oncesi-denetim.md` dosyasındadır; başka belgelerdeki
"review.md T.." ve "review.md P.." atıfları o dosyayı gösterir.

## 1. Taban ölçümü (düzeltmelerden önce)

| Denetim | Sonuç |
|---|---|
| typecheck, eslint, prettier, check:text, contracts lint, üretilmiş istemci, i18n | temiz |
| Web testleri | 849 geçti, 2 atlandı |
| Diğer paketler | 850 geçti, 4 atlandı |
| İstem enjeksiyonu | 60 geçti |
| Python | 567 geçti, 17 atlandı |
| `pnpm audit` | 16 açık: 2 kritik, 4 yüksek, 10 orta. CI taraması yüksek ve üstünde kırılır |
| `pip-audit` | `filelock` 4.2.4 ve `transformers` 5.16.1 için bilinen açıklar |

## 2. Ajan kuralları

1. Bütün ajanlar bu çalışma ağacında çalışır; yalnız kendi paketinin yollarını değiştirir. Commit, dal değiştirme,
   `git stash`, bağımlılık kurma ve kilit dosyası değişikliği yoktur; bunları orkestra yapar.
2. Paketteki dosyaların hepsi okunur. Okunmayan yer rapora yazılır.
3. Düzeltme ölçütü: hata koddan ya da testle kanıtlı, doğru davranış plan.md, ADR ya da testten belli, değişiklik
   küçük ve geri alınabilir. Davranış hatasına, düzeltmeden önce kırılan bir test eklenir.
4. Karar isteyen her şey düzeltilmez, listelenir: ürün davranışı, hukuki metin, sözleşme (`packages/contracts`),
   şema (`packages/db`), yeni bağımlılık, dosya silme (izlenen kanıt, belge, veri), canlı ortam.
5. "Kullanılmıyor" demek için bütün depoda arama yapılır (test, eval, betik, CI, Dockerfile ve dinamik kullanım
   dahil).
6. Bulgu biçimi: önem (kritik, yüksek, orta, düşük), `dosya:satır`, ne oluyor, nasıl tetiklenir, öneri. Üslup
   tercihleri bulgu değildir. Emin olunmayan bulgu "olası" diye işaretlenir.
7. CLAUDE.md kuralları geçerlidir: uzun çizgi yok, metinler i18n'de, gizli değer okunmaz ve yazılmaz.

## 3. İş paketleri

| Paket | Kapsam | Durum |
|---|---|---|
| A. Kimlik | `apps/web/src/server/auth`, `(hesap)`, `api/auth`, `api/v1/{me,kvkk-requests,professions,notifications,push,takedown-requests,admin}`, `apps/web/src/server/*.ts`, worker-node `notify`, `account` | bitti: 10 düzeltme |
| B. Arama ve YZ | `packages/{casuist,ai-gateway}`, web `ara`, `kaydettiklerim`, `atif-agi`, ilgili `api/v1`, `eval/{rag,embed,citations}` | bitti: 12 düzeltme |
| C. Yazma ve öğrenme | web `yazma`, `kalemcik`, `kazu`, `tespit`, `pratik`, ilgili `api/v1`, worker-node `kalemcik`, `eval/rules`, `content/desteler` | bitti: 18 düzeltme |
| D. Ödeme ve temel | `packages/{ledger,contracts,db,log}`, `server/billing`, `(odeme)`, ilgili `api/v1`, worker-node kökü ve `billing` | bitti: 9 düzeltme |
| E. Python | `services/worker-py`, `eval/anon` | bitti: 14 düzeltme |
| F. Kabuk ve görünürlük | `packages/{ui,i18n}`, web `(kabuk)`, `(casuist)`, `(seo)`, `_karsilama`, `lansman`, `rehberler`, kök uygulama dosyaları, `public` | bitti: 5 düzeltme |
| G. Altyapı ve testler | `infra`, `.github`, `scripts`, `tests`, kök yapılandırma, `.env.example`, Dockerfile'lar | bitti: 9 düzeltme |
| H. Belgeler | `plan.md`, `docs`, `content/hukuki`, `CLAUDE.md`, `.claude/agents` ile kodun karşılaştırılması | bitti: 75 belge |
| O. Orkestra | Bağımlılık açıkları, birleştirme, doğrulama | sürüyor |

## 4. Düzeltilenler

### O. Orkestra

- Bağımlılıklar: `next` 16.4.5, `cross-spawn`, `semver`, `vite`, `parse5`, `minimatch` geçersiz kılmaları ve
  `filelock`. `pnpm audit` 16 açıktan 0'a indi. `transformers` için bölüm 5, O2'ye bakın.
- `infra/karsilama/nginx.conf`: statik dosyalarda CSP, HSTS ve diğer üç güvenlik başlığı düşüyordu. nginx ile
  önce (0 başlık) ve sonra (5 başlık) ölçüldü. Canlıya geçmesi için Coolify'da yeniden dağıtım gerekir.

### A. Kimlik (`apps/web/src/server/auth/`)

- `context.ts`: web `MAIL_FROM` değerini yok sayıyordu.
- `edu.ts`: edu.tr kodunda 5 deneme sınırı eşzamanlı isteklerle aşılabiliyordu.
- `account.ts`: hesap silme tek işlemde değildi; `account.purge` işi eklenemezse hesap kapanıyor, veri silinmiyordu.
- `auth.ts`: `/two-factor/get-totp-uri` parolasız hesabın TOTP sırrını her oturuma veriyordu; uç kapatıldı.
- `takedown.ts`: aynı talebe eşzamanlı iki zıt karar birlikte uygulanıyordu; karar artık kilit altında tek işlem.
- `admin.ts`, `kvkk.ts`: KVKK kuyruğunda aynı yarış; hesapsız başvuru çift doğrulamada iki kez kuyruğa giriyordu;
  talep yazılıp kuyruk kaydı yazılamazsa personel görmüyordu.
- `review-queues.ts`: sayım için bütün satırlar çekiliyordu. `handlers.ts`: bozuk kimlik 500 yerine 400.

### B. Arama ve YZ

- `packages/casuist/src/answer/{quantities,validator}.ts`: dayanaksız tutar ve süreler geçiyordu (kaynak "20 bin lira",
  özet "13 bin lira"; kaynak "1.000.000", özet "1.000"). "iki buçuk yıl", "bir ila beş yıl" okunuyor. `eval/rag`
  ölçümü değişmedi: saldırı 0/283, birebir satır 36/36, cümle 67/67.
- `packages/casuist/src/answer/{negation,validator}.ts`: alıntı fiilden önce kesilince "açık rızası olmaksızın işlenemez"
  kaynağından "açık rızasıyla işlenir" cümlesi geçiyordu. Alıntının kalan tümcesi de denetleniyor; `eval/rag` sonucu aynı.
- `packages/casuist/src/answer/names.ts`: köşeli ayraçtaki ve büyük harfli adlar ad sayılmıyordu.
- `ara/_sunucu/ozet.ts`: `/v1/answers/verify` künye satırından alıntıyı kabul ediyordu (plan 7.4/3).
- `packages/ai-gateway/src/pii.ts`: "0 312 ..." biçimli telefonlar maskelenmiyordu. `ara/_sunucu/arama.ts`: sorgu gömme
  servisine maskesiz gidiyordu.
- `packages/casuist/src/api.ts`: parçası olmayan kararın özeti açık heyet adı gösterebiliyordu (Ek E).
- `ara/_sunucu/gecit.ts`: uzlaşma yeniden denemesi çekimser özeti ücretlendirebiliyordu.
- `scoring.ts`, `labels.ts`: "İçtihatları Birleştirme" ve "BÜYÜK DAİRE" tanınmıyordu. `norms.ts`: "ayrıca m. 5"
  Anayasa m.5 sayılıyordu.
- `atif-agi`: geçersiz tarih kabulü ve yutulan hata. `eval/citations/olc.py`: kesinlik 0 iken ölçüm geçiyordu.

### C. Yazma ve öğrenme

- `yazma/_cekirdek/{metin-cikarma,kelime-say}.ts`: .docx içinde aynı adla tekrarlanan belge her seferinde yeniden
  açılıyordu; hazırlanmış bir dosya okuma süresini karesel büyütüyordu. İkisi de reddediliyor ya da doğrusal.
- Aynı dosyalar: metin kutusundan sonraki metin kayboluyordu, ayrık aksanlı metinde 3 kelime 8 sayılıyordu.
- `kural-cikarma.ts`: kılavuz alıntısı kayıyordu; sayfa işareti olmayan uzun kılavuz hiç işlenemiyordu.
- `yazma/_sunucu/projeler.ts`: aynı anda gelen iki kelime kaydından biri kayboluyordu.
- `kazu/_cekirdek/docx-aktar.ts`: Word çıktısında kod bloğu, alıntı içi liste, altı ve üstü çizili biçim kayboluyor,
  ikinci numaralı liste birincinin numarasından sürüyordu.
- `pratik`: süresi dün dolan deneme çalışma serisini sıfırlıyordu; ikinci sekme ilerlemeyi eziyordu; "Süre doldu"
  iletisi hiç görünmüyordu; yeni sürümde eski onaylar kartı bozuyordu.
- `tespit/_veri`: "TBK m. 49" iki cümle sayılıyor, 6.26 kuralı "2019-2020 yılları" ifadesini işaretliyordu.
- `kalemcik/_cekirdek/ozet.ts`, `yazma/_bilesen/yardimci.ts`: başlıktaki özel karakter mesajı bozuyor, ağ hatası İngilizce
  görünüyordu.

### D. Ödeme ve temel

- `packages/ledger/src/engine.ts`: ters ibraz borcu varken iade edilen kredi harcanamıyordu.
- `packages/ledger/src/billing/{service,deletion-review}.ts`: çöken sürecin süresi dolmuş rezervasyonu 14 günlük
  iadeyi, ters ibrazı, hesap silme iadesini ve silinmiş kullanıcının iade onayını durduruyordu (4 yer). Bir
  aboneliğin hatası diğerlerinin kapanmasını durduruyordu.
- `server/billing/context.ts`: ilk istekte veri tabanı kapalıysa ödeme uçları yeniden başlatmaya kadar bozuk kalıyordu.
- worker-node `queue.ts`, `main.ts`: toplu alınan iş iki işçide çalışabiliyordu; işçi kimliği konteynerlerde aynıydı.

### E. Python (`services/worker-py/`)

- `anonymizer/pipeline.py`, `roles.py`: çakışmayı kaybeden tespitin dışarıda kalan parçası (ör. ön ad) açık kalıyordu.
- `anonymizer/structural.py`: noktalama işaretine bitişik TCKN ve VKN maskelenmiyordu. Motor sürümü `anon-0.5.0`.
- `core/fetcher.py`: yönlendirme hedefleri robots.txt denetlenmeden çekiliyordu.
- `core/jobs.py`: toplu alınan işte sıra bekleyen iş iki işçide birden çalışabiliyordu (worker-node ile aynı düzeltme).
- `core/main.py`: uzun kuyrukta sağlık ucu 503 veriyordu; işçi kimliği konteynerlerde çakışıyordu; kopan veri tabanı
  bağlantısı süreci sonsuz hata döngüsünde bırakıyordu.
- `core/pipeline.py`: metni değişmeyen maddenin yürürlük tarihi her çekimde ileri kayıyordu.
- `connectors/mevzuat.py`: kısmen mülga madde bütünüyle mülga sayılıyordu. `resmi_gazete.py`: karar numarası kanun
  numarası sanılıyordu.
- `docxcheck`: bozuk, şifreli ya da çok derin iç içe belgeler 500 veriyordu; DTD taraması bütün dosyaya genişledi.
- `citations/store.py`: karar kendine atıf yapabiliyordu. `core/api.py`, `docxcheck/api.py`: ASCII dışı token 500
  yerine 401.

### F. Kabuk ve görünürlük

- `(casuist)/tr/[sayfa]/page.tsx`: bilinmeyen `/tr/...` adresi 404 yerine hata veriyordu.
- `(kabuk)/_hukuki/md.ts`: girintili ilk maddeyle başlayan liste sunucuyu sonsuz döngüye sokuyordu.
- `(kabuk)/_hukuki/HukukiGovde.tsx`: ekran okuyucuda tablo numaraları yanlıştı.
- `rehberler`: yüzde işareti Türkçe yazıma göre öne alındı ("%8").
- `ortak.json`, `rehberler.json`: kullanılmayan 9 anahtar ya da blok silindi.
- `scripts/karsilama-snapshot.mjs` (orkestra): sayfada `localhost` adresi varsa durur ve eski kopyayı silmez.

### G. Altyapı ve testler

- `tests/e2e/specs/sayfalar.spec.ts`: `/lansman` testi geri sayım bittiği için 12 Aralık'tan beri düşecekti; saat testte
  sabitlendi. Düzeltilmese ilk PR'da CI kırılırdı.
- `ci.yml`: worker-py'nin PostgreSQL testleri hiç koşmuyordu; atılabilir veri tabanında koşuyor, atlanan test adımı
  kırıyor. `eval/rag/olc.ts` ölçümü CI'a eklendi. Atlanan Python testlerinin nedeni yazılıyor.
- `tests/security/http/yukleme.spec.ts`: uç 404 dönerse yükleme saldırısı testleri sessizce atlanıyordu.
- `infra/backup/backup.sh`: `init` ve `snapshots` yanlışlıkla "yedek başarısız" bildirimi gönderiyordu.
  `infra/scripts/dns-export`: token yoksa artık mesajla çıkıyor.
- `infra/docker/worker-py/Dockerfile`: modül testleri üretim imajına giriyordu. `.env.example`: yanlış S3 açıklaması.

### H. Belgeler

- `docs/ilerleme.md`: yinelenen 14 satır 6'ya indi, birleşmiş işlerin durumu düzeltildi.
- `docs/istekler`: 45 isteğe kanıtlı durum notu (18 kapandı, 21 kısmen, 6 açık); özet `docs/istekler/README.md`.
- `docs/sahiplik.md`, sekiz ADR'ye tarihli not, ADR dizini, `docs/kararlar.md`, runbook'lar, kaynak belgeleri ve KVKK
  envanteri kodla uyumlu hâle getirildi. Karar metinleri değişmedi.

### Denetim sonrası düzeltmeler (22 Aralık 2026, `duzeltme/veri-kaybi-ve-2fa`)

- A1: editör ve yönetici hesabında 2FA açma, kapatma, yedek kod ve passkey ekleme, silme, hesapta kurulu etkenleri
  gösteren oturum ister (`server/auth/step-up.ts`, `auth.ts`). Posta koduyla açılan oturum artık 403 alır.
- C1: `/kazu` yeni çalışma, kayıtlı taslağı yalnız onayla değiştirir. C2: kesintisiz yazarken ve sayfadan çıkarken de
  kaydeder; kayıt olmazsa uyarır (`kazu/_cekirdek/kayitci.ts`, `tests/e2e/specs/kazu.spec.ts`).
- C3: Kalemcik'te işlemler ekrandaki projeye gider, geç gelen yanıt yok sayılır.
- CI'ın güvenlik işini kıran iki yeni kayıt kapandı: `better-auth` 1.7.31 (GHSA-q747-mqgr-4gh7), `pypdf` 7.4.2
  (CVE-2026-150312).

## 5. Tarık'ın kararını bekleyenler

Tablolar özettir. Ajan raporlarının tamamı [docs/denetim/2026-12-22](docs/denetim/2026-12-22/) altındadır.

### O. Orkestra

| # | Önem | Konu | Öneri |
|---|---|---|---|
| O1 | yüksek | Canlı `kazuist.com/lansman` geri sayımı 12 Aralık'ta doldu ve "Kazuist yayında" yazıyor; ürün yayında değil. Canlı ana sayfa ayrıca `noindex` ve `http://localhost:3000` canonical ile çıkıyor (F ajanı buldu, canlıda doğrulandı) | Yeni tarih ya da tarihsiz metin ve dizine açılma kararı; sonra kopyayı `APP_URL=https://kazuist.com`, `KAZUIST_ENV=production` ile üretip yeniden dağıtım. PR #132 aynı kopyayı yeniden üretiyor; önce o birleşmeli |
| O2 | düşük | `transformers` CVE-2026-145808 tarama istisnası (`tests/security/tarama/tarama.sh`). Yalnız `transformers serve` komutunu etkiler, hiçbir imaja kurulmaz; `gliner` 5.23 altını istediği için yükseltilemiyor | İstisnayı onaylayın; `gliner` izin verince kaldırılır |
| O3 | orta | Geçici sitede olmayan her adres (`/kvkk`, `/tr/...`, `/robots.txt` sonu) 200 ile karşılama sayfasını döndürüyor; canlıda künye ve aydınlatma sayfası yok | 404 durum kodu, gerçek `robots.txt`, künye sayfası. Eski Casuist adreslerinin dizinini etkilediği için sorulur |

### A. Kimlik

Tam liste ve okunmayan yerler: [a-kimlik.md](docs/denetim/2026-12-22/a-kimlik.md)

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| A1 | orta | `docs/runbook/ilk-kurulum.md` | Personelin iki etkeni artık korunuyor (düzeltildi, bölüm 4). Açık kalan: passkey ya da doğrulama uygulamasını kaybeden personel için kurtarma yolu yok; hiçbir etkeni kurulu olmayan personel hesabını posta kutusunu ele geçiren kurabilir | Kurtarma yolu kararı; rol, iki etken kurulduktan sonra verilsin |
| A2 | orta | `ara/_sunucu/ozet.ts:227` | E-posta doğrulama ekranı yok; parolayla kaydolan kişi doğrulanamıyor, promosyon almıyor | `/hesap` altında doğrulama adımı |
| A3 | orta | `server/auth/account.ts:181` | Veri indirme eksik: KVKK başvuruları, kitaplık, yazma projeleri, sipariş, cüzdan ve başkaları yok | Kapsam kararı, modül başına dışa aktarma |
| A4 | orta | `server/auth/takedown.ts:158` | Art arda iki "onay" geçici gizlemeyi kalıcı kaldırmaya çeviriyor | İstekte beklenen durum alanı (sözleşme) |
| A5 | orta | `server/auth/mailer.ts:50`, worker `notify/transports.ts:23` | SMTP zaman aşımı yok; istek 2 ila 10 dakika asılı kalabilir | Bağlantı 10 sn, soket 60 sn |
| A6 | orta | `ledger/src/billing/service.ts` `onAccountDeletion` | Hesap silmede fesih teyidi üretilmiyor | Hukuki gerek olup olmadığı |
| A7 | orta | worker `notify/dispatch.ts:274` | Worker'da `MAIL_SMTP_URL` boşsa zorunlu bildirimler sessizce atlanıyor | Açılış uyarısı, bu türlerde iş hatası |
| A8 | orta, olası | `server/auth/takedown.ts:241` | Yeniden maskeleme metni değiştirmese de kayıt açılabilir | Metnin değiştiği denetlensin |
| A9 | orta | `server/auth/kvkk.ts` | Hesapsız başvuruda kod yeniden gönderilemiyor; doğrulanmayan satırlar şifreli kimlik numarasıyla kalıyor | Yeniden gönderme ve temizlik işi |
| A10 | düşük | `server/auth/edu.ts:184` | `expireEduVerifications` hiç çalışmıyor; öğrenci rolü düşmüyor | Zamanlanmış iş |
| A11 | düşük | çeşitli | 72 saat uyarısı yok; bağlanmamış yönetim uçları 503; `feature_flags` okunmuyor; `recordConsent` sürümü denetlemiyor; `searchUsers` N+1; Valkey kesintisinde 500; `edu.tr` yorumu koda aykırı; kullanılmayan `roleDescriptions`, `GUEST_MAX_ATTEMPTS` | Toplu bakım işi |

### B. Arama ve YZ

Tam liste ve okunmayan yerler: [b-arama-yz.md](docs/denetim/2026-12-22/b-arama-yz.md)

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| B1 | orta | `casuist/src/answer/negation.ts` | Alıntıdan sonra gelen olumsuz fiil başka bir fiille olumlu yazılırsa ("işlenemez" yerine "serbesttir") denetim yakalamaz; aynı fiilin çevrilmesi düzeltildi | Eş anlam denetimi kural katmanında yapılamaz; ikinci model denetimi seçeneği |
| B2 | orta | `ara/page.tsx:322` | Sayfa, `/v1/search`'teki dakikada 60 sınırına girmeden aynı aramayı yapıyor | Aynı sınır sayfaya |
| B3 | orta | `casuist/src/answer/validator.ts` | Üç cümle sınırı satır sayıyor; tek satıra beş cümle sığıyor. Birimsiz yazılı sayı ve "binde beş" denetlenmiyor | Cümle saymak |
| B4 | orta | `casuist/src/{sql,memory,decisions}.ts` | AYM "B. No" ve "E. 2013/19-199" gibi yaygın numara biçimleri kimlik eşleşmesine girmiyor | Biçimleri eklemek |
| B5 | orta | `casuist/src/sql.ts:48,261,300` | Aramada sorgu süre sınırı yok, bütün metin çekiliyor; dar süzgeçte vektör kolu boş kalabilir (olası) | Derlem yüklenince ölçmek |
| B6 | orta, platform kipi | `ozet.ts:232`, `ai-gateway/src/budget.ts` | Günlük hak ve harcama tavanı önce okunup sonra artırılıyor; eşzamanlı istek aşabilir | Önce artır, sonra karşılaştır |
| B7 | orta, platform kipi | `ai-gateway/src/gateway.ts:196,385` | Bağlantı hatasında yedek sağlayıcıya geçilmiyor (plan 8.7/3); Gemini aktarması hep 403 | Kip açılmadan önce |
| B8 | düşük | çeşitli | Mahkeme süzgeci büyük harfe duyarlı (olası); "Sayfa 9 / 3"; Valkey yoksa hız sınırı sessizce belleğe düşüyor; `kayitAgi` sınırsız; dışa aktarma 2000'de sessizce kesiliyor | Toplu bakım |
| B9 | düşük | çeşitli | Kullanılmayan kod: `browserCallSupport`, `kampus_ozet` rotası, `content` alanı, 42P01 yedeği, `ara.sonuc.durumEtiket` | Silme onayı |

### C. Yazma ve öğrenme

Tam liste ve okunmayan yerler: [c-yazma-ogrenme.md](docs/denetim/2026-12-22/c-yazma-ogrenme.md)

C1 ile C3 düzeltildi (bölüm 4). İki sekmede açık `/kazu` hâlâ birbirinin kaydını ezebilir.

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| C4 | yüksek | PR #132 | Dal, canlı sitenin durağan kopyasını (`infra/karsilama/site`, 128 dosya) siliyor; CI bunu denetlemiyor. Ayrıca alt başlık altındaki bölüm boş, silinmiş Özet "tamam" görünüyor; biçimli ya da numaralı başlık tanınmıyor | Birleşmeden önce kopya geri alınmalı, kayıt kodu main'dekiyle uyumlu hâle getirilmeli |
| C5 | orta | `yazma/_bilesen/KisaltmaAraci.tsx:56` | 200.000 karakterden sonrası sessizce kesiliyor, dipnot okunmuyor | Uyarı göstermek |
| C6 | orta | `yazma/_sunucu/dergiler.ts:22` | Onay süzgeci 50 sınırından sonra çalışıyor; onaylı dergi listeden düşebilir | Süzgeci sorguya almak |
| C7 | orta | `SablonAtolyesi.tsx:106`, `docx-uret.ts:268` | Çıkarma sürerken tür değişirse kayıt ayrışıyor; tez şablonu hep "en çok 250 kelime" yazıyor | Türü sonuçtan almak, sayıyı kuraldan okumak |
| C8 | orta | `pratik/_bilesen/DenemeEkrani.tsx` | Kart havuzu değişince süren deneme sessizce siliniyor; Sonraki ve Önceki düğmeleri odağı taşımıyor | Kimliklerden yeniden kurmak, odak yönetimi |
| C9 | orta | `content/desteler/dogrula.ts` | CI'da çalışmıyor; değişen kanun maddesi kartı yayından indirmiyor | Haftalık iş |
| C10 | orta | `Kalemcik.tsx`, `projeler.ts:127`, `content/kalemcik.yaml` | İstek hatasında sonsuz yükleniyor; 14 günden eski kayıtta sessiz gün yanlış; "Bugün 0 kelimeyle" çıkabiliyor | Toplu düzeltme |
| C11 | orta | `eval/rules` | Doğruluk ölçütü karşılanmadı: 10 kılavuzdan 5'i var, canlı model ölçümü yok | Kılavuz ve ölçüm |
| C12 | düşük | çeşitli | Gizli `/kalemcik` yoluna bildirim (olası); "11/A" maddesi kaynak desenine uymuyor; `medeni-hukuk.006` yazım hatası ("koşulların biridir"); bağlantı ve yatay çizgi Word'e aktarılmıyor; üç kullanılmayan yardımcı | Toplu bakım |

### D. Ödeme ve temel (ödeme kapalı; D1 ile D5 satış açılmadan kapanmalı)

Tam liste ve okunmayan yerler: [d-odeme-temel.md](docs/denetim/2026-12-22/d-odeme-temel.md)

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| D1 | yüksek | `server/billing/handlers.ts:218` | İncelemedeki ya da bekleyen ödemeye "ücret alınmadı" deniyor; kullanıcı ikinci kez ödeyebilir | Sözleşmeye `kontrol` durumu |
| D2 | yüksek | `ledger/src/billing/pg-store.ts:824` | Mutabakat farkı ve ödeme uyuşmazlığı uyarıları yalnız denetim kaydına yazılıyor, kimse haber almıyor | Yönetim ekranı ya da e-posta |
| D3 | yüksek | `ledger/src/billing/service.ts:420` | Süreç `odendi` ile ödeme satırı arasında ölürse ödeme ve fatura hiç oluşmuyor | Tek işlem ya da tamamlama işi |
| D4 | yüksek | `service.ts:1251` | iyzico iadesi başarılı olup süreç ölürse 30 gün sonra kredi de geri geliyor | Günlük eşleştirme işi |
| D5 | orta | `packages/db/src/schema/billing.ts` | Beş eksik dizin (`reservations.wallet_id`, `orders.provider_payment_id`, `payments.order_id`, `refund_requests.user_id`, `invoices.user_id`) | Tek migration |
| D6 | orta | `ledger/src/pg.ts` | Her işlem cüzdanın bütün geçmişini okuyup yeniden yazıyor | Yalnız değişeni yazmak |
| D7 | orta | `service.ts:460,1487`, worker `billing/deps.ts:33` | Başka gün sonuçlanan iade sahte fark üretiyor; günlük adım hataları loglanmıyor; işçinin kapalı kaldığı gün tamamlanmıyor | Sonuç tarihi alanı, log, tamamlama |
| D8 | orta | `(odeme)/odeme/checkout-step.tsx:29` | Başarısız siparişten sonra aynı sayfadan yeniden deneme hep 409 | Yeni anahtar |
| D9 | orta | `ledger/src/billing/coupons.ts` | Kupon üreten kod yok; `indirim` girdisi `INDIRIM` kuponuyla eşleşmiyor; yüzde 100 kupon 0 kuruş gönderiyor | Satış öncesi karar |
| D10 | orta | `auth/context.ts` | Ödeme kapalıyken kaydolanlara 50 kredi hediyesi verilmiyor, sonradan verme yolu yok | Verilip verilmeyeceği |
| D11 | orta | `contracts/openapi.yaml`, `service.ts:1582` | Yazılı olmayan 409, 429, 503 yanıtları; `dailyFreeRemaining` hep 0 | Sözleşme turu |
| D12 | düşük | çeşitli | `idempotency_keys` ve `webhook_events` temizlenmiyor; `LedgerError` 500 veriyor; `seed.ts` yinelenemiyor; iki migration betiği aynı işi yapıyor; durum alanlarında CHECK yok | Toplu bakım |
| D13 | düşük | `packages/db`, `contracts` | Kullanılmayan tablolar: `live_cache`, `eval_runs`, `provider_costs`, `institution_profiles`, `norm_refs`; Kampüs şeması ve iş türleri (ADR-0031) | Silme migration'ı onayı |

### E. Python

Tam liste ve okunmayan yerler: [e-python.md](docs/denetim/2026-12-22/e-python.md)

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| E1 | yüksek (veri yüklenmeden önce) | `anonymizer/__init__.py`, `store.py:44` | Motor sürümü değişince eski kayıtlar yeniden maskelenmiyor; plan 6.4/7 vaat ediyor. Üretimde kayıt olmadığı için bugün etkisi yok | Sürüm taraması ve fark raporu |
| E2 | orta | `core/scheduler.py:123` | "Bir kez" denen geriye dönük taramalar, biten işler 14 günde silindiği için yineleniyor; mahkeme sitelerine gereksiz yük | Kalıcı işaret tablosu (mimar, ADR) |
| E3 | orta | `core/runtime.py:96` | Resmî Gazete'den gelen iş kanun başlığını "NNNN sayılı Kanun" ile eziyor; tür ve tertip varsayılıyor. Temel kanunları ilk kez yükleyen yok | Doğrulanmış kanun kütüğü |
| E4 | orta | `core/main.py:101` | `citations.extract` işleyicisi ve `nlp/reconcile.py` zamanlaması yok, ama sağlayıcı anahtarı kapsayıcıya veriliyor | Bağlamak ya da anahtarı çıkarmak |
| E5 | orta | `core/sources.py` | CAPTCHA sonrası "işletmen açana dek dur" kararı yeniden başlatmada siliniyor | Kalıcı kayıt |
| E6 | orta | `anonymizer` | Kural katmanı şunları yakalamıyor: yalnız ilk ad, tireli soyadı, tümü büyük harf adres, yalnız yıl, boşluklu TCKN | NER ile ölçüp karar vermek |
| E7 | orta | `core/main.py` | Kapanışta alınmış işlerin kalanı da çalışıyor; 30 sn yetmeyebilir (worker-node'da da) | Kalanı kuyruğa bırakmak |
| E8 | düşük | `core/robots.py:65` | robots.txt 429 dönünce "kısıt yok" sayılıyor | "Bilinmiyor" saymak |
| E9 | düşük | `core/pipeline.py` | `PgRepository` esas ve karar numarasıyla tekilleştirmiyor, bellek sürümü yapıyor; testler yanlış güven veriyor | Aynı kural |
| E10 | düşük | çeşitli | `KAZUIST_ENV` boşsa geliştirme sayılıyor; haftalık listeler gece penceresi dışında; `rg_daily` günü UTC; Rekabet yalnız tek liste sayfası; `kvkk.py:70` ve `eurlex.py:29` metin sınırı (olası) | Kaynak açılmadan önce |
| E11 | düşük | çeşitli | Kullanılmayan kod: `S3ObjectStore`, `presidio_bridge.py`, `rules_summary`, `normalize_span`, `title_page`, `is_publishable`, `robots_hosts`, `all_hosts` | Silme onayı |
| E12 | düşük | `eval/anon` | Ölçüm kümeleri küçük ve kısmen kuralı yazan tarafça üretildi; `anon-0.5.0` raporu yok | Yeni küme ve ölçüm |

### F. Kabuk ve görünürlük

Tam liste ve okunmayan yerler: [f-kabuk.md](docs/denetim/2026-12-22/f-kabuk.md)

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| F1 | yüksek | `app/page.tsx`, `_karsilama/karsilama.css:26` | Karşılama sahnesi menüyü ve alt bilgiyi örtüyor: künye ve hukuki bağlantılar görünmüyor, klavye odağı görünmeyen bağlantılara gidiyor; tam uygulama açılınca hiçbir modül ana sayfadan bulunamaz | Sahneye görünür bağlantılar ya da yayında eski ana sayfa |
| F2 | yüksek | `public/karsilama/*` | Görseller Midjourney çıktısı (DEVIR.md); ADR-0034 seçenek B "ürüne YZ çıktısı girmez" diyor | Yeni ADR ya da görselleri değiştirmek |
| F3 | orta | `plan.md` 13.1, `ortak.json` `anasayfa`, `kabuk.css:221-364`, `llms.txt:9` | Plan ve bu üç yer hâlâ arama kutulu ana sayfayı anlatıyor | F1 kararına göre geri getirmek ya da temizlemek |
| F4 | orta | `_karsilama/sahne.ts:438`, `karsilama.css:32` | Sahnede iki parmakla ve Ctrl+tekerlekle yakınlaştırma engelleniyor (WCAG 1.4.4) | `touch-action: pinch-zoom`, `ctrlKey` istisnası |
| F5 | orta | `sahne.ts:175` | "Hareketi azalt" açıkken bulutlar yavaşlıyor ama durmuyor; durdurma düğmesi yok (WCAG 2.2.2) | Tasarım kararı |
| F6 | orta | `yazma.json:79` | "Dosyanız sunucuda saklanmaz; yalnız belleğinizde okunur" yanlış; dosya sunucuya gidip orada bellekte okunuyor | "yalnız bellekte okunur" |
| F7 | düşük | çeşitli | Paylaşım kartında gizli olan "Atıf ağı"; robots'ta var olmayan `/yonetim`; `global-error` stil yüklemiyor; "Dört görünüm" yazıp beş listeleyen rehber; temizle düğmesinde odak kaybı; hukuki metinler her istekte diskten okunuyor; 120 Hz ekranda sahne iki kat hızlı (olası) | Toplu bakım |
| F8 | düşük | çeşitli | Kullanılmayan: `IletisimKutusu`, `token()`, `lowerTr`, `contrastRatio`, `fiyatTablosuSurumu`, iki belirteç; `ara`, `pratik`, `yazma` sözlüklerinde 5 anahtar | Silme onayı |

### G. Altyapı ve testler

Tam liste ve okunmayan yerler: [g-altyapi-testler.md](docs/denetim/2026-12-22/g-altyapi-testler.md)

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| G1 | orta | `infra/backup/backup.sh:95` | Yarıda ölen yedek restic kilidi bırakır; sonraki yedekler düşebilir (restic kaynağından okundu, denenmedi) | Başta `unlock`; gerçek restic ile denenmeli |
| G2 | orta, olası | `infra/maintenance/traefik-dynamic.yml:15` | Uygulamanın bilerek döndüğü JSON 503'ler HTML bakım sayfasına dönüşür | 503'ü ya da `/api` yolunu ayırmak |
| G3 | orta | `infra/karsilama/Dockerfile` | Canlı sitenin imajı CI'da derlenmiyor, sürümü sabit değil, root çalışıyor | CI'da derleyip başlıkları denetlemek, `nginx-unprivileged` |
| G4 | orta | `ci.yml` | `ner-runtime` ekstrası CI'da kurulmuyor: 5 test atlanıyor, bu paketlerin lisansı denetlenmiyor | Ekstrayı kurmak |
| G5 | orta | `docxcheck` testleri, `eval/anon/test_export_ner.py` | LibreOffice ve torch isteyen testler CI'da hiç koşmuyor (plan 10.5/8) | Haftalık iş ya da elle kapı |
| G6 | düşük | `ci.yml` | Taban imajlar ve eylemler özetle sabit değil; main'de sıradaki koşu iptal olabilir (olası); kullanılmayan SeaweedFS başlatılıyor | Toplu bakım |
| G7 | düşük | `tests`, `eval` | TypeScript dosyaları tip denetiminden geçmiyor; ürün satırı yoksa IDOR testinin bir bölümü sessizce atlanıyor | tsconfig, zorunlu satır |

### H. Belgeler

Tam liste ve okunmayan yerler: [h-belgeler.md](docs/denetim/2026-12-22/h-belgeler.md)

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| H1 | yüksek | Cloudflare DNS | `kazuist.com` yanıtı Cloudflare vekilinden geliyor; ADR-0004 ve `docs/kvkk/aktarim.md:44` "DNS only" diyor | dash.cloudflare.com, kazuist.com, DNS, Records: Proxy status kapatılsın ya da ADR ve aktarım tablosu güncellensin |
| H2 | yüksek | `content/hukuki/tr/{kosullar.md:54,aydinlatma.md:38,yapay-zeka.md:43}` | Metinler platform YZ hakkını anlatıyor; karar yalnız BYOK | "Yapay zekâ işlemleri ilk yayında yalnız kendi OpenRouter anahtarınızla (BYOK) çalışır. Günlük ücretsiz hak ve platform kredisi henüz açılmamıştır." |
| H3 | yüksek | `content/hukuki/tr/{kosullar.md:33,cerezler.md:43}` | Canlıdaki `/kazu` ve tarayıcıda tuttuğu taslak (`kazu.taslak.v1`) metinlerde yok | Çerez tablosuna satır, koşullara "yazım masası (/kazu)" |
| H4 | orta | ADR-0033, 0038, 0039 | "Önerildi" durumundalar ama uygulandılar | Onay |
| H5 | orta | `plan.md` | Eski ifadeler: Türkiye'de sunucu (85, 368, 398), ikinci VPS (321, 397, 884, 905), staging (389, 899, 1053 ve başkaları), özel depo (99, 878), Kampüs (212, 613, 767, 793, 860, 1373), ana sayfa (13.1), olmayan dosyalar (707, 1043, 1092) | Tek seferde güncelleme izni |
| H6 | orta | kök dizin | Herkese açık depoda `README.md`, `NOTICE`, `CONTRIBUTING.md`, `SECURITY.md` yok | Yazılsın |
| H7 | orta | `hesap.json:491` | Kayıt rızası 18 yaş koşulunu söylemiyor | Hukuki metin kararı |
| H8 | orta | `docs/protokol/*.md:17` | Yazılar kredi "satılmaktadır" diyor; satış kapalı | "isteğe bağlı kredi satışı henüz açılmamıştır" |
| H9 | düşük | `docs/tasarim/ekran` (36 MB), `rehberler/_kanit` (17 MB), `pratik/_kanit` (8 MB), `eval/rules/ekran` (6 MB), `atif-agi/_kanit` (3,8 MB) | Kanıt görselleri depoda duruyor (12 Kasım T11 kararı) | Silme ya da taşıma onayı |
| H10 | düşük | `.claude/agents/{mimar,altyapi,kalite-guvenlik,seo}.md` | MinIO ve staging ifadeleri eski | Düzeltme izni |

## 6. Denetimin sınırları

Bakılmayan ya da yalnız kod okumasıyla denetlenen yerler:

- Gerçek SMTP, iyzico, YZ modeli ve canlı resmî kaynaklarla hiçbir akış çalıştırılmadı.
- Docker bu makinede yok: uygulama imajları, yeni PostgreSQL adımı ve Playwright takımları yalnız CI'da koşar.
  `infra/karsilama` imajı CI'da da derlenmiyor (G3); yeni başlıkları yalnız yerel nginx ile ölçüldü.
- Tarayıcıda 9 sayfa 375, 768 ve 1440 pikselde açıldı: axe 0 ihlal, yatay taşma yok. Açılmayanlar: `/ara` sonuç kartı
  (veri tabanı ister), deneme sınavı ve sonucu (onaylı kart yok). Word çıktısı yalnız birim testiyle denetlendi.
- Yedek ve bakım betikleri gerçek restic ve Traefik ile denenmedi (G1, G2).
- Tam okunmayanlar: `/tr` sayfalarının ve rehberlerin düz metni, dört hukuki metin (iade ve kredi, ön bilgilendirme,
  mesafeli satış, abonelik), protokol yazılarının çoğu, `0001_init.sql` gövdeleri, üretilmiş `api.ts`, modül stil
  dosyaları, `eval` kayıtları.
- Durum notu eklenmeyen yaklaşık 57 istek belgesi kodla yeniden karşılaştırılmadı.
