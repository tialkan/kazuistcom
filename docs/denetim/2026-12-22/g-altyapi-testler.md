# G. Altyapı ve testler: denetim ajanının raporu

Ajanın 22 Aralık 2026 tarihli son mesajı; yalnız başlık düzeyi ve yerel yollar değişti. Maddeler `review.md` bölüm 5'te özetlenir; numaralar
orada farklı olabilir. Orkestra raporu tek tek doğrulamadı.

### Sonuç

G paketi bitti: 8 düzeltme, 16 karar maddesi. En acil bulgu: **`/lansman` e2e testi 12 Aralık'tan beri kırık.** Son CI koşusu 28 Kasım'da yeşildi. Düzeltme olmadan ilk PR'da `docker` işi düşer, `publish` de çalışmaz.

Yerelde çalıştıramadıklarım: Docker, Playwright ve GitHub Actions. Playwright paketi önbellekte yoktu, kurulum da yasaktı. Bunlara dayanan değişiklikler aşağıda ayrıca işaretli.

### 1. Düzeltilenler

1. **`tests/e2e/specs/sayfalar.spec.ts:59` (yüksek).**
   - Test bir `[role="timer"]` bekliyor; `GeriSayim.tsx` süre dolunca bu öğeyi çizmiyor.
   - Saat, `page.clock.setFixedTime` ile 1 Aralık'a sabitlendi.
   - Kanıt: statik kopya başsız Chrome'da bugün 0, saat 1 Aralık'a sabitlenince 1 sayaç verdi.
   - Playwright testi koşulmadı. O1 kararıyla sayfa değişirse bu test de değişmeli.

2. **`.github/workflows/ci.yml:383` (orta): worker-py PostgreSQL testleri hiç koşmuyordu.**
   - `docker` işine adım eklendi: ayrı `kazuist_pytest` veritabanı, `kazuist-migrate:ci` ile migration, sonra bütün pytest.
   - Ayrı veritabanı gerekli: `test_pg.py` ve `test_panel_names.py` kalıcı satır yazıyor, `test_pg.py` ayrıca kuyruktaki `embed.chunks` işlerinin zamanını değiştiriyor. `test_connectors.py` ve `test_approval.py` işlemi geri alıyor.
   - Bir PostgreSQL testi atlanırsa adım kırılıyor.
   - Kanıt: geçici PostgreSQL 18'de 607 geçti, 11 atlandı. Veritabanı isteyen 7 testin hepsi koştu. Değişken adını bozunca adım 1 ile çıktı.
   - Adım `docker` ve `uv` yerine taklitlerle denendi, gerçek imajla değil.

3. **`ci.yml:44` (orta): `eval/rag/olc.ts` CI'da hiç koşmuyordu.**
   - `node` işine eklendi; yaklaşık 1 sn sürüyor.
   - Kanıt: B paketinin şu anki değişiklikleriyle çıkış 0. Kopyada olumsuzluk kuralını silince çıkış 1 ve 67 saldırı satırı geçti.

4. **`tests/security/http/yukleme.spec.ts:36` (orta): uç 404 dönerse yükleme saldırısı testleri sessizce atlanıyordu.**
   - Artık 404 testi düşürüyor. 28 Kasım CI kaydında iki uç da var ve 20 testin hepsi koşmuş.
   - Değişen dosya Playwright ile koşulmadı.

5. **`ci.yml` `python` işi (düşük).** `pytest -rs` ile atlama nedenleri artık görünüyor.

6. **`infra/backup/backup.sh:32` (düşük).** `init` ve `snapshots`, yapılandırma eksikken "yedek başarısız" pingi gönderiyordu. Taklit `curl` ile önce 3 kipte de ping vardı, sonra yalnız `run`'da.

7. **`infra/scripts/dns-export:25` (düşük).** Token satırı yoksa mesajsız çıkıyordu. Önce mesajsız çıkış 1, şimdi mesajla çıkış 3.

8. **Yanlış açıklamalar (düşük).**
   - `.env.example`: S3 "health için kritik" yazıyordu, `server/env.ts` artık bakmıyor. Eksik `KAZUIST_IT_SMTP_URL` eklendi. `KAZUIST_IT_*` için "yalnız atılabilir veritabanı" uyarısı kondu.
   - `tests/security/playwright.config.ts`: "CI'a bağlı değil" notu düzeltildi.
   - Lighthouse adım adı: `/` için performans eşiği 70.

**Diğer denetimler:** prettier ve check:text temiz. ESLint son yorum ve `-rs` düzeltmelerinden önce temizdi. YAML ayrıştırması ve kabuk sözdizimi geçti. Geçici PostgreSQL kümesi durduruldu ve silindi.

**`eval/citations`:** ek adım gerekmiyor; `citations/tests/test_eval.py` onu `python` işinde zaten koşuyor.

### 2. Karar bekleyenler

| # | Önem | Yer | Ne oluyor, nasıl tetiklenir | Öneri |
|---|---|---|---|---|
| G1 | orta | `infra/backup/backup.sh:95` | Yarıda öldürülen yedek (yeniden başlatma, 6 saat sınırı) restic kilidi bırakır. `forget` bundan sonra hep düşer; `prune` sırasında öldürülürse yedek de alınamaz. restic 0.19.1 kaynağından okundu (`lock.go` `checkForOtherLocks`), denenmedi | `cat config` satırından sonra `restic_run unlock` (yalnız bayat kilitleri siler). Gerçek restic ile denenip eklensin, `yedek.md`'ye yazılsın |
| G2 | orta, olası | `infra/maintenance/traefik-dynamic.yml:15-18` | Ara katman 503'ü de yakalıyor. Uygulamanın bilerek döndüğü JSON 503'ler (platform YZ kapalı, e-posta yok, `/api/health`) HTML bakım sayfasına döner. `OzetAlani.tsx:169` ve `istek.ts:43` bu gövdeyi okuyor | Listeden 503'ü çıkarmak ya da `/api` yolunu ayırmak; sağlıksız konteyner için yedek yönlendirici zaten var |
| G3 | orta | `infra/karsilama/Dockerfile:2` | Canlı sitenin imajı CI'da hiç derlenmiyor. `nginx:1.27-alpine` yama sürümüne sabit değil ve `USER` satırı yok | CI'da derleyip 5 güvenlik başlığını denetlemek; `nginx-unprivileged`'a geçmek |
| G4 | orta | `ci.yml` `python` işi | `ner-runtime` kurulmadığı için `test_embedder.py`'deki 5 numpy testi atlanıyor; üretim imajı bu ekstrayı taşıyor. Tekerlekler önbellekte olmadığından denenmedi | `uv sync --frozen --extra ner-runtime` |
| G5 | orta | `ci.yml` `gitleaks` işi | Python lisans denetimi yalnız temel ortamı okuyor; imaja giren onnxruntime, tokenizers, numpy denetlenmiyor | Aynı ekstra; "bilinmeyen lisans" çıkarsa kapı düşer, önce denenmeli |
| G6 | orta | `docxcheck/tests/test_docxcheck.py:362` | CI'da LibreOffice olmadığı için 3 PDF testi atlanıyor (yerelde 17, CI'da 20 atlama). Plan 10.5/8 kabul ölçütü CI'da sınanmıyor | CI'a LibreOffice kurmak ya da elle kapı olarak yazmak |
| G7 | orta | `eval/anon/test_export_ner.py` | Hiçbir yerde koşmuyor; torch ve onnx yoksa kendini atlıyor | Haftalık ya da elle tetiklenen iş |
| G8 | düşük | `eval/anon/measure.py` | CI'da koşmuyor; eşik geçilmese de hep 0 ile çıkıyor | Sentetik sette gerileme eşiği (E12 ile) |
| G9 | düşük | `tests/security/http/yetki-idor.spec.ts:131` | Ürün satırları yoksa başkasının siparişini iptal ve iade testi sessizce atlanır | Veritabanı verilmişken satır yoksa testi düşürmek |
| G10 | düşük | `ci.yml` `publish` | İmaj önbellekten yeniden derleniyor. Önbellek düşerse itilen imaj test edilenle aynı olmayabilir; `python:3.12-slim-trixie` ve `uv:0.13` yama sürümüne sabit değil | Özet (digest) sabitlemek ya da test edilen imajı itmek |
| G11 | düşük | `ci.yml` | Eylemler ana sürüm etiketiyle sabit; bazıları kaldırılan Node 20'yi hedefliyor (CI uyarısı) | Commit özetiyle sabitlemek ve güncellemek |
| G12 | düşük, olası | `ci.yml:11-15` | Yorum "main'de her koşu biter" diyor. GitHub sırada bekleyen koşuyu yenisi gelince iptal eder; o commit'in imajı oluşmaz | main'de gruba sha eklemek |
| G13 | düşük | `ci.yml` "S3 endpoint answers" | Hiçbir servisin kullanmadığı SeaweedFS CI'da başlatılıp bekleniyor | S3 bağlanana dek çıkarmak |
| G14 | düşük | `infra/docker/worker-py/Dockerfile:28` | Yalnız üst `tests` siliniyor; dört modülün testleri imaja giriyor | `rm -rf tests */tests` |
| G15 | düşük | `tests/**`, `eval/**` | TypeScript dosyaları hiçbir `typecheck` betiğinde yok, yalnız ESLint'ten geçiyor | Küçük bir tsconfig ve CI adımı |
| G16 | düşük | `infra/scripts/compose-env-check.py:28-30` | `NOT_PASSED` içindeki üç test değişkenini servis kodu okumuyor; yalnız `KAZUIST_` adları denetleniyor | Üç satırı silmek |

**Belge ve başka paket işleri**
- `test_pg.py` başındaki "skipped in CI" ve `pyproject.toml`'daki "Neither the worker-py image nor CI installs this extra yet" ifadeleri artık yanlış (E).
- `docs/istekler/casuist-p9-arama-dizini.md:20` "CI'da atlanır" diyor (H).

**Ortam değişkenleri:** servis bazında karşılaştırdım. Uygulamanın çalışma anında okuyup compose'da gerekçesiz eksik kalan değişken yok. Yalnız `ANTHROPIC_BASE_URL` geçirilmiyor; varsayılanı var.

### 3. Okunmayanlar

- ADR-0036 `docs/adr` altında yok; ADR-0038'e göre yazılmamış.
- ADR-0038 ve ADR-0039 kısmen, `dns-yedek.md` ilk 60 satır okundu.
- Açılmayanlar: `ihlal.md`, `vps-secimi.md`, `iyzico-sandbox-aktivasyon.md`, `patches/` ve kilit dosyaları.
- `eval` içinden yalnız `rag/olc.ts`, `citations` betikleri, `anon/measure.py` ve `test_export_ner.py` okundu. `eval/rules/olc.ts` ile `eval/embed` betikleri çalıştırılmadı.
- `infra/karsilama/site` kapsam dışıydı; yalnız bağlantıları tarandı. Eksik görünen adresler O3'teki durumla aynı.
