# B. Arama ve YZ: denetim ajanının raporu

Ajanın 22 Aralık 2026 tarihli son mesajı; yalnız başlık düzeyi ve yerel yollar değişti. Maddeler `review.md` bölüm 5'te özetlenir; numaralar
orada farklı olabilir. Orkestra raporu tek tek doğrulamadı.

## Paket B raporu (arama ve YZ)

Kapsam testleri, tip, lint, prettier ve `check:text` temiz. Commit yok. `packages/contracts`, `packages/db` ve bağımlılıklar değişmedi. Canlı YZ çağrısı yapılmadı.

### 1. Düzeltilenler

Aksi yazılmadıkça her düzeltmenin testi önce kırmızı, sonra yeşil görüldü.

**Doğrulayıcı ve özet**
- **`apps/web/src/app/ara/_sunucu/ozet.ts:468`**: `/v1/answers/verify`, yalnız künye satırından yapılan alıntıyı kabul ediyordu. Tarayıcı reddediyordu; plan 7.4/3 ve Ek D.2/b de yasaklıyor. Artık pasaj gövdesi ayrı veriliyor.
- **`packages/casuist/src/answer/quantities.ts:44,152,161,177` ve `validator.ts:117`**: şu dayanaksız tutar ve süreler geçiyordu:
  - kaynak "beş bin Türk lirası" iken "beş yüz Türk lirası"
  - kaynak "1.000.000" iken "1.000"
  - kaynak "20 bin lira" iken "13 bin lira" (13 pasajdaki tarihten geliyordu)
  - "iki buçuk yıl" ve "bir ila beş yıl"
  - "bir ayıplı mal", "yaşam", "gündem" gibi sözcükler ay, yaş, gün sayılıyordu
- **Aynı düzeltmenin gevşettiği yerler**: değer ve birim aynıysa artık kabul edilenler var. Örnek: "1.000 TL" ile "1.000 Türk lirası", "20 bin lira" ile "20.000 TL", "iki ila beş yıl" ile "iki yıldan beş yıla".
- **`packages/casuist/src/answer/names.ts:102`**: "[Ahmet Yılmaz]" ve "AHMET YILMAZ" ad sayılmıyordu.
  - Aynı tanıyıcı soru ve pasaj maskelemesinde de kullanılıyor; maskeleme de genişledi.
  - 75 kayıtlık fikstürde tek eşleşme var ("Bülent Köprülü"); eski kural da bunu yakalardı.

`eval/rag/olc.ts` sonucu öncekiyle aynı: saldırı 0/283, birebir satır kabulü 36/36, cümle kabulü 67/67.

**Gizlilik**
- **`packages/ai-gateway/src/pii.ts:115,121`**: "0 312 123 45 67" ve "0 (312) ..." maskelenmiyordu.
- **`apps/web/src/app/ara/_sunucu/arama.ts:44`**: `/ara` ve `/v1/search` sorguyu gömme servisine maskesiz veriyordu. Gömme servisi ayarlı değilse bugün etkisi yok.
- **`packages/casuist/src/api.ts:21` ve `SonucKarti.tsx:42`**: parçası henüz yazılmamış kararda arama özeti açık heyet adlarını gösterebiliyordu (Ek E). Artık bu durumda özet boş.

**Diğer**
- **`gecit.ts:99`**: ilk `release` hata verirse yeniden deneme `consume` çağırıyor, çekimser özet ücretleniyordu (plan 4.5/3). Platform kipi kapalı olduğu için bugün etkisi yok.
- **`packages/casuist/src/scoring.ts:113` ve `labels.ts:30`**: "İçtihatları Birleştirme" ve "BÜYÜK DAİRE", `İ` harfi yüzünden kurul ağırlığını alamıyordu. Öncü etiketi de aynı nedenle kaçabiliyordu.
- **`packages/casuist/src/norms.ts:111`**: "ayrıca m. 5" Anayasa m.5 sanılıyordu.
- **`apps/web/src/app/atif-agi/_alan/tipler.ts:95`**: 2026-02-30 ve 0000 yılı kabul ediliyordu; artık 400.
- **`apps/web/src/app/atif-agi/page.tsx:28`**: yükleme hatası sessizce yutuluyordu, artık loglanıyor. Testi yok.
- **`eval/citations/olc.py:172`**: kesinlik 0 olduğunda ölçüm "geçti" diyordu.
  - Geçici betikle çıkış kodunun 0'dan 1'e döndüğü görüldü. Depoda kalıcı testi yok; yeri `services/worker-py/citations/tests/test_eval.py`, o da benim yolum değil.
- **`packages/ai-gateway/src/byok/client.ts:189`**: yanlış satırın üstünde duran yorum taşındı.

### 2. Karar bekleyenler

**Yüksek**
- **`packages/casuist/src/answer/negation.ts:121`, olumsuzluk kaçağı (kanıtlandı)**: kaynak "...açık rızası olmaksızın işlenemez". Alıntı "açık rızası"nda kesilince "açık rızasıyla işlenir" cümlesi kabul ediliyor. BYOK'ta da geçerli.
  - Öneri: olumsuzluğu tümce sonuna kadar aramak. Yanlış ret artabilir; önce `eval/rag` ile ölçülmeli.

**Orta**
- **`apps/web/src/app/ara/page.tsx:322`**: sayfa, `/v1/search`'teki dakikada 60 IP sınırına girmeden aynı aramayı yapıyor. `proxy.ts`'te de sınır yok. Öneri: aynı sınırı sayfaya koymak.
- **`packages/casuist/src/sql.ts:263` ve `memory.ts:115`**: AYM "B. No: 2014/1234" tanınıyor ama kimlik eşleşmesine girmiyor. Numara `esas_no` alanında duruyor. Öneri: mahkeme koşuluyla eşleştirmek.
- **`packages/casuist/src/decisions.ts:86,104` (kanıtlandı)**: yalnız "E. 2013/19-199", "4. HD 2021/26076 E." ve "2021/26076 Esas 2024/10643 Karar" çözülmüyor.
- **`packages/casuist/src/answer/validator.ts` (kanıtlandı)**: tek `cumle` satırına beş cümle sığıyor; üç cümle sınırı satır sayıyor. Birimsiz yazılı sayılar ve "binde beş" de denetlenmiyor.
- **`packages/casuist/src/sql.ts:300`, olası**: vektör kolunda süzgeç en yakın adaylar seçildikten sonra uygulanıyor. Dar süzgeçte kol boş kalabilir. Vektör açılmadan ölçülmeli.
- **`packages/casuist/src/sql.ts:48,261`**: kimlik sorgusunda `LIMIT` var, sıralama yok. Arama her aday kaydın tam metnini çekiyor. Bu sorgularda süre sınırı görmedim; büyük derlemde yavaşlama olası.
- **`eval/rag/olc.ts` CI'da koşmuyor**: `docs/istekler/casuist-dalga2.md` bunu istemişti. Koşmadığı için doğrulayıcı gerilemesi yakalanmaz.

**Platform kipi açılmadan çözülmeli (bugün kapalı)**
- **`ozet.ts:232`**: günlük ücretsiz hak önce okunup sonra artırılıyor. Eşzamanlı istekler sınırı aşabilir. `packages/ai-gateway/src/budget.ts` harcama tavanında da aynı kalıp var. Öneri: önce artır, sonra karşılaştır.
- **`packages/ai-gateway/src/gateway.ts:385`**: bağlantı veya DNS hatasında yedek sağlayıcıya geçilmiyor, yalnız `ProviderError`'da geçiliyor (plan 8.7/3).
- **`gateway.ts:196`**: Gemini ile `byok_aktarma` hep 403. `geminiBilling` hiçbir çağırandan gelmiyor, sözleşmede de yok.
- **`ozet.ts:306`, olası**: doğrulama maskesiz pasajla, model maskeli pasajla çalışıyor. Maske etiketi içeren doğru alıntı düşebilir.
- **Olası**: istemci akışı yarıda keserse cümleler görülmüş olsa da kredi iade ediliyor. Sağlayıcı hatasında IP sayacı geri alınmıyor.

**Düşük**
- **`sql.ts:154`**: mahkeme süzgeci Türkçe harf duyarlı değil; "YARGITAY" ile "Yargıtay" eşleşmeyebilir (olası).
- **`ara/page.tsx:170`**: son sayfadan ötesinde "Sayfa 9 / 3" yazar.
- **`arama.ts:75`**: tek istek, atıf sayısı kadar paralel sorgu açıyor.
- **`hiz.ts:27`**: üretimde Valkey yoksa sınır sessizce belleğe düşüyor; `gecit.ts` aynı durumda 503 veriyor.
- **`byok/client.ts:121`, olası**: OpenRouter 403'ü hep "anahtar geçersiz" diye gösteriliyor; başka nedeni olabilir.
- **`pii.ts:156`, olası**: çakışan ad aralıklarında adın bir kısmı maskesiz kalabilir. Bugünkü tanıyıcı çakışma üretmiyor.
- **Ad tanıma**: küçük harfli adlar ("ahmet yılmaz") tanınmıyor; liste tabanlı yöntemin sınırı.
- **`kaydettiklerim/_sunucu/kutuphane.ts`, olası**: aynı milisaniyede kaydedilen öğe sayfalamada atlanabilir. Dışa aktarma 2000'de sessizce kesiliyor.
- **`atif-agi/_sunucu/sql.ts:251`**: `kayitAgi` sorgusunda sınır yok. `_kanit/gozle.mjs:94` denetimi `|| Boolean(panel)` yüzünden odak metnini hiç sınamıyor.
- **Kullanılmayan görünenler (silme kararı sizin)**:
  - `browserCallSupport` (`packages/ai-gateway/src/adapters/index.ts:245`)
  - `kampus_ozet` rotası (`routing.ts:93`)
  - `content` alanı (`gateway.ts:46`)
  - 42P01 yedeği (`atif-agi/_sunucu/sql.ts:92`; kodun kendi yorumu gereksiz diyor)
  - `ara.sonuc.durumEtiket` metni
- **ADR-0001**: hâlâ 12 karakter diyor, plan ve kod 20. Açık isteği var.

### 3. Okunmayanlar

- **Kısmen okundu**:
  - `ara/_sunucu/sql.test.ts` (ilk 140 satır)
  - `eval/embed/olc.py` ve `hazirla.py` (son bölümleri hariç)
- **Okunmadı**:
  - `packages/ai-gateway/test`: `gateway`, `settlement`, `pii-variants` dışındakiler (`ozet-ab.ts`'nin yalnız başı okundu)
  - `packages/casuist/test`: `chunk-parity`, `entries`, `normalize`; `core`'un çoğu
  - `packages/casuist/fixtures/uret_fikstur.py` ve `KAYNAK.md`
  - `atif-agi/sayfalar.test.tsx`, `_alan/test-verisi.ts`; `gozle.mjs`'nin tamamı; `sunucu.test.ts`'nin çoğu
  - `eval/rag/set-50.json`, etiket ve rapor dosyaları, `eval/citations/README.md`, CSS dosyaları

### Doğrulama

| Kontrol | Sonuç |
|---|---|
| casuist testleri | 130 geçti |
| ai-gateway testleri | 156 geçti, 3 canlı test atlandı |
| web (ara, kaydettiklerim, atif-agi) | 115 geçti |
| `citations/tests/test_eval.py` | 2 geçti |
| casuist, ai-gateway, web tip kontrolü | temiz |
| eslint, prettier, `check:text` | temiz |

Makine aşırı yüklüyken web ve casuist testleri birkaç kez zaman aşımına düştü. Yük inince hepsi varsayılan sürelerle geçti.

Yapılmadı: DEVIR.md, `docs/ilerleme.md`, PR, üretim derlemesi, ekran görüntüsü ve axe. `SonucKarti.tsx` değiştiği için son ikisi birleştirme öncesi gerekli.
