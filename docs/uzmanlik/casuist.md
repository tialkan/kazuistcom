# Arama ve kaynaklı özet: uzmanlık dosyası

Yazım: 25.12.2026, orkestra. Bu dosya depodan çıkarıldı; yeni dış araştırma yapılmadı. Atıf ve künye verisi için
[veri-toplama.md](veri-toplama.md), model davranışı için [yz-gecidi.md](yz-gecidi.md) okunur.

## Alanın bugünkü hâli

- Çekirdek `packages/casuist/src`: `query.ts` (sorgu çözümleme), `search.ts`, `rrf.ts`, `scoring.ts` (birleştirme ve puan),
  `authority.ts`, `labels.ts` (otorite ve yaş etiketi), `answer/` (kaynaklı özet ve satır doğrulayıcı).
- Doğrulayıcı alıntıyı birebir arar, tutarı ve süreyi (`quantities.ts`), olumsuzluğu (`negation.ts`), adı (`names.ts`)
  denetler. Dayanak yetmezse cevap verilmez (K-01).
- `eval/rag` CI'da koşar: 50 soruluk küme, fikstür derlemi (75 kayıt, 202 parça). Bu küme küçüktür; "arama iyi çalışıyor"
  demeye yetmez.
- Gömme modeli BGE-M3'tür (ADR-0037, MIT). Üretimde kapalıdır; model birimi kurulmadan ve hedef sunucuda ölçülmeden açılmaz.
- **Üretimde derlem yoktur.** Derlemsiz açılışta `/ara` boş sonuç verir; `yayin.ts` bugün bu sayfayı gizleyemiyor. Gizleme yol
  haritasındadır.

## Yolculuktaki yeri

Danışmanın "bunu neye dayandırıyorsun?" sorusunun cevabını arama verir. Doğru sıra şudur: öğrenci iddiasını yazar, Kazu
dayanağın eksik olduğunu söyler, öğrenci oradan aramaya geçer, bulduğu kaynağı künyesiyle metne döner. Kaynağı ürün seçmez
ve metne kendisi koymaz.

## Sıradaki işler

1. B4: AYM "B. No" ve "E. 2013/19-199" biçimleri kimlik eşleşmesine girsin.
2. B3: üç cümle sınırı satır yerine cümle saysın.
3. B2: `/ara` sayfası `/v1/search` ile aynı hız sınırına girsin.
4. `/kazu`'dan "bu iddiaya kaynak ara" yolu: arama kutusu iddiayla dolu açılsın, dönüşte künye taşınsın (sözleşme
   gerekiyorsa mimara istek).
5. Derlem yüklenince: B1, B5 ve 300 soruluk ölçüm kümesi.

## Tuzaklar

- Doğrulayıcıyı bir testi geçirmek için gevşetmeyin; `eval/rag` saldırı sayısı 0 kalmalıdır.
- Özet metni karar metninin yerine geçmez; ekranda resmî kaynak bağlantısı her zaman vardır.
- Fikstürde iyi görünen ayar, gerçek derlemde tersine dönebilir. Eşik değiştiren PR ölçüm raporu taşır.

## Kabul ölçütü

`pnpm --filter @kazuist/casuist test` ve `eval/rag/olc.ts` yeşil; saldırı 0; davranış değiştiyse rapor `eval/rag/raporlar`
altında tarihli.
