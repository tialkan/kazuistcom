# H. Belgeler: denetim ajanının raporu

Ajanın 22 Aralık 2026 tarihli son mesajı; yalnız başlık düzeyi ve yerel yollar değişti. Maddeler `review.md` bölüm 5'te özetlenir; numaralar
orada farklı olabilir. Orkestra raporu tek tek doğrulamadı.

### Sonuç

Paket H bitti. `docs/` altında 75 dosya düzeltildi. `plan.md`, `content/hukuki`, `CLAUDE.md`, `.claude/agents` ve `DEVIR.md` değişmedi. Commit yok; değişiklikler çalışma ağacında duruyor.

Tarık'a önce iletilecek üç konu canlı siteyle ilgili: B1, B2 ve B3.

Yollar aksi yazılmadıkça `` köküne göredir.

### 1. Düzeltilenler (Yapılanlar)

| Dosya | Yanlış olan | Kanıt |
|---|---|---|
| `docs/ilerleme.md` | Yinelenen 14 satır 6'ya indi: kimlik 3, yz-gecidi 3, veri-toplama, anonimlestirme, hukuk-uyum, yazma v1.5 (2'şer). Birleşmiş işlerde "PR açık" yazıyordu; "kapı bekliyor" ve PR numarası kondu, hiçbir satır "tamam" yapılmadı. ADR-0028, 0034, 0035 ve 0037 "onay bekliyor" görünüyordu. Karşılama, `/kazu`, ADR-0040 ve bu tarama için satır eklendi. | `gh pr list`: tek açık PR #132 |
| aynı dosya, motor sürümü | Kod anon-0.5.0. Ölçüm raporları yalnız 0.4.0 için var; satırda ikisi ayrı yazıldı. | `services/worker-py/anonymizer/__init__.py:7`, `eval/anon/raporlar` |
| `docs/istekler/*` (45 dosya) | Uygulama durumu yazılı değildi. Sonlarına "Durum (denetim, 22 Aralık 2026)" eklendi: 18 kapandı, 21 kısmen, 6 açık. | Kanıt (dosya:satır, uç yolu ya da PR) her notta |
| `docs/istekler/README.md` | Aynı 45 isteğin durum tablosu eklendi. "Onay bekliyor" yazan ADR'ler ve migration 0008 notu düzeltildi. | ADR durum satırları |
| `docs/sahiplik.md` | `_karsilama`, `lansman`, `kazu`, `docs/kazu`, `public/karsilama` ve snapshot betiği tabloda yoktu. Dosyanın kendi kuralıyla orkestraya yazıldı, ajan atanmadı. | #123 ile #131 arası |
| `docs/runbook/ilk-kurulum.md` | `MAIL_FROM` yalnız worker-node yazıyordu; web de okuyor. | `apps/web/src/server/auth/context.ts:97`, compose `:202` |
| `docs/runbook/dagitim.md`, `dns-yedek.md` | ADR-0037 "onay bekliyor" yazıyordu. Geçici site hiçbir runbook'ta yoktu; bölüm eklendi. | `infra/karsilama`, `scripts/karsilama-snapshot.mjs` |
| `docs/adr/` (8 ADR ve README) | 0007, 0009, 0010, 0011, 0019, 0023, 0033 ve 0040'a tarihli not. Dizine eksik 0036 satırı. Kararlar değişmedi. | ADR-0025, 0029, 0030, 0033 |
| `docs/kararlar.md` | 27 Ekim'den sonra kayıt yoktu. On karar ADR'lerden ve ilerleme kaydından kaynağıyla derlendi. | ADR durum satırları |
| `docs/kaynaklar/{aym,danistay,yargitay}.md` ve 7 istek dosyası | Ölü test yolları. `aym.md` "üye adları eşleşmez" diyordu ve raportörü açık sayıyordu. | `services/worker-py/anonymizer/policy.yaml:44-48` |
| `docs/kvkk/denge-testi.md` (NER), `envanter.md` satır 25 | "İmaj NER kurmuyor" ve "silen kod yok" yanlıştı. **Sürüm numaraları artırılmadı; hukuk-uyum artırmalı.** | worker-py Dockerfile `:27`, `packages/db/src/jobs.ts` |
| `docs/kalite/README.md`, `docs/tespit/README.md`, `docs/ip/arka-plan-kaydi.md`, `docs/ORKESTRA-DEVIR.md` | Olmayan `tests/load`, kalkmış `en` sözlüğü, "özel depo" ifadesi, tarihsel notun eksikliği. | Depo herkese açık, Apache-2.0 |

### 2. Karar bekleyenler (Açık işler)

#### Yüksek
- **B1. Lansman sayfası yanlış bilgi veriyor.** `apps/web/src/app/_karsilama/GeriSayim.tsx:6` hedefi 12 Aralık 2026 12:12, geçti. Sayaç bitince "Kazuist yayında" yazar, ama yalnız durağan kopya yayında. Koddan çıkarım; canlı sayfayı tarayıcıda açmadım.
  - Öneri: yeni tarih, ya da `ortak.json` `karsilama.lansman.bitti` için "Açılış tarihi yakında duyurulacak".
- **B2. kazuist.com Cloudflare vekilinden geçiyor görünüyor.** Bugün `dig` 104.21.x.x döndü; yanıtta `server: cloudflare` ve `cf-ray` var. K-04, ADR-0004 ve `docs/kvkk/aktarim.md:44` "DNS only" diyor. Panel ayarını görmedim (olası).
  - Öneri: DNS only yapın ya da ADR-0004 ve aktarım tablosunu güncelleyin.
- **B3. Geçici sitede bilinmeyen her yol 200 ile ana sayfayı veriyor.** `/hukuki/uyari`, `/api/health` ve `/tr/hakkinda` böyle; `/robots.txt` Cloudflare metni ve ardından HTML. Künye ve aydınlatma sayfası canlıda yok.
  - Öneri, `infra/karsilama/nginx.conf`: `try_files $uri $uri.html =404;`, `/` için `index.html`; gerçek `robots.txt` ve künye sayfası.
- **B4. Hukuki metinler 17 Kasım "yalnız BYOK" kararından eski.** Platform modu kodda duruyor, yapılandırmayla kapalı. Yerler: `content/hukuki/tr/kosullar.md:54`, `aydinlatma.md:38,84`, `yapay-zeka.md:43,71,114`.
  - Önerilen metin (`kosullar.md` md. 5): "Yapay zekâ işlemleri ilk yayında yalnız kendi OpenRouter anahtarınızla (BYOK) çalışır. Günlük ücretsiz hak ve platform kredisi henüz açılmamıştır."
  - Diğerlerinde platform satırlarının başına "Platform modu açıldığında:".
- **B5. `/kazu` hukuki metinlerde yok.** Taslak `kazu.taslak.v1` ile localStorage'da (`apps/web/src/app/kazu/_bilesen/YazimMasasi.tsx:14`), sayfa canlıda 200. `kosullar.md:33` "sayılmayan modül sunulmaz" diyor.
  - `cerezler.md:43` altına ve `docs/kvkk/envanter.md` satır 19'a: "| kazu.taslak.v1 | /kazu yazım masasındaki taslağınız | localStorage; siz silene kadar |".
  - `kosullar.md` md. 2'ye: "yazım masası (/kazu)".
- **B6. Midjourney görselleri canlıda.** `apps/web/public/karsilama` için `DEVIR.md` "Midjourney" diyor. `plan.md:820`, ADR-0034 seçenek B ve `.claude/agents/on-yuz.md:11` ürüne YZ görseli girmez diyor. `docs/ip/arka-plan-kaydi.md` içinde kayıt yok.
  - Karar: ADR-0034'e istisna ya da çizer işi.

#### Orta
- **O1. ADR-0033, 0038 ve 0039 "Önerildi", ama uygulanmış.** Öneri: üçüne onay.
- **O2. `plan.md` ADR'lerle çelişiyor.** Öneriler:

| Satır | Öneri |
|---|---|
| 85 (K-05), 368, 398, 399 | "Türkiye'de" yerine "Hetzner AB (ADR-0030)"; yedek sağlayıcısı seçilmedi |
| 321, 397, 884, 905 | VPS-2 kalkar, tek sunucu (ADR-0033) |
| 389, 899, 1053, 1055, 1206, 1447, 1503, 1789, 1793 | staging yerine "kapalı prova (ADR-0033)" |
| 407 | "Hetzner, Almanya; Standart Sözleşme 2 ve bildirim (aktarim.md)" |
| 91 (K-11) | T4 kararına bağlı notu |
| 99 (K-19), 878 | "herkese açık, Apache-2.0 (ADR-0029 eki)" |
| 212, 613, 767, 793, 860, 1373 | Kampüs ifadeleri çıkar (ADR-0031) |
| 13.1 | `/` "karşılama sahnesi"; `/lansman`, `/kazu` ve ek `/pratik` yolları eklenir |
| 818, 1040, 1901 | `packages/ui/src/tokens.css`; `app/robots.ts`; `docs/kaynak/Kazuist.docx` |
| 707, 1043, 1092 | `content/meslekler.yaml`, `tests/load`, `mevcut-site.md` depoda yok: yazılsın ya da çıkarılsın |

- **O3. Açık depoda `README.md`, `NOTICE`, `CONTRIBUTING.md` ve `SECURITY.md` yok.**
- **O4. Kayıt rızası 18 yaşı söylemiyor** (`packages/i18n/tr/hesap.json:491`). Öneri: "{kosullar} okudum ve kabul ediyorum; 18 yaşını doldurdum. {aydinlatma} okudum."
- **O5. Protokol yazıları kredi "satılmaktadır" diyor, satış kapalı.** `docs/protokol/{adalet-bakanligi,aym,danistay,yargitay,yok}.md:17`, `ulakbim.md:18`. Öneri: "isteğe bağlı kredi satışı henüz açılmamıştır".
- **O6. Kodda açık kalan istekler:** `nlp.reconcile` zamanlayıcısı; `/v1/orders`; 72 saat kaldırma uyarısı; hukuki sayfa `description`; `contracts/src/legal.ts:28` hâlâ `en`; `billing.ts:488` "Turkish database"; `LibraryItem` ve `RecordSummary` alanları; Kampüs artıkları (yıkıcı, ADR-0036). Tam liste `docs/istekler/README.md` sonunda.

#### Düşük
- **D1.** `.claude/agents`: `mimar.md:16` MinIO yerine SeaweedFS; `altyapi.md:13`, `kalite-guvenlik.md:12`, `seo.md:12` staging yerine kapalı prova; `icerik.md` "beş ton" yerine "dört ton" (istek notundan aktarma, dosyayı açmadım).
- **D2.** `/kazu` ve karşılama yollarına kalıcı sahip atanmalı.
- **D3.** `services/worker-py/core/main.py:193` boş `KAZUIST_HEALTH_PORT` ile düşer; üretim compose bu değişkeni geçirmediği için bugün etkisi yok.

#### Kanıt dosyaları (silinmedi; review.md T11 kararına bağlı)

| Yol | Boyut | Başvuru |
|---|---|---|
| `docs/tasarim/ekran` | 36M (`dar-cekirdek` 2,9M dahil) | `DEVIR.md`, `yon.md` |
| `apps/web/src/app/rehberler/_kanit` | 17M | kendi betiği, `DEVIR.md` |
| `apps/web/src/app/pratik/_kanit` | 8,0M | kendi betiği, `DEVIR.md`, `pratik-yonlendirme.md` |
| `eval/rules/ekran` | 6,0M | `DEVIR.md` |
| `apps/web/src/app/atif-agi/_kanit` | 3,8M | yalnız kendi betiği |
| `docs/tespit/ekran` | 756K | `docs/tespit/README.md` |
| `docs/tasarim/casuist-arsiv` | 680K | /tr sayfalarının üreticisi: kalmalı |
| `docs/denetim/repro` | 96K | `defter-odeme.md` |
| `infra/karsilama/site` | 6,7M | canlı site: kalmalı |

### 3. Okunmayanlar (Dokunulmayanlar)
- "Sonuç" bölümü olan yaklaşık 57 istek kodla yeniden doğrulanmadı; doğrulanmayan maddeler ilgili notlarda yazılı.
- `content/hukuki/tr` içinde iade-ve-kredi, on-bilgilendirme, mesafeli-satis ve abonelik baştan sona okunmadı.
- `docs/denetim/defter-odeme.md`, `docs/kalite/dalga-1.md` çoğu, `docs/tasarim/{yon,gorsel-istemleri}.md`, `docs/hukuk/midjourney-telif.md`, `app-privacy-taslak.md` ve Hetzner bildirim belgesinin sonu.
- Protokol yazılarının çoğu, ajan tanımlarının yaklaşık yarısı, ADR-0004, 0006, 0012, 0017, 0018, 0020 tam metni, `DEVIR.md`'nin eski bölümleri.

### Doğrulama
- `pnpm check:text`: ok (1440 dosya).
- Değişen 75 belgede kırık göreli bağlantı 0, U+2014 0.
- Kalan ölü yollar tarihsel, planlanan ya da yukarıda listeli. `docs/kalite/dalga-1.md:115` worker-py köküne göre bir komut, bilerek bırakıldı.
- Test ve derleme çalıştırılmadı (yalnız belge değişti).

### Tarık'tan gerekenler
- B1: yeni açılış tarihi ya da metin.
- B2: https://dash.cloudflare.com > kazuist.com > DNS > Records, `kazuist.com` satırında Proxy status.
- B6: Midjourney görselleri kalsın mı.
- O1: ADR-0033, 0038 ve 0039 onayı. O2: `plan.md` düzeltmelerine izin. T4: ham karar metninin yeri.
