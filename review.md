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
| B. Arama ve YZ | `packages/{casuist,ai-gateway}`, web `ara`, `kaydettiklerim`, `atif-agi`, ilgili `api/v1`, `eval/{rag,embed,citations}` | bekliyor |
| C. Yazma ve öğrenme | web `yazma`, `kalemcik`, `kazu`, `tespit`, `pratik`, ilgili `api/v1`, worker-node `kalemcik`, `eval/rules`, `content/desteler` | bekliyor |
| D. Ödeme ve temel | `packages/{ledger,contracts,db,log}`, `server/billing`, `(odeme)`, ilgili `api/v1`, worker-node kökü ve `billing` | bekliyor |
| E. Python | `services/worker-py`, `eval/anon` | bitti: 14 düzeltme |
| F. Kabuk ve görünürlük | `packages/{ui,i18n}`, web `(kabuk)`, `(casuist)`, `(seo)`, `_karsilama`, `lansman`, `rehberler`, kök uygulama dosyaları, `public` | bekliyor |
| G. Altyapı ve testler | `infra`, `.github`, `scripts`, `tests`, kök yapılandırma, `.env.example`, Dockerfile'lar | bekliyor |
| H. Belgeler | `plan.md`, `docs`, `content/hukuki`, `CLAUDE.md`, `.claude/agents` ile kodun karşılaştırılması | bekliyor |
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

## 5. Tarık'ın kararını bekleyenler

### O. Orkestra

| # | Önem | Konu | Öneri |
|---|---|---|---|
| O1 | yüksek | Canlı `kazuist.com/lansman` geri sayımı 12 Aralık'ta doldu ve "Kazuist yayında" yazıyor; ürün yayında değil | Yeni tarih ya da tarihsiz bir metin; sonra kopyayı üretip yeniden dağıtım |
| O2 | düşük | `transformers` CVE-2026-145808 tarama istisnası (`tests/security/tarama/tarama.sh`). Yalnız `transformers serve` komutunu etkiler, hiçbir imaja kurulmaz; `gliner` 5.23 altını istediği için yükseltilemiyor | İstisnayı onaylayın; `gliner` izin verince kaldırılır |
| O3 | orta | Geçici sitede olmayan her adres (`/kvkk`, `/tr/...`) 200 ile karşılama sayfasını döndürüyor | 404 durum koduyla aynı sayfa. Eski Casuist adreslerinin dizinini etkilediği için sorulur |

### A. Kimlik

| # | Önem | Yer | Konu | Öneri |
|---|---|---|---|---|
| A1 | yüksek | `server/auth/auth.ts:183` | Parolasız yönetici hesabında yalnız e-posta koduyla açılan oturum 2FA'yı kapatıp yenisini kurabiliyor (denendi); posta kutusunu ele geçiren, plan 5.6/2 koşullarını kendisi kurabilir | Personel için 2FA ve passkey değişikliği taze ikinci adım istesin; kurtarma yolu belirlensin |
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

### E. Python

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

## 6. Denetimin sınırları

Denetim sonunda doldurulur.
