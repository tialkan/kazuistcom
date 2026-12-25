# Künye verisi: uzmanlık dosyası
Okuma ve ölçüm tarihi: 25.12.2026. Ölçümler tek ağdan, anahtarsız, 11:10 ile 11:15 arasında yapıldı; [Ö] etiketi kendi ölçümümüzdür.
Kapsam: tez için kaynak bulma ve künye doğrulama. Hukuk külliyatı (mevzuat, karar) kapsam dışıdır. CSL ve docx tarafı `yazma.md` dosyasındadır.

## Bağlayıcı bilgiler (kaynaklı, karar verdiren)

**Karar: üç sınıf**
| Sınıf | Kaynak | Üründe izin verilen |
|---|---|---|
| A. Resmî API, CORS açık | Crossref, doi.org, OpenAlex, DOAJ, OpenCitations | Tarayıcıdan tekil sorgu |
| B. API var, koşulu bizi bağlar | Semantic Scholar, Unpaywall | İlk sürümde yok |
| C. Otomatik erişim yasak, engelli ya da belirsiz | DergiPark, TR Dizin, YÖK Ulusal Tez Merkezi | Yalnız "aramayı orada aç" bağlantısı |

**A ve B sınıfı: erişim ve lisans**
| Kaynak | Anahtar ve ücret | Sınır | Lisans | CORS [Ö] |
|---|---|---|---|---|
| OpenAlex | Anahtarsız günde 0,10 USD, ağ başına; ücretsiz anahtarla 1 USD. Tekil kayıt 0, liste 0,0001, arama 0,001 USD [K1] | 10 istek/sn; anahtarla 30 [K1] | CC0 [K4] | açık |
| Crossref | Yok; `mailto` ile kibar havuz [K5] | DOI 5/sn, sorgu 1/sn, eşzamanlı 1; kibar havuzda 10, 3, 3 [K5] | Künye olgusal, CC0; özet hariç [K6] | açık |
| DOAJ | Aramada yok [Ö] | 2 istek/sn, en çok 5 kuyrukta [K7] | Dergi ve makale üstverisi CC0 [K8] | açık |
| OpenCitations | Belirteç önerilir, zorunlu değil [K9] | IP başına dakikada 180 [K9] | Doğrulanamadı | açık |
| Semantic Scholar | Anahtarsız havuz herkese ortak; anahtarla 1 istek/sn başlangıç [K10] | 429 sık [Ö] | Atıf zorunlu; veri CC BY-NC olabilir, ticari kullanım belirsiz [K11] | 200'de açık, 429'da başlık yok |
| Unpaywall | Gerçek e-posta zorunlu, yer tutucu 422 döner; yalnız Crossref DOI'si [K12] | Doğrulanamadı | Okunmadı | açık (422 yanıtında) |

- OpenAlex anahtarsız bütçesi "ağ" başınadır [K1]: aynı kampüs ağındaki öğrenciler 0,10 USD'yi paylaşır, bu da 100 arama eder. DOI ile tekil sorgu 0 USD olduğu için etkilenmez.
- OpenAlex'te `mailto` artık sınırı yükseltmez; `concepts` yerine `topics`, `host_venue` yerine `primary_location` kullanılır [K3].
- OpenAlex çok kullanıcılı uygulamaya da tek anahtar verir [K2]. Anahtar tarayıcıya konamaz; anahtarlı başlık araması sunucudan geçer, bu ADR-0041 madde 5 ile çelişir (metin sunucuya gitmez).

**C sınıfı: neden yalnız bağlantı ve hangi biçim**
- **DergiPark:** `User-agent: *` için `/search` ve `/tr/search` kapalıdır, arama API'si de buna dahildir [K13]. API yalnız adı sayılan yapay zekâ asistanlarının kullanıcı adına tekil sorgusuna açıktır; iki saniyede birden sık istek ve toplu çekme yasaktır [K14]. Sunucumuz bu listede değildir. Bağlantı: `https://dergipark.org.tr/tr/search?q=<sorgu>`; isteğe bağlı `field=title|abstract|keyword|author`, `mode=all|any|phrase`, `year_from`, `year_to`, `sortBy=date_desc`; `q` alanına DOI yazılınca makale bulunur [K14].
- **TR Dizin:** kullanım şartları sayfası yalnız KVKK aydınlatmasıdır, API ya da otomasyon hükmü yoktur [K15]. Arama API'si otomatik istemciye 403 verdi [Ö]. Bağlantı: `https://search.trdizin.gov.tr/tr/yayin/ara?q=<sorgu>&order=relevance-DESC&page=1&limit=20`; sorguyu taşıdığı tarayıcıda bir kez denendi [Ö].
- **YÖK Ulusal Tez Merkezi:** arama formu POST ile çalışır [K16], sorgu taşıyan tek GET denemesi 418 ile engellendi [Ö]. Arama ve tam metin için üyelik gerekmez; SSS'de otomasyon hükmü yoktur [K17]. Sorgu bağlantıyla taşınamaz: ekranda "Sorguyu kopyala" düğmesi ve `https://tez.yok.gov.tr/UlusalTezMerkezi/` bağlantısı yan yana durur.

**Türkçe kapsama ölçümü [Ö]**
Ölçüt sorgudan önce yazıldı: ilk 10 kayıtta başlık iki kavramı birden taşıyorsa "ilgili". S1 kira sözleşmesinin uyarlanması, S2 öğretmenlerin dijital okuryazarlığı, S3 hemşirelerde tükenmişlik. Hücre: toplam kayıt; ilk 10'da ilgili.
| Kaynak | S1 | S2 | S3 |
|---|---|---|---|
| DergiPark (izinli asistan yoluyla) | 14; 7 | 156; 6 | 254; 10 |
| OpenAlex | 429, bütün denemelerde | 9.009; 6 | 5.439; 10 |
| Crossref `query.bibliographic` | 5.738; 3 | 10.878; 0 | 1.089; 10 |
| DOAJ | 0 | 5; 1 | 7; 5 |
| Semantic Scholar | 66; 3 | 429 | 429 |
| TR Dizin, YÖK | ölçülmedi | ölçülmedi | TR Dizin 210 kayıt, ilgililik sayılmadı |

- Sonuç: Türkçe konu aramasında en isabetli yer DergiPark'tır ve ona yalnız bağlantı verilebilir. Crossref'te toplam sayı kapsama göstergesi değildir (S2: 10.878 kayıt, ilk onda 0 ilgili).
- OpenAlex'te Türkçe 2.413.938 kayıt vardır; 2020 sonrasında 328.862 kayıt DOI'li, 587.494 kayıt DOI'sizdir [Ö]. DOI'siz kayıt olağandır, uyarı nedeni değildir.
- OpenAlex'teki 554.096 Türkçe tez kurum arşivlerinden gelir; ilk 12 kaynak arasında YÖK yoktur [Ö]. "OpenAlex'te yok" sözü "tez yok" anlamına gelmez.

**Geri çekme ve dergi uyarısı**
- Retraction Watch verisi Crossref'tedir, her iş günü güncellenir; düzeltme ve endişe bildirimi kapsaması daha eksiktir [K18]. Crossref bunu kamusal kaynak diye duyurur [K19]; CSV deposunun README'sinde lisans adı yoktur [K20]. Bu yüzden CSV kopyalanmaz, DOI yanıtındaki alan okunur.
- Geri çekilmiş örnek DOI'de `api.crossref.org` ve doi.org CSL yanıtı `updated-by` alanını taşıdı (`type`, `label`, `source`, `updated`); OpenAlex `is_retracted: true` verdi [Ö]. OpenAlex bu alanı Retraction Watch, Crossref, PubMed ve başlıktan üretir [K21].
- YÖK ya da ÜAK'ın resmî yağmacı dergi listesi bulunamadı. Kaçırılmış dergi listesinin (Hijacked Journal Checker) lisansı yazılı değildir [K22]: yalnız bağlantı verilir. Think. Check. Submit. CC BY 4.0'dır, ana sayfasında Türkçe sürüm görünmez [K23]: soru listesi kaynak gösterilerek uyarlanabilir.

## Yöntem ve iyi uygulama (nasıl yapılır, ölçütler)

**"Yakın çalışma" alanı için en küçük doğru tasarım** (yazma.md'deki doi.org yoluyla aynı)
1. Yer: tarayıcı. Metin Kazuist sunucusuna gitmez. İstek yalnız "Künyeyi getir" düğmesiyle çıkar; yazarken istek atılmaz. Düğmenin yanında metnin Crossref'e gideceği yazar.
2. DOI yazıldıysa: `https://doi.org/<DOI>`, `Accept: application/vnd.citationstyles.csl+json`. Crossref DOI'si `api.crossref.org`, DataCite DOI'si `data.crosscite.org` adresine yönlenir; CORS bütün adımlarda açıktır [Ö]. CSP üç kökeni de ister; eksik köken tarayıcıda 404 değil ağ hatası görünür.
3. Alınan alanlar: `title`, `author`, `container-title`, `issued`, `type`, `DOI`, `updated-by`. Özet alınmaz (lisans dışı [K6]).
4. Başlık yazıldıysa: `api.crossref.org/works?query.bibliographic=<başlık>&rows=3`. Üç aday gösterilir, öğrenci seçer; kendiliğinden doldurulmaz.
5. Eşleşme: başlıklar `tr-TR` küçük harf, noktalama ve çift boşluk temizliğiyle karşılaştırılır. Tam eşitse "aynı başlık", değilse "benzer başlık, siz karar verin".
6. `updated-by` içinde `retraction` varsa künyenin üstünde: "Bu yayın geri çekilmiş görünüyor (kaynak: Crossref, tarih). Bildirimi açıp okuyun." `correction` için ayrı, sakin metin. Alan yoksa "geri çekilmemiş" denmez, hiçbir şey yazılmaz.
7. Bulunamadıysa: "Bu DOI kayıtlı değil. Rakamları kaynaktan kontrol edin." (404) ya da "Bu başlık Crossref'te bulunamadı. Türkçe yayınların çoğunda DOI yoktur; bu, çalışmanın olmadığı anlamına gelmez." Altında DergiPark, TR Dizin ve YÖK bağlantıları ile "Elle yazacağım".
8. 404 ya da ağ hatasında `https://doi.org/ra/<DOI>` bir kez sorulur: kayıt kurumunu (Crossref, DataCite, diğer) ya da DOI'nin olmadığını söyler [Ö]. Böylece "yanlış yazılmış" ile "künyesi buradan alınamıyor" ayrılır.
9. Hata: 429 ya da ağ hatasında bir kez, en az 2 saniye sonra denenir; ikinci hatada bağlantılar gösterilir. Öğrencinin yazdığı metin silinmez.
- Sonuç yerelde DOI anahtarıyla saklanır; aynı DOI ikinci kez sorulmaz. Geri çekme bilgisi 30 günden eskiyse teslim öncesi kontrolde yenilenir (süre ekip kararıdır, kaynağı yoktur).

## Tuzaklar
- Crossref `score` eşik olamaz: gerçek bir başlık 59,8 aldı, uydurma başlık yanlış bir makaleyle 63,2 aldı [Ö].
- Crossref `language` alanı boş ya da yanlış gelir (Türkçe makalede `en`) [Ö]; dil süzgeci kurulmaz.
- Semantic Scholar 429 yanıtında CORS başlığı yoktur [Ö]: tarayıcı bunu sınır aşımı değil ağ hatası görür.
- DOAJ ya da TR Dizin'de bulunmak olumlu işarettir; bulunmamak "yağmacı" demek değildir. Ürün hiçbir dergiye bu sıfatı vermez.
- Kullanıcının e-postası `mailto` ya da Unpaywall `email` alanına yazılmaz; kurumsal genel adres gerekir.
- YÖK ve TR Dizin engelini tarayıcı kimliği değiştirerek aşmak kaynak kaybı ve hukuki risktir; denenmez.

## Depoya etkisi (dosya yolu, bulgu, öneri; öncelik: yayını engeller, ilk sürümde olmalı, sonra)
| Yol | Bulgu | Öneri | Öncelik |
|---|---|---|---|
| `packages/i18n/tr/kazu.json` `yol.asama.konu.is.3` | "YÖK Ulusal Tez Merkezi'nde ... bakın" düz metin, bağlantı yok | Üç "orada aç" bağlantısı; YÖK için sorguyu kopyala | ilk sürümde olmalı |
| `apps/web/src/app/kazu/yol/**`, konu aşaması `yakin` alanı | Serbest metin; künye doğrulanmıyor | Yukarıdaki 9 adımlı tasarım | ilk sürümde olmalı |
| `apps/web/src/server/security-headers.ts:25` | `connect-src` yalnız OpenRouter'a açık | `https://doi.org`, `https://api.crossref.org`, `https://data.crosscite.org` (sahibi orkestra) | ilk sürümde olmalı |
| `services/worker-py/connectors/openalex.py` | `is_retracted` okunmuyor | Alanı ekle; sunucu yolu kullanılacaksa | sonra |
| `docs/kaynaklar/` | DOAJ, OpenCitations, doi.org için kaynak dosyası yok | doi.org dosyası; diğerleri kullanılırsa | ilk sürümde olmalı |

### Depodaki karara aykırı bulgular
- `docs/kaynaklar/openalex.md:18` eksik: yalnız istek/sn sınırını yazıyor. Bugünkü kullanım (DOI ile tekil kayıt) ücretsiz olduğu için sorun yok; başlık araması eklenirse belirleyici olan günlük USD bütçesi [K1] ve anonim aramanın 429 vermesidir [Ö].
- `docs/kaynaklar/crossref.md:16-17` güncel değil: lisansı "DOĞRULANMADI" diyor; artık doğrulandı: künye CC0, özet hariç [K6].
- Kapandı: `.claude/agents/veri-toplama.md:3` DergiPark ve TR Dizin'i bağlayıcı işi sayıyordu; 25.12.2026'da çalışma kopyasında "yalnız bağlantı" diye düzeltilmiş, henüz işlenmemiş (commit yok). DergiPark için dayanak robots.txt'tir [K13]; TR Dizin'in koşulu belirsizdir, tek denemede 403 verdi [Ö], yazılı koşul gelirse yeniden bakılır.

## Kabul ölçütleri (bu alanda biten iş nasıl ölçülür; sayılabilir maddeler)
1. Geçerli DOI ile künye en çok 1 kullanıcı isteğinde dolar; Kazuist sunucusuna giden istek sayısı 0 (ağ kaydıyla kanıt).
2. Geri çekilmiş sınama DOI'sinde uyarı görünür; geri çekilmemiş 5 DOI'de görünmez.
3. Olmayan DOI, künyesi alınamayan kurumun DOI'si, 429 ve çevrimdışı için 4 ayrı metin; bir DataCite DOI'si dolar ve 4 birim testi vardır; hiçbiri "böyle bir çalışma yok" demez.
4. Başlık aramasında en çok 3 aday; seçim yapılmadan 0 alan dolar.
5. DergiPark ve TR Dizin bağlantıları Türkçe karakterli 3 sorguyla açılıp sorguyu taşır; YÖK bağlantısında kopyala düğmesi vardır.
6. İstek adresinde ve gövdesinde e-posta, ad ve taslak metni bulunmaz.
7. Sunucudan DergiPark, TR Dizin ve YÖK'e giden istek sayısı 0.

## Doğrulanamadı
1. TR Dizin ilgililiği: API 403. Doğrulama: ULAKBİM'den yazılı API koşulu istemek ya da elle üç arama.
2. YÖK kayıt sayıları ve otomasyon hükmü: istek 418 ile engelli, SSS sessiz. Doğrulama: YÖK'e yazılı soru.
3. OpenAlex S1 ile Semantic Scholar S2 ve S3 sonuçları: anonim arama 429 verdi. Doğrulama: ücretsiz anahtarla aynı sorgu.
4. OpenCitations veri lisansı ve Unpaywall günlük sınırı: resmî sayfada görülmedi.
5. Retraction Watch CSV lisansı: README'de yok. Doğrulama: Crossref desteğine soru.
6. ÜAK'ın yağmacı dergi ölçütü: kılavuz PDF'i açılmadı; "resmî liste yok" bilgisi ikincildir.

## Kaynaklar
Hepsi 25.12.2026'da okundu.
- K1 OpenAlex, Authentication: https://help.openalex.org/api-reference/authentication ; K2 OpenAlex, Pricing: https://help.openalex.org/access/pricing/
- K3 OpenAlex, Deprecations: https://help.openalex.org/api/deprecations/ ; K4 OpenAlex robots.txt (CC0 beyanı): https://openalex.org/robots.txt
- K5 Crossref, Access and authentication (güncelleme 16.10.2025): https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/
- K6 Crossref, Metadata retrieval: https://www.crossref.org/documentation/retrieve-metadata/
- K7 DOAJ, API v4: https://doaj.org/api/docs ; K8 DOAJ, Terms: https://doaj.org/terms/
- K9 OpenCitations, Index v2.2.0: https://api.opencitations.net/index/v2
- K10 Semantic Scholar, API: https://www.semanticscholar.org/product/api ; K11 Semantic Scholar, API License: https://www.semanticscholar.org/product/api/license
- K12 OpenAlex Help, Unpaywall: https://help.openalex.org/access/unpaywall/
- K13 DergiPark robots.txt: https://dergipark.org.tr/robots.txt ; K14 DergiPark llms.txt: https://dergipark.org.tr/llms.txt
- K15 TR Dizin, Kullanım Şartları: https://trdizin.gov.tr/kullanim-sartlari.html
- K16 YÖK Ulusal Tez Merkezi: https://tez.yok.gov.tr/UlusalTezMerkezi/ ; K17 YÖK Ulusal Tez Merkezi, SSS: https://tez.yok.gov.tr/UlusalTezMerkezi/sss.jsp
- K18 Crossref, Retraction Watch: https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/
- K19 Crossref Blog, Crossref and Retraction Watch: https://www.crossref.org/blog/news-crossref-and-retraction-watch/
- K20 Retraction Watch veri deposu: https://gitlab.com/crossref/retraction-watch-data ; K21 OpenAlex, Work attributes: https://help.openalex.org/data/works/attributes/
- K22 Hijacked Journal Checker: https://retractionwatch.com/the-retraction-watch-hijacked-journal-checker/ ; K23 Think. Check. Submit.: https://thinkchecksubmit.org/
