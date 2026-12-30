# İstek: yedek süresi, silme listesi ve erişim günlüğü kararının metinlere işlenmesi

Durum (30 Aralık 2026): 1, 2, 3 ve arayüz metni yapıldı (envanter satır 29, 35 ve madde 7; `hesap.silOnay` "30 gün"). Açık kalan yalnız
4. sorudur: 5651, hesapta saklama açılmadan önce hukukçuyla kapanır (`docs/uzmanlik/hukuk-uyum.md` bölüm 6).

İsteyen: altyapi, dal `altyapi/kucuk-kurulum`, 25 Aralık 2026 (yol haritası 2.1). Dayanak:
`docs/istekler/hukuk-uyum-ilk-yayin-arayuz-metinleri.md` madde 1, 2, 5 ve 6. Hiçbiri bu dalın birleşmesini beklemez.

## hukuk-uyum

1. **Yedek süresi.** Bir yedek en çok 21 gün durur; bekleme payı 2 gün, sağlayıcının kendi kopyaları en çok 7 gün. Toplam 30
   günü aşan ayarla yedek çalışmaz (`infra/backup/lib.sh`, `check_retention`); CI her PR'da benzetir
   (`retention-test.sh`). `gizlilik.md` 3. bölümdeki işaretin ilk yarısı kapanabilir; ikinci yarısı (sağlayıcının ayrıca kopya
   tutup tutmadığı) sağlayıcı seçilince kapanır. Envanter satır 29'daki "6 aylık" döngü artık doğru değildir.
2. **Yeni kayıt: silme listesi.** Silinmesi istenen hesabın kimlik numarası (UUID), isteğin zamanı ve silinme zamanı,
   veritabanının dışında (sunucuda bir dosya ve şifreli yedek deposu) tutulur. Ad ve e-posta yoktur. Amaç: yedekten geri dönülürse
   hesabı yeniden silmek. Süre: silme tamamlandıktan 23 gün sonra listeden çıkar, yedekteki son kopyası en çok 2 gün ve
   sağlayıcı süresi kadar sonra gider. Envantere satır, gerekirse aydınlatmaya cümle.
3. **Erişim günlüğü.** Karar: kapalı, süre 0 gün. Gerekçe ve denetim komutu `docs/runbook/ilk-kurulum.md`, "Erişim günlüğü".
   Envanter açık madde 6 buna göre kapanır; IP satırı gerekmez.
4. **Soru.** 5651 sayılı Kanun ve yönetmelikleri Kazuist'e (hesapta belge saklama açıldığında da) trafik bilgisi tutma
   yükümlülüğü getiriyor mu? Bu konuda bir kaynak okumadım. Yükümlülük varsa karar 3 değişir.

## tez-danismani

`packages/i18n/tr/kazu.json` `hesap.silOnay` "altı ay" yerine "30 gün" diyebilir. Metin bugün gerçek süreden uzun söylüyor.
