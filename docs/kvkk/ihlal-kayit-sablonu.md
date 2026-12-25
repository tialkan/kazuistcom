# Kişisel veri ihlali: kayıt şablonu ve bildirim formu

TASLAK, Tarık onayı bekliyor. Sürüm: 2026-12-25 (taslak 1). Uyum garantisi vermez. Teknik akış
`docs/runbook/ihlal.md` dosyasındadır; bu dosya kaydın ve bildirimin içeriğini verir.

**Doldurulmuş kayıt bu depoya konmaz.** Depo herkese açıktır; kayıt şirketin belge arşivinde tutulur. Kayda sızan
verinin kendisi, parola ya da anahtar yazılmaz; yalnız kategori ve sayı yazılır.

## Dayanak

Kişisel Verileri Koruma Kurulu'nun 24 Ocak 2019 tarihli ve 2019/10 sayılı kararı (kvkk.gov.tr/Icerik/5362, 25 Aralık
2026'da okundu):

- İhlal öğrenildiği tarihten itibaren gecikmeksizin ve en geç 72 saat içinde Kurul'a bildirilir. 72 saat haklı bir
  gerekçeyle aşılırsa gecikmenin nedeni bildirimle birlikte açıklanır.
- Bildirim "Kişisel Veri İhlal Bildirim Formu" ile yapılır. Bilgiler tamamlanmadıysa aşamalı olarak verilir.
- Etkilenen kişilere, belirlendikten sonra makul olan en kısa sürede haber verilir: iletişim adresi varsa doğrudan,
  yoksa web sitesi gibi uygun bir yolla.
- İhlalin bilgileri, etkileri ve alınan önlemler kayda geçirilir ve Kurul'un incelemesine hazır tutulur.

## Form ve sorumlular

| Ne | Değer |
|---|---|
| Bildirim formu (internet) | https://ihlalbildirim.kvkk.gov.tr/ |
| Form kılavuzu | https://kvkk.gov.tr/SharedFolderServer/CMSFiles/369d954a-aaee-44ca-9ca6-105e8b4102f9.pdf |
| Bildirimden sorumlu kişi | Tarık İsmet Alkan (docs/runbook/ihlal.md, "Adımlar") |
| Yedek sorumlu | {{IHLAL_YEDEK_SORUMLU}} |
| Barındırıcının haber vereceği adres | teknoloji@kulular.com |

## Kayıt şablonu

Alanlar Kurul formunun başlıklarını izler; bildirim bu kayıttan doldurulur.

| Alan | Değer |
|---|---|
| Kayıt numarası (yıl ve sıra) | |
| Kaydı açan ve açılış saati | |
| İhlalin başladığı tarih ve saat | |
| İhlalin sona erdiği tarih ve saat | |
| Tespit tarihi ve saati (T0; UTC ve Türkiye saati) | |
| Kurul'a son bildirim saati (T0 + 72 saat) | |
| Veri işleyen bildirdiyse: unvanı, tespit ve bildirim saati | |
| Kaynağı (yetkisiz erişim, siber saldırı, kayıp, ihmal, diğer) ve nasıl gerçekleştiği | |
| Etkisi (gizlilik, bütünlük, erişilebilirlik) | |
| Nasıl tespit edildiği | |
| Etkilenen kişisel veri kategorileri (docs/kvkk/envanter.md satır numarası) | |
| Etkilenen özel nitelikli veri kategorileri | |
| Etkilenen kişi ve kayıt sayısı; tahminse nedeni | |
| Etkilenen kişi grupları ve olası sonuçlar | |
| İhlalden önce alınmış önlemler | |
| İhlalden sonra alınan ve alınacak önlemler, tarihleriyle | |
| Kurul'a bildirim: tarih, saat, form numarası; 72 saat aşıldıysa nedeni | |
| Takip bildirimleri | |
| İlgili kişilere bildirim: tarih, yöntem, metnin kopyasının yeri | |
| Başka kurumlara bildirim (yurt içi ve yurt dışı) | |
| Kök neden ve kapanış tarihi | |

Bildirim yapılmasına gerek görülmeyen olay da kaydedilir ve gerekçesi yazılır.
