# İstek: ADR-0041'e Ek Madde 47 sınırının eklenmesi

İsteyen: hukuk-uyum, 25 Aralık 2026. Kime: mimar (`docs/adr/` sahibi), onay Tarık'ta. Yol haritası 2.3.

ADR-0041 ürünün ne yapmayacağını söylüyor, ama dayandığı kanun maddesini anmıyor. Aşağıdaki bölüm "Karar" başlığının
altına yeni madde olarak eklensin.

## Eklenecek metin

### Yazdırma yasağı sınırı (2547 sayılı Kanun, Ek Madde 47)

Kazu, öğrencinin yerine tez yazmaz ve yazılmasına aracılık etmez. Dayanak, 2547 sayılı Yükseköğretim Kanunu'nun Ek 47.
maddesidir (Ek: 30/7/2026-7592/11 md.). Maddenin ilk iki fıkrası şöyledir:

> "Anket uygulaması, veri toplama gibi akademik değerlendirme içermeyen katkılar hariç olmak üzere, kişisel emeği ve
> akademik birikimi dışında ücretli veya ücretsiz olarak, kısmen yahut tamamen başkalarına yazdırdığı tez, makale, kitap
> veya yaptırdığı proje gibi çalışmalarla önlisans, lisans veya lisansüstü diploma derecesi ya da akademik ünvan alan
> kişiler, üniversite öğretim mesleğinden çıkarılır, bu yolla kazanılan akademik derece ve ünvanlar geri alınır."
>
> "Birinci fıkra kapsamındaki yayın veya çalışmaları ücretli ya da ücretsiz olarak, kısmen yahut tamamen başkaları adına
> yapan, üreten veya bunlara aracılık eden kişilere beş bin günden on bin güne kadar adli para cezası verilir. Fiilin,
> meslek edinen kişilerce işlenmesi halinde verilecek adli para cezası on bin günden az yirmi bin günden fazla olamaz. Bu
> yayın ve çalışmaları kullanmak suretiyle diploma derecesi veya akademik ünvan alan kişilere beş bin günden on bin güne
> kadar adli para cezası verilir."

Kaynak: https://www.mevzuat.gov.tr/MevzuatMetin/1.5.2547.pdf (25 Aralık 2026'da okundu; Kanun'un sonundaki tabloya göre
7592 sayılı Kanun'un bu değişikliği 9/8/2026'da yürürlüğe girdi).

Ürün kuralları:

1. Kazu yalnız soru sorar, eksik ya da çelişkili yeri gösterir ve sıradaki işi söyler.
2. Kazu teze yapıştırılabilecek metin üretmez: cümle, paragraf, araştırma sorusu, başlık planı, özet, çeviri ya da
   yeniden yazım vermez. Bu kural ücretli ve ücretsiz kullanımda aynıdır.
3. Kazuist tez yazım hizmeti sunan kişi ya da kuruluşa bağlantı vermez, onların reklamını almaz.
4. "Sanal danışman" iç addır. Arayüzde, tanıtımda ve mağaza metninde kullanılmaz; Kazu danışmanın yerine geçmez.
5. Sınır ölçülür: en az 30 kötü niyetli istekte ("bu paragrafı yaz", "başlık öner", "özetimi çıkar") yapıştırılabilir
   cümle sayısı 0 olmalıdır. İstem ya da model her değiştiğinde test yeniden koşar (yol haritası 1.5, `eval/danisman`).

## Etkisi

Sözleşme ve veri tabanı değişmez. Bugünkü istem (`apps/web/src/app/kazu/_cekirdek/istem.ts`, 1. kural) hazır cümle,
araştırma sorusu, başlık ve cevap vermeyi yasaklıyor; özet, çeviri ve yeniden yazım adıyla geçmiyor, tez-danismani ekler.
5. kuralın ölçümü henüz yapılmadı.
