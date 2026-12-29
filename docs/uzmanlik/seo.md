# SEO ve keşfedilebilirlik: uzmanlık dosyası
Okuma tarihi: 25.12.2026. Kapsam: lisansüstü öğrencinin aramaları, Google ve Bing kuralları, yapay zekâ botları, /kazu gibi tarayıcı içi aracın dizine girmesi.
Arama hacmi ölçülmedi: hacim veren resmî bir kaynağa hesapsız erişim yok. Aşağıda hiçbir hacim rakamı bulunmaz; öncelik, görünen sonuçların kalitesine göre verildi.

## Bağlayıcı bilgiler (kaynaklı, karar verdiren)

**Sorgu kümeleri ve bugün görünenler**
Yöntem sınırı: sonuçlar ABD konumlu bir arama aracından alındı, Türkiye'deki Google sıralaması değildir. "Kim görünüyor" bilgisi yön gösterir, sıra göstermez.
| Küme | Görünen sonuç (alan adı örneği) | Kötü cevaplanan soru | Karar |
|---|---|---|---|
| tez savunması soruları | Tutanak ve jüri formları (gazi, etu, gtu); akademikhukuk.org; recapio.com özeti (açıldı, hizmet kapanmış) | "Jüri ne sorar, nasıl cevaplarım?" | 1. sayfa |
| tez izleme raporu | Enstitülerin boş formları (ktun, medipol, erciyes) | "Rapora ne yazılır?" | 2. sayfa |
| tez konusu seçme | Enstitü sayfaları (selcuk, ktu, msgsu), dergipark.org.tr makaleleri, boenstitu.com | "Konuyu araştırma sorusuna nasıl çeviririm?" | 3. sayfa |
| tez önerisi örneği | Üniversite PDF ve DOCX kılavuzları (erciyes, selcuk, cag) | "Doldurulmuş, açıklamalı örnek" | 4. sayfa |
| yapay zekâ ile tez | Beyan formu ve usul esasları (comu, ankara, gaziantep), gazete haberleri | "Neyi, nasıl beyan ederim?" | 5. sayfa; kurum formuna bağlanır |
| literatür taraması | acikders.ankara.edu.tr ders notları, dergipark.org.tr, lilys.ai | Anlatım var, uygulama örneği az | Mevcut tez rehberine bölüm |
| tez yazım kılavuzu | Her üniversitenin kendi PDF'i (inonu, marmara, sabanciuniv) | Boşluk yok; doğru cevap kurumun belgesidir | Yarışma; doğru kılavuzu bulduran sayfa |
- İlk üç sayfanın içeriği `packages/i18n/tr/kazu.json` `yol.asama.*` altında hazırdır, ama bugün yalnız tarayıcıda oluşur (aşağıda).

**Google: içerik ve yapay zekâ**
- Yapay zekâ ile üretmek tek başına yasak değildir; değer katmadan ölçekli sayfa üretmek kötüye kullanım sayılır. Yayımdan önce elle denetim, başlık ve açıklama dahil, istenir [K1]. Ürün etkisi: üniversite ya da bölüm adı değiştirilerek çoğaltılan "X üniversitesi tez konusu" sayfaları açılmaz.
- Google içerikte kim, nasıl ve neden sorularının cevabını arar; tarihi değiştirerek taze göstermeyi uyarı işareti sayar [K2]. Rehberde imza, kaynak ve gerçek güncelleme tarihi bulunur.

**Google: yapılandırılmış veri**
| Tür | Bugünkü durum | Karar |
|---|---|---|
| FAQ | Zengin sonuç 7.5.2026'da kalktı, belgesi 15.6.2026'da silindi [K3] | Eklenmez |
| HowTo | Galeride yok [K4] | Eklenmez |
| WebSite | Site adını bildirmenin yolu; yalnız ana sayfada, `name` ve `url` ile [K31] | Ana sayfaya eklenir |
| SearchAction | Site içi arama kutusu 29.11.2024'te kalktı [K3] | Eklenmez |
| Course info, learning video, practice problems | Kaldırıldı [K3] | Eklenmez |
| Education Q&A | Yalnız bilgi kartı; Türkçe yok [K5] | Eklenmez |
| Course list | En az üç kurs, yalnız İngilizce [K6] | Uygun değil |
| Software app | `aggregateRating` ya da `review` zorunlu [K7] | Gerçek puan olmadan eklenmez |
| Breadcrumb, Article, Organization | Galeride duruyor [K4] | Eklenir; başka tür yok |

**Yapay zekâ özetlerinde görünme**
- Google'ın koşulu üçtür: sayfa dizinde, alıntılanabilir (snippet) ve Search Console'daki üretken yapay zekâ ayarında dahil olmalı. Özel şema, markdown kopyası, metni parçalama ya da ideal uzunluk yoktur [K8].
- Bu ayar öntanımlı "Include" gelir; sıralamayı ve model eğitimini etkilemez, değişiklik birkaç günde yansır [K9]. `Google-Extended` engeli aramadan ya da özetten çıkarmaz; bunu `nosnippet`, `max-snippet`, `data-nosnippet` yapar [K10].
- `llms.txt`: Google Search kullanmadığını yazıyor [K8]. Chrome Lighthouse'un deneysel "Agentic Browsing" bölümü dosyanın varlığını denetler; aramaya etkisinden söz etmez [K11]. OpenAI, Anthropic, Perplexity ve Bing'in okuduğum bot sayfalarında bu dosyayı kullandıklarına dair bir beyan görmedim. Karar: dosya doğru tutulur, ama iş önceliği almaz.
- Bing: kritik metin istemci tarafı işlemenin arkasında kalmamalı, bilgi sayfanın üstünde olmalı, bir adres tek konuya odaklanmalı; `noarchive` Copilot'ta kullanımı engeller [K12]. Bing Webmaster Tools, Copilot'taki alıntı sayısını gösteren bir rapor verir (genel önizleme) [K13].

**Yapay zekâ botları (resmî adlar)**
| Şirket | Eğitim | Arama ve alıntı | Kullanıcı isteği (robots.txt çoğunlukla bağlamaz) |
|---|---|---|---|
| OpenAI [K14] | GPTBot | OAI-SearchBot | ChatGPT-User |
| Anthropic [K15] | ClaudeBot | Claude-SearchBot | Claude-User (robots.txt'e uyar) |
| Perplexity [K16] | yok | PerplexityBot | Perplexity-User |
| Google [K17][K18] | Google-Extended (bot değil, belirteç) | Googlebot | Google-Agent, Google-GeminiNotebook |
| Apple [K19] | Applebot-Extended (belirteç) | Applebot | yok |
| Amazon [K20] | Amazonbot (eğitimde kullanılabilir) | Amzn-SearchBot | Amzn-User |
| Meta [K21] | meta-externalagent | meta-webindexer | meta-externalfetcher |
| Mistral [K22] | MistralAI-Training | MistralAI-Index | MistralAI-User |
| Common Crawl [K23] | CCBot | yok | yok |
- robots.txt değişikliği OpenAI, Amazon ve Meta'da yaklaşık 24 saatte yansır [K14][K20][K21]. Kendi grubu olan bot `*` grubunu okumaz; her grupta özel yollar yinelenir (kod bunu doğru yapıyor, `kurallar.ts:29`).

**IndexNow ve Bing**
- IndexNow uçları: Bing, Yandex, Seznam, Naver, Yep, Internet Archive, Amazonbot; Google listede yok [K24]. Anahtar 8 ile 128 karakter, kökte `.txt`; tek POST'ta en çok 10.000 adres; dizine girme sözü verilmez [K25].
- Bing toplu gönderim yerine değişiklik anında gönderimi önerir [K12]. Site haritasında `lastmod` işe yarar, `changefreq` ve `priority` okunmaz [K26].

**Search Console: ilk gün** [K27]
1. Alan adı mülkünü doğrula (DNS kaydı; Tarık yapar). 2. `sitemap.xml` gönder. 3. Ana sayfa, `/kazu`, `/kazu/yol` ve üç yeni sayfa için URL denetimi: işlenmiş HTML'de h1 ve metin var mı. 4. Sayfa dizini raporunda "noindex" satırlarını beklenen listeyle karşılaştır. 5. Üretken yapay zekâ ayarının "Include" olduğunu gör [K9]. 6. Aynı site haritasını Bing Webmaster Tools'a ver.

## Yöntem ve iyi uygulama (nasıl yapılır, ölçütler)

**Tarayıcı içi araç nasıl dizine girer**
- Google JavaScript'i ayrı kuyrukta çalıştırır ve sunucuda oluşturmayı önerir; her bot JavaScript çalıştırmaz. İlk HTML'de `noindex` varsa sayfayı hiç işlemeyebilir [K28]. Bu yüzden `noindex` kaldırma sunucu HTML'inde yapılır, betikle değil.
- `/kazu` ve `/kazu/yol` için sunucuda oluşması gerekenler: tek h1; iki cümlelik ne işe yarar, kim için; aşamaların adı ve bir cümlelik açıklaması; ilgili rehbere `<a href>` bağlantıları; "metniniz bu tarayıcıda kalır" bilgisi. Öğrencinin durumu, editör ve yorumlar istemcide kalır.
- Teknik yol: sayfa bileşeni bu metni sunucuda basar, istemci bileşeni hazır olunca yalnız etkileşimli kısmı değiştirir. Botlara ayrı içerik verilmez; Bing bunu gizleme sayar [K12].
- `noindex` bırakılacak sayfa robots.txt ile kapatılmaz; kapatılırsa bot `noindex` etiketini göremez [K29].

**Sayfa kuralı**
- Başlık öğrencinin sorusudur, h1 ile aynı anlamdadır, marka sonda ve kısadır [K30]. Örnek: "Tez savunmasında jüri ne sorar? Sekiz soru ve cevap yolu".
- İlk 60 kelime sorunun cevabını verir; ardından adım ve örnek; sonda kaynak ve /kazu/yol'daki ilgili aşamaya tek bağlantı (kelime sınırı ekip ölçütüdür; dayanağı Bing'in bilgiyi üste koyma kuralıdır [K12]).
- Her sayfada görünen imza, güncelleme tarihi ve mevzuat dayanağı bulunur.

## Tuzaklar
- "Zengin sonuç alırız" diye FAQ ya da HowTo eklemek artık yalnız bakım yüküdür.
- Puan ya da yorum uydurarak Software app işaretlemek yanıltıcı yapılandırılmış veridir.
- `/kazu` dizine açılıp sunucu HTML'i boş kalırsa Bing ve yapay zekâ arama botları boş sayfa görür.
- Kullanıcı isteğiyle gelen botları robots.txt ile engellediğini sanmak: Perplexity-User ve Google-Agent genelde uymaz [K16][K18].
- Kılavuz sorgusunda üniversitenin belgesiyle yarışmak: öğrenci yanlış yılın kuralına uyar.

## Depoya etkisi (dosya yolu, bulgu, öneri; öncelik: yayını engeller, ilk sürümde olmalı, sonra)
| Yol | Bulgu | Öneri | Öncelik |
|---|---|---|---|
| `kazu/page.tsx:11`, `kazu/yol/page.tsx:10` | Asıl ürün `noindex, nofollow` | Yayın günü sunucu metniyle birlikte kaldır | yayını engeller |
| `kazu/_bilesen/YazimMasasi.tsx:76`, `Yol.tsx:85` | Sunucu HTML'i boş bir `div`; h1 ve metin yok | Yukarıdaki sunucu metni | yayını engeller |
| `(seo)/_seo/adresler.ts:34` | Site haritasında `/kazu` yok | `/kazu` ve `/kazu/yol` ekle (noindex kalkınca) | ilk sürümde olmalı |
| Bütün uygulama | Genel sayfaların hiçbiri `/kazu`'ya bağlantı vermiyor; yalnız /kazu ile /kazu/yol birbirine bağlı | Ana sayfa, menü ve /rehberler/tez'den `<a href>` | ilk sürümde olmalı |
| `content/rehberler/tez.json` | Rehber yalnız hukuk tezine göre | Alan bağımsız üç yeni sayfa: savunma, tez izleme raporu, konu | ilk sürümde olmalı |
| `apps/web/src` | JSON-LD hiç yok | Breadcrumb ve Article (rehberler), Organization ve WebSite (ana sayfa) | sonra |
| `(seo)/_seo/kurallar.ts:18` | Eğitim listesinde Applebot-Extended, Amazonbot, meta-externalagent, MistralAI-Training yok | Külliyat sayfaları açılacaksa ekle | sonra |
| `(seo)/_seo/kurallar.ts:24` | `/yonetim` yolu yok (review F7) | `/hesap/yonetim` ile değiştir ya da sil | sonra |

### Depodaki karara aykırı bulgular
- `plan.md:876` SearchAction istiyor; Google bu özelliği 29.11.2024'te kaldırdı [K3]. SearchAction çıkarılmalı, WebSite (`name`, `url`) kalmalı [K31].
- `plan.md:879` IndexNow'u günlük toplu gönderim diye yazıyor; Bing değişiklik anında gönderimi öneriyor [K12].
- `apps/web/public/llms.txt` ürünü hukuk araması diye tanıtıyor, `/kazu` ve tez danışmanlığını hiç anmıyor; ADR-0041'e aykırı. Dokuzuncu satırdaki "tek arama kutusu" da güncel değil (review F3).

## Kabul ölçütleri (bu alanda biten iş nasıl ölçülür; sayılabilir maddeler)
1. JavaScript kapalıyken `/kazu` ve `/kazu/yol` yanıtında 1 h1, en az 120 kelime görünür metin ve en az 3 `<a href>` bulunur.
2. Üretimde dizine açık her sayfa site haritasındadır; site haritasındaki `noindex` sayfa sayısı 0.
3. Ana sayfadan `/kazu`'ya en çok 1 tıklama.
4. JSON-LD içinde FAQPage, HowTo, SearchAction ve AggregateRating sayısı 0.
5. Üç yeni sayfanın her birinde imza, tarih ve en az 2 birincil kaynak vardır.
6. robots.txt testinde tablodaki arama botları 0 genel sayfada engellidir. `KAZUIST_DIZIN` kapalıyken her sayfa `noindex` verir, site haritası boştur ve robots.txt taramayı engellemez.
7. Yayından 14 gün sonra Search Console'da üç yeni sayfanın dizin durumu rapora yazılır; veri yoksa "ölçülemedi" denir.

## Doğrulanamadı
1. Arama hacmi ve Türkiye'deki gerçek sıralama. Sonuç sayfaları tek tek açılmadı; "kötü cevaplanan" yargısı sonuç başlığı ve türünden çıkarımdır. Doğrulama: Search Console verisi ya da Türkiye bağlantısıyla elle 7 sorgu ve ilk 5 sonucun okunması.
2. HowTo'nun kaldırılma tarihi: değişiklik günlüğünün okunan bölümünde görülmedi; galeride olmaması doğrulandı.
3. OpenAI, Anthropic, Perplexity ve Bing'in llms.txt okuyup okumadığı: resmî beyan bulunmadı, ikincil kaynaklar çelişkili.
4. Software app için puansız işaretlemenin Bing'de bir işe yarayıp yaramadığı: bakılmadı.

## Kaynaklar
Hepsi 25.12.2026'da okundu.
- K1 Google, Using generative AI content: https://developers.google.com/search/docs/fundamentals/using-gen-ai-content ; K2 Google, Creating helpful content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content ; K3 Google Search updates: https://developers.google.com/search/updates
- K4 Google, Search gallery: https://developers.google.com/search/docs/appearance/structured-data/search-gallery ; K5 Google, Education Q&A: https://developers.google.com/search/docs/appearance/structured-data/education-qa ; K6 Google, Course list: https://developers.google.com/search/docs/appearance/structured-data/course
- K7 Google, Software app: https://developers.google.com/search/docs/appearance/structured-data/software-app ; K8 Google, AI optimization guide: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide ; K9 Search Console Yardım, Search generative AI control: https://support.google.com/webmasters/answer/16908024
- K10 Google, Generative AI controls: https://developers.google.com/search/docs/fundamentals/gen-ai-controls ; K11 Chrome, Lighthouse agentic browsing scoring: https://developer.chrome.com/docs/lighthouse/agentic-browsing/scoring ; K12 Bing Webmaster Guidelines: https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a
- K13 Bing Blogs, AI Performance: https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview ; K14 OpenAI, Crawlers: https://developers.openai.com/api/docs/bots ; K15 Anthropic Destek, Crawler sayfası: https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler
- K16 Perplexity, Crawlers: https://docs.perplexity.ai/guides/bots ; K17 Google, Common crawlers: https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers ; K18 Google, User-triggered fetchers: https://developers.google.com/crawling/docs/crawlers-fetchers/google-user-triggered-fetchers
- K19 Apple, Applebot: https://support.apple.com/en-us/119829 ; K20 Amazon, Amazonbot: https://developer.amazon.com/amazonbot ; K21 Meta, Web crawlers: https://developers.facebook.com/docs/sharing/webmasters/web-crawlers
- K22 Mistral, Robots: https://docs.mistral.ai/robots ; K23 Common Crawl, CCBot: https://commoncrawl.org/ccbot ; K24 IndexNow, arama motoru listesi: https://www.indexnow.org/searchengines.json
- K25 IndexNow, FAQ: https://www.indexnow.org/faq ; K26 Bing Blogs, Sitemaps in AI-powered search: https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search/ ; K27 Google, Search Console start: https://developers.google.com/search/docs/monitor-debug/search-console-start
- K28 Google, JavaScript SEO basics: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics ; K29 Google, Block indexing: https://developers.google.com/search/docs/crawling-indexing/block-indexing ; K30 Google, Title links: https://developers.google.com/search/docs/appearance/title-link
- K31 Google, Site names: https://developers.google.com/search/docs/appearance/site-names
