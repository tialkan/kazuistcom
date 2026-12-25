# İçerik ve rehberler: uzmanlık dosyası

Yazım: 25.12.2026, orkestra. Bu dosya depodan çıkarıldı. Akademik öğüdün kaynaklı dayanağı
[tez-danismani.md](tez-danismani.md) dosyasındadır; rehber metni yazmadan önce orası okunur.

## Alanın bugünkü hâli

- Beş içerik dosyası vardır: `content/rehberler/{makale,tez,zotero-endnote,kontrol-listesi,etik}.json`. Şema
  `apps/web/src/app/rehberler/_alan/sema.ts`; geçersiz dosya derlemeyi durdurur.
- Kitap dayanaklarında `dogrulama: "ikincil"` kitabın okunmadığını söyler. Okunmayan kitap `birincil` yazılamaz.
- **Rehberler yolculuğa bağlı değildir:** `apps/web/src/app/kazu` altında ve `packages/i18n/tr/kazu.json` içinde rehber
  bağlantısı yoktur (25.12.2026, arama sonucu boş). Öğrenci "literatür" aşamasındayken ilgili rehberi görmez.

## Sıradaki işler

1. Aşama ve rehber eşlemesi: hangi aşamada hangi rehberin hangi adımı açılacak. Eşlemeyi siz yazarsınız, arayüzü
   `tez-danismani` bağlar; istek `docs/istekler/` altından gider.
2. Eksik rehberler: tez önerisi yazma, etik kurul ve izin başvurusu, tez izleme raporu, danışman görüşmesine hazırlık,
   savunmaya hazırlık. Bunlar öğrencinin en çok tıkandığı yerlerdir (`tez-danismani.md` 9. bölüm).
3. Hukuk dışı alanlar için örnek: bugünkü örneklerin hepsi hukuktandır, yolculuk ise bütün alanlara açıktır (ADR-0041).
4. İkincil dayanakların birincil kaynakla değiştirilmesi.

## Kurallar ve tuzaklar

- Süre, oran ve madde numarası yazan cümle kaynak adresi ve okuma tarihi taşır. Üniversiteye göre değişen bilgi "enstitünüzün
  kuralı" diye yazılır, sayı ancak örnek olarak ve kurum adıyla verilir.
- "Daha iyi yazarsınız", "tezinizi hızla bitirin" gibi kanıtı olmayan söz verilmez. Kanıt neyi gösteriyorsa o yazılır.
- Benzerlik oranı intihal ölçüsü gibi anlatılmaz.
- Örnek metin uydurma ve kurgu olduğu belli olmalıdır; gerçek karar, kişi ya da eser anılmaz.

## Kabul ölçütü

`pnpm check:text` temiz; yolculuğun her aşamasından en az bir rehber adımına bağlantı var; her sayı kaynaklı.
