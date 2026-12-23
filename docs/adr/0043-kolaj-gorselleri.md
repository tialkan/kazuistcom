# ADR-0043: Site genelinde kolaj görselleri, Midjourney çıktısı üründe

- Tarih: 2026-12-23
- Karar kodu: K-15'in görsel maddesini değiştirir
- Kaynak: Tarık'ın 23 Aralık 2026 tarihli isteği: "site genelinde midjourney hesabım sayeseinde sanatsal dokunuşlar da
  yapmalısın dekupe kolaj assetler ile bol bol"
- Durum: Kabul edildi (Tarık İsmet Alkan, 23 Aralık 2026, sohbette: "ADR-0043'ü onaylıyorum")
- Yerine geçtiği: ADR-0034 seçenek B (yalnız dekoratif kolaj ve karşılama sahnesi için); review.md F2'yi kapatır
- İlgili kararlar: ADR-0015, ADR-0019, ADR-0040; plan 12 madde 7

## Karar

1. Dekoratif kolajlarda ve karşılama sahnesinde Midjourney çıktısı kullanılabilir. Simge, favicon, paylaşım kartı,
   meslek avatarı ve Kalemcik için ADR-0034 seçenek B sürer: bunlar marka değeri taşır.
2. Üretimi yalnız Tarık kendi oturumunda yapar. Ajan Midjourney'e tarayıcıyla girmez, istem göndermez; istemi yazar,
   indirilmiş dosyayı keser ve yerleştirir.
3. Görünüm: baş nesne renkli, yardımcı nesneler tek mürekkeple noktalı baskı (lacivert ya da siyah), elle kesilmiş kâğıt
   kenarı, arkada düz renk kâğıt. Renkler karşılama sahnesinden gelir ve yalnız kolajın içinde kalır; arayüzün tek vurgu
   rengi lâl olarak kalır.
4. Kolaj süstür: boş `alt`, düşük yükleme önceliği, belirtilmiş ölçü. Bilgi ve mizah iddiası taşımaz. Gerçek kişi, kurum
   amblemi, marka ve yazı bulunmaz.
5. ADR-0040 madde 1'deki sadelik yazı alanı için sürer: editörde, onay kutusunda ve gönderim önizlemesinde kolaj yoktur.
   Kolaj giriş ekranlarında ve aşama başlıklarında durur; Kazu'nun küçük yüzü kendi sözünün yanındadır.
6. Kaynak PNG'ler depoya girmez. Kesim, sahne düzeni ve üretim betikleri `docs/tasarim/kolaj/` altındadır.

## Lisans ve koşullar

Midjourney koşulları 23 Aralık 2026'da `docs.midjourney.com` üzerinden açıldı; sayfada "Version Effective Date: May 27,
2026" yazıyordu. Metnin tamamı hukuki olarak incelenmedi; yalnız şu cümleler arandı ve okundu:

- Otomatik araçla erişim ve üretim yasaktır (madde 2'nin nedeni).
- Üretilen varlıklar, yasanın izin verdiği ölçüde kullanıcınındır.
- Yıllık geliri 1.000.000 ABD dolarını aşan şirket ve çalışanları için sahiplik "Pro" ya da "Mega" plana bağlıdır.
  Hesabın planı ve şirketin bu eşiğe göre durumu doğrulanmadı.
- Herkese açık alanda paylaşılan içerik başkalarınca kullanılıp yeniden karıştırılabilir.

Münhasır telif hakkı ileri sürülüp sürülemeyeceği açıktır (`docs/hukuk/midjourney-telif.md`). Depo herkese açık ve
Apache-2.0 lisanslıdır; görsellerin bu lisansın dışında tutulup tutulmayacağı ayrıca kararlaştırılmalıdır.

## Kaynak dosyalar

Nesneler Tarık'ın bilgisayarındaki `ajan-nesneleri.zip` ve `sunum-nesneleri.zip` dosyalarındandır. Dosya adları bunların
önce başka bir sunum için üretildiğini düşündürüyor; yeniden kullanım Tarık'ın onayındadır. İstemler Tarık'ın Midjourney
hesabındadır, buraya kopyalanmadı.

## Sonuçlar

- Karşılama sahnesiyle iç sayfalar aynı dünyadan görünür; `/kazu` sitenin yazı tipi ve renklerine geçer.
- Aynı nesneyi başka biri de kullanabilir. Bir görsel çizere yaptırılırsa sahne betiğinde tek dosya değişir.
- `/` ve `/lansman` bu ADR ile değişmez.
