# Arayüz: uzmanlık dosyası
Okuma tarihi: 25.12.2026. Kapsam: uzun ve kaygılı süreç arayüzü, 375 px'te uzun metin editörü, yapay zekâ yanıtı ve metne bağlı yorum, kolaj dilinin sınırları.
WCAG hedefi, APG araç çubuğu ve radyo klavyesi, Core Web Vitals eşikleri `kalite-guvenlik.md` dosyasındadır; burada yinelenmez.

## Bağlayıcı bilgiler (kaynaklı, karar verdiren)

**Uzun süreç**
- Görev listesi, tek oturumda bitmeyen ya da sırası kullanıcıya bırakılan işler içindir; zorunlu sıralı hizmette önerilmez [K1]. Tez ikisinin arasıdır: aşama sırası yönetmelikle belirli, aşama içindeki işler serbesttir. Karar: üstte tek "Şimdi" kartı, altında görev listesi; ikisi aynı ağırlıkta durmaz.
- Satırın tamamı bağlantıdır, durum düğmeye benzemez; "Tamamlandı" zeminsiz düz metindir ki eksikler öne çıksın [K1]. Görev adı fiille başlar, durum sayısı az tutulur, liste her dönüş oturumunun başında gösterilir [K2].
- Uzun cevaplı bölümün bittiğine kullanıcı karar verir: "Bu bölümü bitirdiniz mi?" (evet / sonra döneceğim); bitmiş bölüm yeniden açılabilir [K2]. Ürün aşamayı kendiliğinden tamamlandı saymaz.
- Sayfa başına tek soru odaklanmayı kolaylaştırır; devam düğmesi "Devam" adını taşır, geri bağlantısı üstte durur ve önceki durumu korur [K3].
- İlerleme göstergesi: 32 deneyin meta analizinde sabit hızlı gösterge bırakmayı anlamlı azaltmadı, sonda yavaşlayan azalttı, sonda hızlanan artırdı [K4]. GOV.UK 12 adımlı göstergeyi kaldırınca tamamlama değişmedi [K3]. Karar: yüzde ve çubuk yok; "10 aşamadan 2.si" yeterli, çünkü aşama sayısı kesin (doktorada 10, yüksek lisansta 7; `yolculuk.ts:37-60`). Süre tahmini yazılmaz.
- Kaygılı kullanıcı: sıradaki adım ve süresi açık, eylemin sonucu belli, destek kolay bulunur, cevaplar gözden geçirilebilir; acele ettiren süre konmaz [K5]. Doğrulanmamış "süre geçti" uyarısı bu kuralın tam tersidir.
- Aynı süreçte verilen bilgi yeniden sorulmaz (3.3.7, A) [K6]: `konu.soru` sonraki aşamalarda dolu görünür.
- Boş durum: olumlu başlık, bir cümle neden, tek birincil eylem, çıkmaz yok [K7]. İki eşit seçenek boş durum değil seçim ekranıdır.

**375 px editör**
- Klavye açılınca öntanım `resizes-visual`: yalnız görsel alan küçülür, düzen değişmez [K8]; `position: fixed; bottom: 0` öğe klavyenin altında kalabilir. `resizes-content` düzeni de küçültür [K8].
- Destek: Chrome Android 108, Firefox Android 133, Safari iOS 27.3 (14.12.2026) [K9]. Safari desteği on bir günlüktür; eski iPhone için `visualViewport` yolu gerekir (Ağustos 2021'den beri yaygın) [K10]. Sabit öğeyi bu yolla taşımak kaydırırken titreyebilir [K10]: taşımak yerine yükseklik değişkeni verilir.
- Dokunma hedefi: en az 24x24 CSS px; daha küçüğü ancak merkezindeki 24 px çaplı daire komşusuyla kesişmiyorsa geçer; satır içi bağlantı istisnadır; 44 px AAA ölçütüdür [K11]. `docs/tasarim/yon.md:60` 44 px'i kendi kuralımız yapmıştır, geçerli olan odur.
- Odaklanan öğe sabit çubuğun altında tamamen kalamaz (2.4.11, AA); çözüm `scroll-padding` [K12].

**Yapay zekâ yanıtı ve yorum**
- Durum mesajı odağı taşımadan duyurulmalı; bekleme bittiğinde bitiş de duyurulmalı [K13]. Canlı bölge ilk HTML'de boş bulunur, öncelik `polite`; `assertive` yalnız acil hatada [K14].
- Akan metin canlı bölgeye yazılmaz: "Kazu okuyor" ve "Yorum hazır" tek durum bölgesinden duyurulur, odak düğmede kalır (ikincil [K15]). Akış sürerken yanıt kabı `aria-busy="true"` olur [K16]. Bugünkü `KazuyaSor` yanıtı topluca aldığı için doğru yoldadır; akışa geçiş ancak yanıt süresi ölçülüp gerekirse yapılır.
- Metne bağlı yorum: `<mark aria-details>` ve `role="comment"` ARIA 1.3 taslağındadır [K17]. CSS Custom Highlight API Haziran 2025'ten beri bütün güncel tarayıcılarda çalışır ama anlam taşımaz [K18]. Karar: erişilebilir kaynak, alıntılı yorum listesidir (bugünkü `<ol>` ve `<blockquote>`); işaretleme yalnız görsel ektir.

**Kolaj ve hız**
- LCP öğesi metinse gecikme oluşturma süresinden gelir; istemcide oluşan sayfada büyür [K19]. `/kazu` için en büyük kazanç görsel biçimi değil, h1'in sunucuda basılmasıdır.
- `fetchpriority="high"` en çok bir iki görselde işe yarar; LCP görseli lazy yüklenmez [K19]. Süs kolajında `low` doğrudur [K20].
- Medyan küçülme JPEG'e göre AVIF'te yaklaşık yüzde 50, WebP'de 30'dur [K21]. Aşama kolajlarının küçük boyu 8 ile 15 KB arasındadır; AVIF'e geçiş birkaç KB kazandırır, "sonra" işidir.
- Kendiliğinden başlayan, 5 saniyeden uzun ve başka içerikle birlikte görünen harekete durdurma yolu gerekir (2.2.2) [K22]; `prefers-reduced-motion` etkileşimle başlayan hareketin (2.3.3, AAA) yeterli tekniğidir [K23]. Yalnız sistem tercihine güvenmek 2.2.2 için yeterli sayılmamalı.

## Yöntem ve iyi uygulama (nasıl yapılır, ölçütler)
1. **Kurulum iki soru değil üç sorudur:** program, yarıyıl, "Hangilerini bitirdiniz?" (aşama listesi, işaret kutulu, "Hiçbiri" seçeneğiyle). Süre uyarısı ancak bundan sonra hesaplanır.
2. **Süre metni üç basamaklı:** öğrenci "bitirmedim" dediyse "Yönetmelikteki süre {n}. yarıyıl sonuydu. Enstitüden ek süre ve danışman durumunuzu sorun" ve sorulacak tek cümle; durum bilinmiyorsa kırmızı yok, "Bunu tamamladınız mı?" sorusu.
3. **"Şimdi" kartı bir düğme taşır:** "Sıradaki iş" metni o işin alanına götürür, alanı odaklar.
4. **Telefonda aşama içi:** önce tek soru ve alanı, sonra "Devam"; bütün alanlar "Hepsini göster" ile açılır. Masaüstünde bugünkü tek sayfa kalır.
5. **Editör 375 px:** panel kapalı başlar; editör odaktayken panel açılmaz, alt çubukta tek "Kazu" düğmesi durur; araç çubuğu tek satır, yatay kayar, düğme en az 44 px; kayıt durumu üst satırda kısa metinle ("Kaydedildi") görünür.
   Next.js: `export const viewport = { interactiveWidget: 'resizes-content' }` (kurulu sürümün tipinde var, `next/dist/lib/metadata/types/extra-types.d.ts:53`). `visualViewport` `resize` olayında `--kazu-gorunen` değişkeni yazılır; panel yüksekliği buna bağlanır.
6. **İptal:** "Vazgeç" sonrası durum bölgesi "Durduruldu. Metniniz değişmedi." der, odak "Kazu'ya sor" düğmesine döner.
7. **Yorumdan metne:** her yorumda "Metinde göster"; editörde seçim ve kaydırma, yol haritasında ilgili `textarea` odaklanır ve alıntı `setSelectionRange` ile seçilir.
8. **Terim:** Kazu ilk göründüğü yerde bir cümleyle tanıtılır: ne yapar, ne yapmaz, metin nereye gider.

## Tuzaklar
- Yüzde göstergesi: konu aşamasında aylarca aynı yerde duran çubuk umut kırar, kanıt da desteklemez [K4].
- Yanıtı `role="alert"` içine koymak ekran okuyucunun sözünü keser; yalnız hata için.
- Tam ekran katman (`position: fixed; inset: 0`) arkasındaki sayfayı kapatmaz: arkadaki bağlantılar klavyeyle hâlâ gezilir.
- Ekran görüntüsünü klavye kapalıyken almak: telefondaki asıl sorun klavye açıkken görünür.

## Depoya etkisi (dosya yolu, bulgu, öneri; öncelik: yayını engeller, ilk sürümde olmalı, sonra)

**Deneyimsiz öğrencinin ilk beş dakikasındaki beş sorun** (`/kazu` ve `/kazu/yol`; yollar `apps/web/src/app/kazu/` altındadır)
| # | Sorun | Kanıt | Öneri | Öncelik |
|---|---|---|---|---|
| 1 | Yanlış alarm: yol haritasını ilk açan 3. yarıyıl doktora ya da 2. yarıyıl yüksek lisans öğrencisi, danışmanı olsa bile "son süre geçmiş görünüyor. Enstitünüze hemen danışın" uyarısını görür | `_cekirdek/yolculuk.ts:81` hiçbir aşamayı işaretlemez, `:104-107` süreyi yine de hesaplar; metin `kazu.json:241`; davranışı `_cekirdek/__tests__/yolculuk.test.ts:64` bekliyor, düzeltme testi de değiştirir. Yalnız kod | Yöntem 1 ve 2 | yayını engeller |
| 2 | Girişte yol belirsiz: `/kazu` "Ne yazıyoruz?" diye sorar, seçili tür "Makale"dir; tez yol haritası h1'den önce, ikincil düğmeyle durur; Kazu'nun ne olduğu yazmaz; telefonda ilk yaklaşık 200 px kolajdır | `_bilesen/YazimMasasi.tsx:102,107-114,138,155`, `kazu.css:651-655`; ekran `yol-giris-375.jpg` | Tek h1, iki eşit kart: "Tezimde neredeyim?" (birincil) ve "Metin yazacağım"; kolaj telefonda metnin altında | ilk sürümde olmalı |
| 3 | "Sıradaki iş" tıklanmaz; telefonda on aşamalı liste çalışma alanından önce gelir, konu aşaması altı iş kutusu ve altı metin alanını üst üste dizer | `_bilesen/Yol.tsx:219-228,233-259,339-376`; ekran `yol-konu-375.jpg` | Yöntem 3 ve 4; telefonda liste kapalı `details` | ilk sürümde olmalı |
| 4 | Telefonda yazı alanı daralır: Kazu paneli açık başlar ve ekranın en çok yüzde 55'ini alttan örter; kayıt durumu gizlidir; dokuz düğmeli araç çubuğu satır kırabilir | `_bilesen/YazimMasasi.tsx:179`, `kazu.css:279-297,153-167`; `interactive-widget` ve `visualViewport` hiç kullanılmıyor. Yalnız kod; klavye açık durum görülmedi | Yöntem 5 | yayını engeller |
| 5 | Kazu'nun yorumu anahtar duvarına çarpar: OpenRouter'ı bilmeyen öğrenci tek cümle ve sayfadan çıkaran bir bağlantı görür; örnek yorum yok | `_bilesen/KazuyaSor.tsx:29`, `kazu.json` `sor.anahtarYok`. Yalnız kod | Boş durum: sabit bir örnek yorum, "anahtar nedir, ücreti kim öder" iki cümle, dönüşte aynı aşama açılır | ilk sürümde olmalı |

**Diğer**
- `apps/web/src/app/layout.tsx:30` her sayfayı `Kabuk` ile sarar, `kazu/` altında ayrı düzen yok; `kazu.css:3-7` kabuğun üstünü tam ekran örter (yalnız kod). Görünmeyen atlama bağlantısı, menü ve alt bilgi klavyeyle yine gezilir (review F1 ile aynı sınıf). Öneri: `/kazu` kabuksuz düzende açılsın ya da kabuk `inert` olsun. Yayını engeller.
- `_bilesen/KazuyaSor.tsx:113-116`: iptalde durum sessizce boşalır, "Vazgeç" düğmesi kaybolunca odak da kaybolur. İlk sürümde olmalı.
- `_bilesen/YazimMasasi.tsx:76`, `Yol.tsx:85`: sunucu HTML'i boş; LCP betiğe bağlı (`seo.md` ile aynı iş). Yayını engeller.
- `_kolaj/Kolaj.tsx:24-31`: `loading="lazy"` yok; ekran altındaki kolajlar (aşama, alt bilgi) için eklenmeli, girişteki için eklenmemeli. Sonra.

### Depodaki karara aykırı bulgular
- `docs/tasarim/yon.md:60` dokunma hedefini 44 px yazıyor; `kazu.css:161-167` araç düğmesi 5 px dikey iç boşlukla yaklaşık 30 px'tir (koddan hesap). WCAG'nin 24 px'ini geçer, kendi kuralımızı geçmez.
- review F5 (`sahne.ts:175`): hareketi azalt açıkken bulutlar durmuyor; 2.2.2 için durdurma düğmesi gerekir [K22].

## Kabul ölçütleri (bu alanda biten iş nasıl ölçülür; sayılabilir maddeler)
1. Yeni kurulan yolculukta, aşama durumu sorulmadan kırmızı süre metni sayısı 0 (yl, dr, drl için 1 ile azami yarıyıl arası birim testi).
2. `/kazu`'da 1 h1; birincil düğme sayısı 1.
3. `/kazu/yol`'da "Şimdi" kartından ilgili alana 1 dokunuş; 375 px'te ilk ekranda bu düğme görünür.
4. 375x667'de klavye açıkken en az 5 satır taslak görünür; iOS 27.3, daha eski bir iOS ve Android'de gerçek cihazla ekran görüntüsü.
5. Editör araç çubuğunda ve panel düğmelerinde en küçük hedef 44x44 px.
6. Kazu yanıtında başlama, bitme, iptal ve hata için 4 duyuru; VoiceOver ve TalkBack ile elle tutanak.
7. Klavyeyle `/kazu`'da görünmeyen öğeye düşen odak sayısı 0.
8. 5 deneyimsiz lisansüstü öğrenciyle oturum: "sıradaki işiniz ne?" sorusunu en az 4'ü 60 saniyede cevaplar (ekip ölçütü).

## Doğrulanamadı
1. Eksik ekran görüntüleri: `/kazu/yol` kurulum ekranı, editör ve paneli, KazuyaSor, 375 px'te aşama ayrıntısı, klavye açık durum. 1, 4 ve 5. sorunlar bu yüzden "yalnız kod"dur. Doğrulama: görüntü betiğine bu beş durum eklenir.
2. Araç çubuğu düğmesinin gerçek yüksekliği ölçülmedi, koddan hesaplandı.
3. `aria-details` ve `role="comment"` için ekran okuyucu desteği: okunan sayfada destek tablosu yok.
4. Meta analiz anket verisidir; aylar süren tez sürecine aktarımı çıkarımdır.
5. `prefers-reduced-motion` tek başına 2.2.2'yi karşılar mı: W3C sayfası bu soruya cevap vermiyor.

## Kaynaklar
Hepsi 25.12.2026'da okundu.
- K1 GOV.UK Design System, Task list: https://design-system.service.gov.uk/components/task-list/
- K2 GOV.UK Design System, Complete multiple tasks: https://design-system.service.gov.uk/patterns/complete-multiple-tasks/
- K3 GOV.UK Design System, Question pages: https://design-system.service.gov.uk/patterns/question-pages/
- K4 Google Research, İlerleme göstergesi meta analizi (2013): https://research.google/pubs/where-am-i-a-meta-analysis-of-experiments-on-the-effects-of-progress-indicators-for-web-surveys/
- K5 UK Home Office, Anxiety posteri: https://ukhomeoffice.github.io/accessibility-posters/anxiety
- K6 W3C, Understanding 3.3.7: https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html
- K7 Carbon, Empty states: https://carbondesignsystem.com/patterns/empty-states-pattern/
- K8 MDN, viewport meta: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport
- K9 MDN uyumluluk verisi 8.1.14 (24.12.2026): https://bcd.developer.mozilla.org/bcd/api/v0/current/html.elements.meta.name.viewport.interactive-widget.json
- K10 MDN, VisualViewport: https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport
- K11 W3C, Understanding 2.5.8: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- K12 W3C, Understanding 2.4.11: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
- K13 W3C, Understanding 4.1.3: https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html
- K14 MDN, Live regions: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- K15 Smashing Magazine (ikincil): https://smashingmagazine.com/2026/11/making-immersive-llm-chat-experiences-more-accessible/
- K16 MDN, aria-busy: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy
- K17 MDN, comment rolü: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/comment_role
- K18 MDN, CSS Custom Highlight API: https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API
- K19 web.dev, Optimize LCP: https://web.dev/articles/optimize-lcp
- K20 web.dev, Fetch priority: https://web.dev/articles/fetch-priority
- K21 MDN, Image types: https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types
- K22 W3C, Understanding 2.2.2: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- K23 W3C, Understanding 2.3.3: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
