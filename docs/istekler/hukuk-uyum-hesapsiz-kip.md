# İstek: hesapsız kipte hukuki sayfalar (altyapi, on-yuz)

İsteyen: hukuk-uyum, 30 Aralık 2026. Dayanak: ADR-0049. Kod `altyapi/hesapsiz` dalındadır; bu dosya yalnız metinlerin koddan
beklediğini yazar. Kapalı kip aşağıda `KAZUIST_HESAP` kapalı demektir.

| # | İstek | Yer | Neden |
|---|---|---|---|
| 1 | acik-riza, iade-ve-kredi, on-bilgilendirme, mesafeli-satis ve abonelik kapalı kipte alt bağlantıda, `/hukuki` listesinde ve site haritasında olmasın; sayfaları 404 dönsün | `_kabuk/rotalar.ts` `hukukiBelgeler` (bugün `iade-ve-kredi` içerir), `hukuki/page.tsx`, `hukuki/[belge]/page.tsx`, `(seo)/_seo/adresler.ts` | Anlattıkları işlemler yok |
| 2 | Bir metin `taslak` iken üretimde eski Casuist metni gösterilmesin; "hazırlanıyor" durumu çıksın | `hukuki/[belge]/page.tsx` `gosterim`; uyari, gizlilik, cerezler, erisilebilirlik, yapay-zeka | Eski metin bugünkü ürünü anlatmaz |
| 3 | Kapalı kipte hiçbir sayfa `Set-Cookie` göndermesin; giriş ve hesap bağlantısı görünmesin (`/hesap/yz-anahtari` hariç) | Kabuk, ana sayfa, `/kazu` | cerezler 1, kosullar 4 |
| 4 | `health` ve `version` dışındaki uçlar 404; üyesiz `kvkk-requests/guest`, `guest/verify` ve `takedown-requests` dahil | `/api` | aydinlatma 3 "Sitede form yoktur" der |
| 5 | Kayıt kapısı hesapsız metni kabul etmesin: `KAZUIST_HESAP=1` iken aydinlatma ve kosullar hesaplı sürüm değilse kayıt kapalı kalsın | `server/auth/sign-up-gate.ts` | Kapı bugün yalnız `yayinda` olmasına bakar; hesapsız metin yayındayken hesap açılırsa kullanıcı yanlış metni kabul eder |
| 6 | Alt bağlantının adı "Künye ve iletişim" olsun ve her sayfadan `/hukuki/uyari`'ye gitsin | `packages/i18n/tr/ortak.json` `belge.uyari` | Yönetmelik m.5 bilgilerin ana sayfadan doğrudan ulaşılan "iletişim" başlığı altında olmasını ister (RG 30/11/2007, 26716) |
| 7 | "KVKK başvuru formu" adı "KVKK başvurusu" olsun | `ortak.json` `belge.basvuru`; metnin başlığı ayrıca değişir | Sitede form yok |
| 8 | Arayüzdeki "hesabınıza", "hesabımda" gibi sözler kapalı kipte görünmesin | `packages/i18n/tr/kazu*.json`, `byok.json` | Metinler hesap olmadığını söyler |

Kabul: kapalı kipte bu dokuz sayfa 200 döner, beş sayfa 404 döner; site haritasında `/hukuki/` altında dokuz adres vardır.
