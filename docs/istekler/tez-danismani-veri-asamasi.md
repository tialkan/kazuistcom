# tez-danismani: "Veri toplama ve çözümleme" aşamasının sakladıkları (yol haritası H7)

Durum: **yapıldı** (H8, `hukuk-uyum/tek-surum`). Kime: hukuk-uyum. Tarih: 26 Aralık 2026.

## Yeni depo anahtarı yok

Hepsi var olan `kazu.yol.v1` kaydının (localStorage) `alanlar`, `isler` ve `tamam` bölümlerine yazılır. Aynı kayıt indirilen
yedeğe girer. Hesapta saklama kapalıyken sunucuya gitmez; açılırsa yolculukla birlikte hesap kopyasına girer.

| Alan | İçerik | Biçim |
|---|---|---|
| `kur.yontem` | Yöntem ailesi: sayısal, nitel, karma, deney ya da metin | Sabit beş değerden biri; boş kalabilir |
| `veri.deneme` | Küçük denemede ne aksadı, ne değişti | Serbest metin |
| `veri.cozum` | Çözümleme adımları | Serbest metin |
| `veri.ulasilan` | Ulaşılan kayıt sayısı ve hedef | Serbest metin; ekranda "Katılımcı adı ya da cevabı yazmayın" yazar |
| `veri.saklama` | Ham verinin yeri, kimin eriştiği, ne zaman silineceği | Serbest metin; ekranda "Parola ve katılımcı listesi yazmayın" yazar |
| `veri.bulgu`, `veri.yorum` | İlk parçada verinin söylediği; öğrencinin yorumu (28 Aralık 2026) | Serbest metin; ekranda "Katılımcı adı ya da cevabı yazmayın" yazar |
| `veri.sapma` | Plandan ayrılınan yer, tarih ve neden | Serbest metin |
| `isler['veri.*']`, `tamam.veri`, `isler['kur.veri']` | İş ve aşama işaretleri; `kur.veri`, izinlerin bu aşama varken bitirildiğini söyler | İşaret |

Öğrenci sonradan "yalnız yayımlanmış metin" seçerse aşama gizlenir ama yazdıkları silinmez: kayıtta ve yedekte kalır.

## Nereye gitmez

Bu alanların hiçbiri ve yöntem ailesinin adı yapay zekâ sağlayıcısına gönderilmez. Aşamada "Kazu'ya sor" yoktur. Test:
`tests/e2e/specs/kazu-veri.spec.ts` (istek gövdesinde ve önizlemede
işaret sözcük aranır; yöntem ailesi varken ve yokken giden isteğin aynı olduğu karşılaştırılır; hesaba kaydetmemiş üyenin
sunucuya giden isteklerinde de aranır).

## Metinlerde gereken

- `content/hukuki/tr/cerezler.md`, `kazu.yol.v1` satırı: "çalışma alanınız" sözünden sonra "yönteminiz"; "Verinizin kaynağı"
  cümlesine "veri toplama ve çözümleme notlarınız (veriyi nerede sakladığınız dahil)".
- `docs/kvkk/envanter.md`, satır 32: aynı ekler. Araştırma verisinin kendisi sorulmaz; öğrenci yine de katılımcı adı yazarsa
  üçüncü kişi verisi yalnız cihazda ve indirdiği yedekte kalır.
- "Yapay zekâya ne gider" anlatan metinde bir şey değişmez.
