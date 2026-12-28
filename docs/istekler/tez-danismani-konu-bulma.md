# tez-danismani: konu bulma kaydı (`/kazu/konu`)

Durum: **işlendi** (28 Aralık 2026, tez-danismani/kisa-yol): iki satır yerinde, `BEKLEYEN` boş. Metinler taslaktır, onayı hukuk-uyum
ve Tarık'tadır. Kime: hukuk-uyum. Tarih: 27 Aralık 2026.

`/kazu/konu`, konusu olmayan öğrenciye yedi soru sorar ve en çok üç aday tutar. Yapay zekâ ve sunucu isteği yoktur. Yeni bir
tarayıcı kaydı açılır: `kazu.konu.v1`. Hukuki metinlere bu dalda dokunulmadı; cümleler aşağıda hazırdır.

`apps/web/test/cerez-anahtarlari.test.ts` içindeki `BEKLEYEN` listesi anahtarı bu dosyaya bağlar. Satır `cerezler.md`'ye girince
test düşer; anahtar o listeden silinir. **Liste boşalmadan site yayına açılmaz.**

## 1. `content/hukuki/tr/cerezler.md`, bölüm 2 tablosu (`kazu.yol.v1` satırından sonra)

| Anahtar | Ne işe yarar | Nerede ve ne kadar kalır |
|---|---|---|
| kazu.konu.v1 | Konu bulma sayfasındaki aday konularınız: yedi soruya yazdığınız yanıtlar (sizi şaşırtan şey, kimin sorunu olduğu, anlaşılamayan yanı, en yakın iki çalışma, ulaşabildiğiniz kaynak, süreniz ve bilginiz, araştırma sorunuz), sonraya bıraktığınız işler, işaretledikleriniz, en son kaldığınız soru ve yerinden çıkan yazılar (iki sekmede ayrı yazılan yanıtlar, yol haritanızdaki eski soru). Hesabınıza kaydedilmez, yapay zekâ sağlayıcısına gönderilmez ve yedek dosyasına girmez. Yalnız siz isterseniz araştırma sorunuz yol haritanıza yazılır; oradaki kopya yol haritanızın kurallarına uyar | localStorage; siz adayları ya da tarayıcı verilerini silene kadar |

## 2. `docs/kvkk/envanter.md`, satır 32 ("/kazu cihaz kayıtları"), `kazu.yol.v1` açıklamasından sonra

> kazu.konu.v1 (konu bulma: yedi soruya yanıtlar, en çok üç aday, sonraya bırakılan işler, işaretler, son kalınan soru ve
> yerinden çıkan yazılar; kişi adı yazılmaması istenir, öğrenci yine de ad yazarsa üçüncü kişi verisi yalnız cihazda ve indirdiği
> Word dosyasında kalır; hesap kopyasına, yedek dosyasına ve sağlayıcıya gitmez; öğrenci isterse yalnız araştırma sorusu
> kazu.yol.v1'e yazılır)

## Dayanak

| Söz | Kanıt |
|---|---|
| Hesaba, sağlayıcıya ve başka bir yere gitmez | `kazu-konu.spec.ts` (bütün istekler), `konu.test.ts` (izinli içe aktarma listesi) |
| Yedek dosyasına girmez | `kazu-konu.spec.ts` |
| Soru yalnız istenince, dolu alana sorularak yazılır | `konu.test.ts`, `kazu-konu.spec.ts` |

İki sekmede birbirini görmeden aday eklenirse kayıtta geçici olarak üçten çok aday bulunabilir; hiçbiri silinmez, yenisi eklenemez.
