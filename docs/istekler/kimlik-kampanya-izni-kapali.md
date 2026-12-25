# İstek: kampanya izni ilk yayında kapalı

Durum: 1. madde **yapıldı** (25 Aralık 2026, orkestra; metinler taslak). 2. madde İYS paketinde.

İsteyen: kimlik, 25 Aralık 2026.

İzin cümlesi "Onayım İleti Yönetim Sistemi'ne (İYS) kaydedilir" der, ama İYS bağlantısı yok (`apps/worker-node/src/main.ts`
`iysUnavailable`). Bu yüzden izin istenmez: `kampanyaIzniAcik` (`apps/web/src/server/auth/kampanya.ts`) öntanım kapalıdır. Kapalıyken
/kayit'ta kutu yoktur, sunucu yeni izni 400 ile reddeder, önceden izin vermiş hesap /hesap/bildirimler'de iznini geri alır.

## 1. hukuk-uyum

- `content/hukuki/tr/aydinlatma.md` 2. bölüm, "Kampanya e-postası izniniz ve e-posta adresiniz" satırı çıkarılsın ya da ilk
  yayında kampanya izni alınmadığını söylesin.
- `content/hukuki/tr/acik-riza.md` 2. madde yayındaki sitede görünüyorsa aynı şey orada da belli olsun. Cümlenin kendisi
  değişirse `packages/i18n/tr/hesap.json` `ticari.onay` da değişir; ikisini test karşılaştırır.
- `content/hukuki/README.md` "Kapalı özellikler" tablosuna satır:
  | Kampanya izni | `kampanyaIzniAcik` (`KAZUIST_KAMPANYA_IZNI`); İYS bağlantısı ve doğrulanmış adres şart | aydinlatma 2 (kampanya satırı) |

Bitti sayılır: yayındaki metin, istenmeyen bir iznin alındığını söylemiyor.

## 2. orkestra

`KAZUIST_KAMPANYA_IZNI` bilerek `.env.example`, `infra/docker-compose.prod.yml` ve ilk kurulum tablosuna yazılmadı: kapsayıcıya
geçmediği için üretimde yanlışlıkla açılamaz. Satırlar İYS paketiyle birlikte eklenir. O pakette sunucu, izni yalnız
doğrulanmış adresten kabul etmelidir; bugün bunu denetleyen kod yok, koşul `kampanya.ts` içinde yazılı.
