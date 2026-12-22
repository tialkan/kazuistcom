# İstek: Kazu geri bildirimi için hukuki metinler (hukuk-uyum)

- İsteyen: orkestra, 23 Aralık 2026, ADR-0041
- Durum: taslaklar yazıldı, Tarık onayı bekliyor (ayrıntı sonda)

`/kazu` ve `/kazu/yol` sayfalarında "Kazu'ya sor" düğmesi, öğrencinin yazdığı alanları ya da açık bölümü tarayıcıda
maskeleyip kullanıcının OpenRouter anahtarıyla doğrudan sağlayıcıya gönderir. Kazuist sunucusu metni görmez.

Güncellenmesi istenenler:

1. `content/hukuki/tr/yapay-zeka.md`, BYOK bölümü: bugünkü metin yalnız `/ara` akışını ("sunucu maskeler, imzalı paket
   döner") anlatıyor. Kazu akışında maskelemeyi tarayıcı yapar ve paket yoktur.
2. Aynı belge: Kazu'nun ne yaptığı ve yapmadığı (metin yazmaz, kaynak önermez), kullanım beyanı taslağı.
3. `content/hukuki/tr/aydinlatma.md` ve `docs/kvkk/envanter.md`: cihazda tutulan taslak, yol haritası ve kullanım kaydı.
4. Ad tanıyıcının sınırı: görüşülen kişilerin ve üçüncü kişilerin adları maskelenmeyebilir; kullanıcıya düşen dikkat.

Metinlerin yayımlanması Tarık'ın onayındadır.

## Durum (hukuk-uyum, 23 Aralık 2026)

Taslaklar yazıldı, sürüm 2026-12-23.1. Yayım Tarık'ın onayını bekler.

1. Yapıldı. `yapay-zeka.md` 3. ve 4. bölümler: Kazu akışında maskelemeyi tarayıcı yapar, imzalı paket yoktur, istek
   sunucudan geçmez. Program, yarıyıl ya da çalışma türünün de gittiği yazıldı; önizleme artık bunu da gösterir.
2. Yapıldı. `yapay-zeka.md` 1. bölüm (ne yapar, ne yapmaz) ve 5. bölüm (kullanım kaydı, beyan taslağı).
3. Yapıldı. `aydinlatma.md` 2. bölüm, `cerezler.md` tablosu ve `docs/kvkk/envanter.md` satır 32 ve 33.
4. Yapıldı. `yapay-zeka.md` 3. bölüm "Maskelemenin yakalayamadıkları"; kısa uyarı `aydinlatma.md`'de.

- `acik-riza.md` değişmedi: Kazu'nun ilk kullanım onayı `consents` tablosuna yazılmaz, bilgilendirme teyididir.
- Ücretsiz model: metin ADR-0041 madde 6'ya göredir (baştan kapalı, ayrı onayla açık). `packages/i18n/tr/byok.json`
  `ucretsiz.metin` hâlâ yayımlanmamış metni bütünüyle dışlıyor; arayüz metinlerini orkestra işler.
- Açık, bu isteğin dışında: metinler platform yapay zekâsını sunmaya devam ediyor, karar ise ilk yayında yalnız BYOK
  (review.md H2).
