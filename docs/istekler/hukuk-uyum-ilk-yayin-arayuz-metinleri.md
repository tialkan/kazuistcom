# İstek: hukuki metinlerle çelişen arayüz metinleri

İsteyen: hukuk-uyum, 25 Aralık 2026. Hukuki metinler yalnız kendi anahtarla çalışan ilk yayına göre düzeltildi (sürüm
2026-12-25.1). Aşağıdaki yerler başka ajanların; metinlerle aynı şeyi söylemeleri gerekir.

| # | Yer | Sahibi | Bugün | İstenen |
|---|---|---|---|---|
| 1 | `infra/backup/backup.sh` (`--keep-monthly 6`), `docs/runbook/yedek.md` | altyapi (yol haritası 2.1) | Silinen veri yedekte en çok altı ay | En çok 30 gün. Bitince `gizlilik.md` 3. bölümdeki işareti hukuk-uyum kapatır |
| 2 | `packages/i18n/tr/kazu.json` `hesap.silOnay` | tez-danismani | "altı ay" | Madde 1 bitince "en çok 30 gün" |
| 3 | `packages/i18n/tr/yazma.json` `sablon.adim1.gizlilik` | yazma | Kılavuz metninin maskelenip yapay zekâ sağlayıcısına gittiğini söylüyor | Platform yapay zekâsı kapalıyken kılavuz yükleme seçeneği gösterilmesin; dosya boşuna yüklenmesin |
| 4 | `packages/i18n/tr/ozet.json`, `/ara` özet alanı | casuist | Özetin yapay zekâ ile üretildiği özetin yanında yazmıyor | Özet başlığının altında tek cümle: "Bu özet yapay zekâ ile üretildi." |
| 5 | `docs/runbook/ihlal.md` 1. satır | altyapi | Olay kaydı depoda `docs/kvkk/ihlal-<tarih>.md` olarak açılır | Depo herkese açık; kayıt `docs/kvkk/ihlal-kayit-sablonu.md` ile şirket arşivinde açılsın, bildirim formunun adresi eklensin |
| 6 | Traefik erişim günlüğü | altyapi (yol haritası 2.1) | Açık olup olmayacağı yazılı değil | Karar ve süre yazılsın; açıksa envantere ve aydınlatma 2'ye IP satırı eklenir |
| 7 | `docs/istekler/tez-danismani-kurum-kurali-kaydi.md` (PR #145) | bilgi | Yeni kayıt `kazu.yz.kural.v1` | Karşılandı: `cerezler.md` 2, `aydinlatma.md` 2, `yapay-zeka.md` 1, envanter satır 32 ve 33. İstek dosyası dört cevap sayıyor; metinler koddaki beş cevaba göre yazıldı |

## Durum: altyapi maddeleri (25 Aralık 2026, dal `altyapi/kucuk-kurulum`)

- Madde 1 karşılandı: yedek en çok 21 gün, sağlayıcı kopyalarıyla birlikte en çok 30 gün.
- Madde 5 karşılandı: `docs/runbook/ihlal.md` şablona ve bildirim formuna bağlandı.
- Madde 6 karşılandı: erişim günlüğü kapalı, süre 0 gün.
- Metinlerde bundan sonra değişecekler: `docs/istekler/altyapi-yedek-ve-gunluk-hukuk-uyum.md`.
