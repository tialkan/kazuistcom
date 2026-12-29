# tez-danismani: konu bulma kaydı yedek dosyasına giriyor (hukuk-uyum)

Durum: **bekliyor**. Kime: hukuk-uyum. Tarih: 30 Aralık 2026.

`/kazu/konu` kaydı ve açılamayan kaydın kopyası artık öğrencinin indirdiği yedek dosyasına girer ve oradan açılır.
`cerezler.md` ise iki satırda "yedek dosyasına girmez" diyor. **Bu iki satır değişmeden bu özellik yayına açılmaz.** Yeni
tarayıcı kaydı yoktur; dosya öğrencinin cihazına iner, Kazuist'e gönderilmez. `docs/kvkk/envanter.md` satır 32 bu dalda güncellendi.

## `content/hukuki/tr/cerezler.md`, iki satırın tam metni

| Anahtar | Ne işe yarar | Nerede ve ne kadar kalır |
|---|---|---|
| kazu.konu.v1 | Konu bulma sayfasındaki aday konularınız: yedi soruya yazdığınız yanıtlar (sizi şaşırtan şey, kimin sorunu olduğu, anlaşılamayan yanı, en yakın iki çalışma, ulaşabildiğiniz kaynak, süreniz ve bilginiz, araştırma sorunuz), sonraya bıraktığınız işler, işaretledikleriniz, en son kaldığınız soru ve yerinden çıkan yazılar (iki sekmede ayrı yazılan yanıtlar, yol haritanızdaki eski soru, yedekten gelen farklı yanıtlar). Hesabınıza kaydedilmez ve yapay zekâ sağlayıcısına gönderilmez; indirdiğiniz yedek dosyasına girer. Yol haritanız yokken seçtiğiniz aday da burada işaretlenir, yol haritanızı kurunca orada bir kez önerilir. Yalnız siz isterseniz araştırma sorunuz ve şaşırtan şey, anlaşılamayan yanı, en yakın çalışmalar ile kaynak yanıtlarınız yol haritanızın boş yerlerine yazılır; oradaki kopya yol haritanızın kurallarına uyar (yedeğe ve saklıyorsanız hesaba girer, siz Kazu'ya sorarsanız yapay zekâ sağlayıcısına gider) | localStorage; siz adayları ya da tarayıcı verilerini silene kadar |
| kazu.konu.ayrilan.v1 | Konu bulma sayfasında açılamayan bir kayıt varken yeniden başlarsanız o kaydın olduğu gibi saklanan kopyası, ya da açtığınız yedekten gelen böyle bir kopya; kaybolmasın diye. Hesabınıza kaydedilmez ve yapay zekâ sağlayıcısına gönderilmez; indirdiğiniz yedek dosyasına girer | localStorage; siz "Kopyayı sil" diyene ya da tarayıcı verilerini silene kadar |

## Kanıt

| Söz | Sınayan |
|---|---|
| Yedeğe girer, boş tarayıcıda açılır | `kazu-konu-yedegi.spec.ts`, `konu-yedegi.test.ts` |
| İndirirken hiçbir istek gövdesi gitmez; üniversite kuralı cevabı dosyada yoktur | `kazu-konu-yedegi.spec.ts` |
