# tez-danismani: üniversite seçiminin tarayıcı kaydı ve veri şemasındaki iki eksik

Durum: **bekliyor**. Tarih: 30 Aralık 2026. Kime: hukuk-uyum (birinci bölüm), üniversite verisi uzmanı (ikinci bölüm).

Yol haritasının kuruluşunda üniversite, enstitü ve anabilim dalı sorularının yeri ve kaydı hazırdır. Veri
(`content/kurum/`, ADR-0050) depoya girene kadar bu üç soru **görünmez** ve aşağıdaki kayıt **yazılmaz**.

## 1. Hukuki metin (hukuk-uyum)

`content/hukuki/tr/cerezler.md` tablosuna, üç soru açılmadan önce:

| Anahtar | Ne işe yarar | Nerede ve ne kadar kalır |
|---|---|---|
| kazu.kurum.v1 | Yol haritanızı kurarken seçtiğiniz üniversite, enstitü ve anabilim dalı; size üniversitenizin kuralını göstermek için. Hesabınıza kaydedilmez, yapay zekâ sağlayıcısına gönderilmez ve indirdiğiniz yedek dosyasına girmez | localStorage; siz seçimi boşaltana ya da tarayıcı verilerini silene kadar |

`docs/kvkk/envanter.md` satır 32'deki tarayıcı kayıtlarına aynı anahtar eklenir. Anahtar o güne kadar
`apps/web/test/cerez-anahtarlari.test.ts` içindeki `BEKLEYEN` listesindedir.

## 2. Veri şeması (üniversite verisi uzmanı)

1. `ListeUniversitesi` içinde kimlik yoktur (`ad`, `tur`, `sehir`, `site`, `kural`). Kuralı okunmamış üniversiteyi
   saklamak için elde yalnız `ad` vardır; ad değişirse seçim düşer. Kalıcı bir kimlik ya da eski adlar listesi gerekir.
2. `anabilim-dali` katmanı vardır, ama anabilim dalı listesi ve `kural()` işlevinde anabilim dalı parametresi yoktur.
   Soru bu yüzden serbest metindir ve şimdilik hiçbir kuralı değiştiremez.
