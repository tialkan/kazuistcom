# Kişisel veri ihlali runbook'u

Kaynak: plan.md 5.6/10. Hukuki dayanak: 6698 sayılı KVKK md. 12/5 ve Kişisel Verileri Koruma Kurulu'nun 24.01.2019 tarihli ve 2019/10 sayılı kararı (ihlalin öğrenilmesinden itibaren en geç 72 saat içinde Kurul'a bildirim). Bildirim metni ve form hukuk-uyum ajanının `docs/kvkk/` belgeleriyle hazırlanır; bu runbook teknik akıştır. Kurum'a gönderim yalnız Tarık tarafından yapılır.

## Saat sıfır

İhlalin öğrenildiği an (ilk güvenilir işaret) T0 olarak UTC ve Türkiye saatiyle kayda geçer. 72 saat T0'dan sayılır.

## Adımlar

| Süre | Adım | Sorumlu |
|---|---|---|
| T0 + 1 saat | Olay kaydını şirket arşivinde aç (şablon: `docs/kvkk/ihlal-kayit-sablonu.md`; depo herkese açıktır, doldurulmuş kayıt buraya konmaz); Tarık'a haber | Nöbetçi |
| T0 + 4 saat | Sınırlama: sızan anahtarı iptal et ve yenile; ilgili oturumları düşür; saldırı yolunu kapat (uygulamayı bakım sayfasına almak dahil) | Altyapı |
| T0 + 24 saat | Kapsam: hangi veri kategorileri, kaç kişi, hangi zaman aralığı; loglar ve denetim kaydı (audit_log) | Altyapı ve hukuk-uyum |
| T0 + 48 saat | Bildirim taslağı: aşağıdaki formun alanlarına göre, `docs/kvkk/ihlal-kayit-sablonu.md` kaydından | Hukuk-uyum |
| T0 + 72 saat içinde | Kurul'a bildirim (Tarık), form: https://ihlalbildirim.kvkk.gov.tr/; bilgi tamamlanmamışsa eksikler sonradan tamamlanmak üzere bildirim yapılır | Tarık |
| Makul en kısa sürede | İlgili kişilere bildirim (kişiye ulaşılabiliyorsa doğrudan, değilse uygun yöntemle) | Tarık |
| Sonra | Kök neden, düzeltici önlemler, runbook güncellemesi | Hepsi |

## Teknik kontrol listesi

1. Kanıtı koru: önce sunucunun anlık görüntüsünü al, sunucuyu silme. Uygulama ve veritabanı günlüklerini dışa aktar
   (`docker logs --timestamps <konteyner>`; en çok 50 MB tutulur, yeniden dağıtımda silinir), `audit_log` ve `sessions`
   tablolarından ilgili aralığı ayır. Erişim günlüğü yoktur (`ilk-kurulum.md`, "Erişim günlüğü"); saldırı sürüyorsa orada
   yazan geçici ayar açılabilir. Anlık görüntü kişisel veri içerir: inceleme bitince silinir, süresi kayda yazılır.
2. Sırlar: `gitleaks git` ile depo; Coolify secret'ları; YZ sağlayıcı anahtarları; Cloudflare ve Coolify token'ları. Sızan her anahtar iptal edilir; geçmişten silmek yetmez.
3. Erişim: Coolify kullanıcıları, SSH anahtarları, veri tabanı rolleri gözden geçirilir.
4. Veri tabanı ve Valkey'in internete kapalı olduğu dışarıdan doğrulanır (`nmap -Pn -p 5432,6379 <ip>`).
5. Yedekler: `backup.sh snapshots` listesi beklenen saatlerle karşılaştırılır, `restore-test.sh` çalıştırılır. 21 günden
   eski yedek kendiliğinden silinir; kanıt olarak gerekiyorsa zamanlayıcı durdurulur ve bu, Tarık onayıyla kayda yazılır.
6. Kayıtlara kişisel veri yazılmaz; olay kaydında yalnız kategori ve sayı.

## Bildirim formu

| Ne | Adres |
|---|---|
| Kişisel Veri İhlal Bildirim Formu (internet) | https://ihlalbildirim.kvkk.gov.tr/ |
| Form kılavuzu | https://kvkk.gov.tr/SharedFolderServer/CMSFiles/369d954a-aaee-44ca-9ca6-105e8b4102f9.pdf |
| Kayıt şablonu | `docs/kvkk/ihlal-kayit-sablonu.md`; doldurulmuş kayıt şirket arşivindedir, depoya konmaz |

Adresler hukuk-uyum'un şablonundan alındı (25 Aralık 2026 okuması).

## İletişim

Kurul bildirimi, ilgili kişi bildirimi ve kamuya açıklama Tarık onayı olmadan gönderilmez.
