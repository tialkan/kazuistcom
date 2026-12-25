# Mimari ve sözleşmeler: uzmanlık dosyası

Yazım: 25.12.2026, orkestra. Bu dosya depodan çıkarıldı; yeni dış araştırma yapılmadı.

## Alanın bugünkü hâli

- Sözleşme `packages/contracts/openapi.yaml`, sürüm 1.8.0; istemci üretilir (`pnpm --filter @kazuist/contracts generate`) ve
  `check:generated` ile denetlenir. İş yükleri zod ile `src/jobs.ts` içindedir.
- Şema `packages/db/src/schema`, son migration `0010_v1_8_acknowledgement_kinds.sql`. Migration'lar geriye uyumludur: önce ekle,
  sonraki sürümde sil. Kaldıran adım ADR-0036 numarasını bekler ve Tarık'ın onayına bağlıdır.
- Depolama kararı: `/kazu` belgesi bugün tek gövde JSON olarak saklanır (ADR-0042). ADR-0040 bölümlü ve sürümlü belgeyi
  hedefler; ikisi arasındaki sapma kayıtlıdır.

## Bekleyen kararlar (uzmanlık araştırmasından)

1. **ADR-0040 düzeltilmeli.** `plan.md:384` kaynakça motoru için citeproc-js der. citeproc-js CPAL ya da AGPL lisanslıdır; AGPL
   ADR'siz eklenmez. ADR-0040 ise Pandoc der. Öneri: BSD-2 lisanslı `citeproc` (jgm) ayrı süreçte
   ([yazma.md](yazma.md), lisans tablosu).
2. **Belgeye yeni düğüm türleri:** `karar` ve `mevzuat` ayrı atıf düğümleri, dipnot, `UniqueID`. Kayıtlı taslaklar eski şemayla
   açılmaya devam etmeli; bunun için sürüm alanı ve dönüştürücü gerekir.
3. **Sürüm geçmişi:** YZ yorumundan önceki metnin tarihli kopyası savunmada kanıttır (`tez-danismani.md`). Önce tarayıcıda ve
   dışa aktarılabilir; sunucuya geçmesi yeni tablo ve ADR ister.
4. review D5 (beş eksik dizin) ucuz ve geri alınabilir; ilk migration'la birlikte gider.
5. AB'de e-posta sağlayıcısı seçilirse ADR yazılır (`plan.md:388` Türkiye'yi, `plan.md:423` koşullu olarak AB'yi söyler).

## Tuzaklar

- Yeni tablo dört yere bağlanır: sahiplik satırı, veri indirme, `account.purge`, KVKK envanteri. Biri eksikse iş bitmemiştir.
- Sözleşmeye alan eklemek eski istemciyi bozmamalı; `strictObject` yükte yeni alan eski işçiyi düşürür. Önce işçi dağıtılır.
- "Kullanılmıyor" demek için test, eval, betik, CI ve dinamik kullanım dahil bütün depoda arama yapılır.

## Kabul ölçütü

Migration gerçek PostgreSQL 18'de boş ve dolu veri tabanında denendi; OpenAPI lint ve üretilmiş istemci temiz; ADR "Önerildi"
durumunda, onay satırı Tarık'a ait.
