# E. Python: denetim ajanının raporu

Ajanın 22 Aralık 2026 tarihli son mesajı; yalnız başlık düzeyi ve yerel yollar değişti. Maddeler `review.md` bölüm 5'te özetlenir; numaralar
orada farklı olabilir. Orkestra raporu tek tek doğrulamadı.

### Paket E raporu: services/worker-py ve eval/anon

**Durum**
- Test takımı (`uv run --frozen pytest -q`), PostgreSQL 18 ile: 607 geçti, 11 atlandı. Veri tabanısız: 600 geçti, 18 atlandı. Başlangıçta (veri tabanısız) 567 geçti, 17 atlandı.
- Atlananlar: presidio, iki NER modeli, üç gömme modeli, numpy isteyen 5 test. Bu makinede hiçbir gerçek model çalışmadı.
- `pnpm check:text` temiz.
- `eval/anon` altında değişiklik yok. `packages/db` ve kilit dosyalarında farkım yok. Commit ve kurulum yapmadım.
- Geçici PostgreSQL kümesini durdurdum, dosyalarını sildim.
- Ruff CI'da çalışmıyor. HEAD'de dokunduğum dosyalarda 427 bulgu vardı, şimdi 439. Artış `List`/`Optional` yazımı ve bir gereksiz `noqa`; düzeltmedim.

### 1. Düzeltilenler
Yollar `services/worker-py/` altındadır. 1-13'ün her birinde test, düzeltmeden önce kırıldı.

1. **`anonymizer/pipeline.py:177, 255`, `roles.py:244` (sızıntı):** Çakışmayı kaybeden tespitin dışarıda kalan parçası açık kalıyor, kayıt yine yayımlanabiliyordu ("Nur Selin Akbulut" içinde "Nur"; ad sentetik). Artık kalan parça da kendi puanıyla maskeleniyor; puan zayıfsa kayıt editör kuyruğuna gidiyor.
2. **`anonymizer/structural.py:17, 20` (sızıntı):** Noktalama işaretine bitişik geçerli TCKN/VKN ("Kimlik No.…", "…-Ad", "…/ANKARA") maskelenmiyordu.
3. **`anonymizer/__init__.py:7`:** 1 ve 2 nedeniyle `ENGINE_VERSION` anon-0.4.0'dan **anon-0.5.0**'a çıktı (sonucu: bölüm 2, madde 1). Kural katmanı ölçümü sentetik ve zor kümede öncesiyle aynı. NER'li etki ölçülmedi.
4. **`core/fetcher.py:122-170`:** Yönlendirme hedefi robots.txt'ye bakılmadan çekiliyordu. Artık her adım denetleniyor.
5. **`core/jobs.py:406-414`:** Toplu alınan işlerde sıra bekleyen işin kilidi düşüp başka işçiye geçebiliyor, iş iki kez çalışabiliyordu. Artık 2. ve sonraki işlerde önce kilit yenileniyor; kilit kaybedildiyse iş atlanıyor.
   **`packages/db/src/jobs.ts` ile uyum:**
   - Hiçbir SQL sabiti değişmedi. Yenileme, `heartbeatJobSql`'in mevcut kopyası `HEARTBEAT_JOB_SQL` ile yapılıyor. İki tarafın SQL'ini karşılaştıran test geçiyor.
   - Davranış `apps/worker-node/src/queue.ts` ile aynı: `i > 0` koşulu, `start` adımı, dönüş sayısına atlananların da girmesi.
   - `queue.ts` değişikliği başka ajanın henüz commit edilmemiş işi. **İkisi birlikte girmeli.**
6. **`core/main.py`, üç düzeltme:**
   - `:138` Uzun kuyruk boşaltılırken sağlık ucu 503 veriyordu.
   - `:39, 190` İşçi kimliği yalnız PID'di ve konteynerlerde çakışıyordu; rastgele ek geldi.
   - `:154-155` Kapanan veri tabanı bağlantısıyla döngü sonsuza dek "round failed" yazıyordu; artık süreç çıkıyor. Gerçek PostgreSQL'de bağlantı kesilerek de doğrulandı.
7. **`core/pipeline.py:78, 115-116`:** Metni değişmeyen maddenin `valid_from` tarihi her çekimde ileri kayıyor, `record_versions` ile çelişiyordu. Bellekte ve gerçek PostgreSQL'de kanıtlandı. CI yalnız bellek testini koşar.
8. **`connectors/mevzuat.py:43, 157`:** Kısmen mülga ya da yeniden düzenlenmiş madde "yürürlükten kalktı" sayılıyordu. Başlıktan önceki mülga ek/geçici madde ise kaçıyordu.
9. **`connectors/resmi_gazete.py:35`:** "K: 2026/150 Sayılı" ifadesinden 150 sayılı kanun üretilip boş yere mevzuat işi açılıyordu.
10. **`core/api.py:25`, `docxcheck/api.py:38`:** ASCII dışı token başlığı 500 veriyordu, artık 401.
11. **`docxcheck/safe_zip.py:69, 79`:** Bozuk, şifreli ya da bilinmeyen kodlamalı dosya 500 veriyordu, artık tanımlı hata dönüyor. DOCTYPE/ENTITY taraması dosyanın tamamına ve UTF-16'ya genişledi.
12. **`docxcheck/reader.py:235, 300`:** 3000 iç içe içerik denetimi 500 veriyordu, artık `bad_xml`.
13. **`citations/store.py:113-127`:** Kararın kendine atfını dışlama çalışmıyordu (kasım denetimi madde 7'nin yarısı).
14. Davranış testi olmayan iki küçük düzeltme: `citations/doctrine.py:47` yinelenen "krs"; `core/discovery.py:36` UUID deseninde `$` yerine `\Z`.

### 2. Karar bekleyenler

**Yüksek**
1. **`anonymizer/__init__.py:3-7`, `anonymizer/store.py:44-50`: sürüm değişince eski kayıtlar yeniden işlenmiyor.**
   - Docstring ve plan (6.4/7, Ek E) bunu vaat ediyor, ama eski sürümlü kayıtları kuyruğa alan kod ve fark raporu yok. Yayımlanmış kayıtlar 1. ve 2. maddedeki sızıntıları taşıyor olabilir.
   - Editör onayı sürüme bağlı. Onayla yayımlanmış bir kayıt 0.5.0 ile yeniden işlenirse `masked_text` boşalır, yeniden onaylanana dek yayından kalkar.
   - Öneri: `approvals.py` benzeri bir tarama ve fark raporu. Canlı çalıştırma Tarık'ın açık onayını ister.

**Orta**

2. **`core/scheduler.py:123-137, 212`: "bir kez" denen işler tekrarlanıyor.** Tekilleştirme `jobs` satırlarına dayanıyor, ama biten satırlar 14 günde siliniyor. Yargıtay/Danıştay geriye dönük taramaları yaklaşık 14 günde bir, EUR-Lex aylık işleri ayda 2-3 kez yeniden açılır; mahkeme sitelerine gereksiz yük biner. `packages/db/src/jobs.ts:33-34`'teki "her pencereden uzun" varsayımı bu işler için yanlış. Öneri: kalıcı işaret tablosu ya da `sched:` anahtarlarını silmeden muaf tutmak (mimar, ADR).
3. **`core/runtime.py:96-100`: kanun adı ve varsayılanlar.** Resmî Gazete'den tetiklenen iş ad, tür ve tertip taşımıyor. Kanunun ve maddelerinin başlığı "`<no>` sayılı Kanun" ile eziliyor (denemeyle kanıtlı). `tur=1, tertip=5` varsayımı yanlış kanunu çekebilir (olası). Temel kanunları ilk kez yükleyen üretici de yok. Öneri: doğrulanmış kanun kütüğü ya da mevcut kaydın bilgisini okumak.
4. **`core/main.py:101 ve sonrası`: `citations.extract` için işleyici ve üretici yok**, yine de compose ilgili ayarı ve sağlayıcı anahtarını worker-py'ye veriyor. `nlp/reconcile.py` de hiçbir yerde zamanlanmamış. Öneri: bağlamak ya da anahtarı konteynerden çıkarmak.
5. **`core/sources.py`: CAPTCHA/devre kesici durdurması yalnız bellekte.** Yeniden başlatma, "işletmen açana dek dur" kararını siler. Öneri: kalıcı kayıt.
6. **`.github/workflows/ci.yml:56`: worker-py'nin PostgreSQL testleri CI'da hiç koşmuyor**; pytest veri tabanı değişkeni olmadan çalışıyor. Öneri: `KAZUIST_TEST_DATABASE_URL` ve `KAZUIST_IT_DATABASE_URL` veren bir adım.
7. **`core/main.py`: SIGTERM'de alınmış toplu işin kalanı (en çok 5) yine çalışıyor.** 30 saniyelik durma süresi yetmeyebilir. 60 saniyeyi aşan tek iş sağlık ucunu yine düşürür. Aynı desen worker-node'da da var.
8. **Kural katmanında kalan anonimleştirme boşlukları.** NER'in bunları yakalayıp yakalamadığı ölçülmedi:
   - sonradan yalnız ilk adla anılan kişi
   - baş harfli ve tireli soyadı
   - tümü büyük harf adres
   - yalnız yılla verilen doğum tarihi
   - boşluklu TCKN
   - 26'dan fazla çocukta etiketin harf dışına çıkması

**Düşük**

9. `core/robots.py:65, 83-88`: robots.txt 401/403/429 dönünce "kısıt yok" sayılıyor. Belge 4xx için böyle diyor; 429'un "bilinmiyor" sayılmasını öneririm.
10. Haftalık listeler tüm sayfaları geziyor. Belge işleri plan 6.2/3'ün istediği gece penceresi dışında da çalışıyor. Durdurulmuş kaynağın işleri deneme hakkını tüketip ölüyor.
11. `KAZUIST_ENV` boşsa "development" sayılıp onay ve NER zorunluluğu kalkıyor (üretim değeri veriyor). Öneri: üretim imajında değer yoksa başlamamak.
12. Adres denetimi ile bağlantı arasında DNS değişimi penceresi var (izin listesi riski azaltıyor).
13. Yavaş çekimler sırasında veri tabanı işlemi açık kalıyor. `rg_daily` varsayılan günü UTC. Resmî Gazete ham belgesi `sources_raw`'a yazılmıyor. Aynı gün ikinci metin değişikliği sürüm zincirine girmiyor.
14. `PgRepository`, `InMemoryRepository`'nin esas/karar numarasıyla yaptığı tekilleştirmeyi yapmıyor (plan 6.2/7); testler yanlış güven veriyor.
15. Bağlayıcılar:
    - Rekabet yalnız özet metni ve tek liste sayfasını alıyor.
    - `kvkk.py:70` metni ilk `</div>`'de kesebilir (olası).
    - `eurlex.py:29` son maddeye ekleri ve imzaları katabilir (olası).
16. Atıf hattı (çalışmıyor, açılmadan bakılmalı):
    - Toplu istek, veri tabanı kaydından önce gönderiliyor; yeniden denemede ikinci kez ücret doğabilir.
    - Yayından çekilen tek kayıt bütün toplu sonucu düşürüyor.
    - `temperature` parametresi seçili modelde geçersiz olabilir (olası).
    - Eser tekilleştirmesi yalnız DOI'ye bakıyor (olası).
17. **Üretimde kullanılmayan kod (silme kararı sizde):**
    - Yalnız testlerde: `core/storage.py:42 S3ObjectStore`, `core/sources.py:42, 98` (`robots_hosts`, `all_hosts`), `core/pipeline.py:48 is_publishable`, `anonymizer/presidio_bridge.py`.
    - Çağıran yok: `docxcheck/rules.py:111 rules_summary`, `anonymizer/ner.py:182 normalize_span`, `docxcheck/reader.py:218 title_page`.
    - Yinelenen: `json_log` (`core/main.py` ve `core/jobs.py`).
18. `eval/anon/test_export_ner.py` hiçbir CI işinde koşmuyor. Ölçüm kümeleri küçük (50 ve 35 belge), bir kısmı kuralları yazan tarafça üretilmiş; sonuçlar iyimser olabilir.
19. **Orkestraya belge işi:** `DEVIR.md` ve `docs/ilerleme.md` anon-0.4.0 diyor, 0.5.0 eklenmeli. `eval/anon/raporlar` için 0.5.0 raporu üretmedim.

### 3. Okunmayanlar
- `tests/fixtures` içerikleri; `eval/anon` veri JSON'ları ve `raporlar/`.
- ADR 0012, 0023, 0026, 0035, 0038'in tam metni; migration'ların çoğu; `docs/kaynaklar/aym.md` 80. satırdan sonrası.
- Test dosyalarının bir bölümünü 110-135 sütunda kesilmiş satırlarla okudum. `test_pg.py` ve `test_llm_job.py` kısmen okundu, `test_anonymizer.py`'nin çoğu okundu.
- Test dışındaki worker-py kaynakları ve `eval/anon` Python dosyalarının tümü okundu.
- Çalıştırılmayanlar: gerçek NER ve gömme modelleri, canlı kaynak siteleri (yasak olduğu için).
