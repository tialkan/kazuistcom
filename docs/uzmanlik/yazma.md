# Akademik yazım motoru (editör, kaynakça, Word ve PDF çıktısı) ve Türkiye'deki yazım kuralları: uzmanlık dosyası
Okuma tarihi: 25.12.2026. Kapsam: `/kazu` editörü, dipnot ve atıf düğümleri, CSL motoru, Zotero ve DOI alma, `docx` 9.15.2, LibreOffice PDF, İSNAD, TR Dizin, beş hukuk dergisi, tez teslim koşulları.
Sınır: Üniversite tez kılavuzlarının çoğu yalnız PDF olduğu için açılmadı (dosya indirme yasağı); bir üniversitenin kuralı doğrulandı, birinin yalnız geçiş takvimi. "Deney" diye anılan kaynaklar bu oturumda bu makinede yapılan ölçümlerdir.

## Bağlayıcı bilgiler (kaynaklı, karar verdiren)
**Editör**
- Tiptap'ta açık (MIT, açık npm): çekirdek, tablo, UniqueID, içindekiler, görsel, matematik, dosya bırakma. Son sürüm 3.35.3 (18.12.2026); depoda 3.35.1 [K8]. Dipnot, yorum ve sayfa paketleri açık npm'de yok [K8].
- Pages "pilot, alpha" ve Team planı ister; dipnotu Pages'e bağlı ücretli pakettir [K1][K2]. Yorumlar ve DOCX dönüştürme Start planında [K4][K5]. Değişiklik izleme hiçbir plana dahil değil, ayrı ücretli eklentidir [K3]. Start 59, Team 179, Business 1.199 dolar/ay [K1]. Sonuç: dipnot, şekil, atıf ve çapraz referans düğümünü kendimiz yazarız.
- UniqueID başlık ve paragrafa kalıcı `id` verir; bölme, birleştirme ve yapıştırmada kimliği yönetir [K6]. ADR-0040 madde 2'nin istediği kimlik için ücretli parça gerekmez.
- Topluluk paketi `tiptap-footnotes` 4.0.1 (MIT) dipnot metinlerini belge sonunda tek listede tutar [K8][K9]; bölüm taşımaya ve bölüm bölüm düzenlemeye uymaz. ProseMirror'un kendi örneği dipnot içeriğini işaretin olduğu yerde, satır içi atom düğümde tutar, numarayı CSS sayacıyla verir [K10].
- İz sürme gerekirse açık seçenekler var: `prosemirror-changeset` 2.5.0 ve `@handlewithcare/prosemirror-suggest-changes` 0.1.8, ikisi MIT [K8].

**Tarayıcıda saklama**
- `localStorage` köken başına 5 MiB, dolunca hata atar [K48]. IndexedDB sınırı Chrome ve Safari'de diskin yaklaşık yüzde 60'ıdır [K48][K50].
- Safari, siteyle 7 gün etkileşim olmazsa betikle yazılan bütün depolamayı siler; ana ekrana eklenen uygulama muaftır [K51]. IndexedDB'ye geçmek bunu çözmez; kalıcı kopya hesapta ya da indirilen dosyada durur.
- Web Locks: Chrome 69, Firefox 96, Safari 15.4, yalnız HTTPS; `ifAvailable` ve `steal` var. BroadcastChannel: Chrome 54, Firefox 38, Safari 15.4 [K49].

**Kaynakça motoru ve lisans**

| Seçenek | Lisans | Karar |
|---|---|---|
| citeproc-js 2.5.0 | CPAL 1.0 ya da AGPL 3, seçimli [K16][K8] | CPAL ağ üzerinden kullanımı dağıtım sayar [K17]; iki kol da ADR ister |
| citation-js `plugin-csl` 0.9.0 | MIT ama `citeproc` paketine bağlı [K18] | Alınmaz; aynı lisans dolaylı gelir |
| citation-js core, bibtex, ris, doi 0.9.0 | MIT [K8] | İçe alma için uygun |
| hayagriva 0.10.1 | MIT ya da Apache-2.0, Rust [K19] | İSNAD ile denenmedi; npm paketi 2024'ten kalma [K8] |
| citeproc-rs | Depo arşivlenmiş [K20] | Alınmaz |
| **jgm/citeproc 0.14.3** | **BSD-2-Clause** [K21] | **Öneri.** Pandoc'un motoru, tek başına yürütülebilir |
| Pandoc 3.15 | GPL-2.0-or-later [K22] | Yalnız var olan .docx'i içe alma için düşünülür |
| Zotero translation-server | AGPL-3.0 [K23] | Alınmaz |

- jgm/citeproc standart girişten JSON alır (sıralı atıflar, CSL JSON kaynaklar, stil, dil), standart çıkışa atıf dizilerini, kaynakçayı ve uyarıları verir; dipnot numarasını ve sıfırlama noktasını girdi olarak kabul eder. CSL sınama takımının 818 örneğinden 62'sinde kalır [K21].
- CSL stilleri CC BY-SA 3.0'dır; kullanan yazılım CSL projesini anmalı ve citationstyles.org'a bağlantı vermelidir [K24].
- Kullanılacak dosyalar [K24]: `isnad-dipnotlu` (2. edisyon, 31.05.2022), `isnad-metinici` (08.04.2020), `apa` (APA 7), `chicago-notes-bibliography` ve `chicago-author-date` (18. baskı), `oscola`. Kullanılmayacaklar: `isnad` (1. edisyon) ve `apa-tr` (APA 6, 2012).
- `tr-TR` yerelleştirmesi ibid ve op. cit. terimlerini "a.g.e.", loc. cit. terimini "a.e.", et al. terimini "vd." yapar [K25]. İSNAD bunu yasakladığı için terim, stile göre denetlenmelidir.

**İSNAD ve TR Dizin**
- Sitede yürürlükteki sürüm 2. edisyondur; içerik CC BY-NC-ND 4.0 [K26]. Kılavuz metni ürüne kopyalanamaz; kuralı kendi cümlemizle yazar, bağlantı veririz.
- Tekrar atıfta "age." ya da "agm." değil soyadı ve kısa başlık; aynı dipnotta aynı yazar için "a.mlf."; üç ve daha çok yazarda "vd."; sayfa için "s." yok; cilt ve sayfa eğik çizgiyle [K27]. Tez ve kitapta dipnot numarası her bölümde 1'den başlar [K29].
- Karar: ilk atıfta mahkemenin açık adı, parantezde kısaltması, karar numarası, tarih; sonrakinde kısaltma ve karar numarası [K28].
- TR Dizin ölçütlerinin metne yansıyanları [K30]: etik kurul izni (kurul, tarih, sayı) hem yöntem bölümünde hem ilk ya da son sayfada; sonda katkı oranı, destek, çıkar çatışması beyanı; ilk sayfada ORCID; dipnotlu makalede ayrıca kaynakça; kaynakça Latin alfabesiyle. Ölçütlerde yapay zekâ beyanı geçmiyor; o kural dergiden gelir (ör. AÜHFD formu [K31]).

**Türk hukuk dergilerinde ortak bir atıf biçimi yok** (beş derginin sayfası bugün yeniden açıldı [K31])

| Dergi | Atıf sistemi | Tekrar atıf | Yargıtay kararı kalıbı | Metin |
|---|---|---|---|---|
| AÜHFD | Chicago 18, dipnot ve kaynakça | Mahkeme kısaltılır (4. HD) | Yargıtay 4. Hukuk Dairesi, E. yıl/no, K. yıl/no, gün ay yıl. | TNR 12, 1,5; 5.000-15.000 kelime; özet 150-200; 5 anahtar kelime |
| SDÜHFD | OSCOLA | Soyadı (n 1) sayfa; ibid serbest; supra, id, op cit yasak | Yargıtay 2 HD, esas/karar, gg.aa.yyyy. | TNR 12, 1,5; dipnot 10; öz en çok 250 |
| TOGÜHFD | Türkçeleştirilmiş OSCOLA, noktasız kısaltma | Soyadı (n 1) sayfa | Y 11 HD, E yıl/no, K yıl/no, T g.a.yyyy | TNR 12, 1,15; dipnot 10 |
| TAÜHFD | Kendi biçimi; yazarlar "/" ile | Soyadı, s. sayfa | Sayfada kural yok | Palatino Linotype 11, tek satır; öz en çok 500 |
| YÜHFD | Sistem adı vermiyor | Kısa atıf | Sayfada kural yok | TNR 12, 1,5; dipnot 10; üst ve alt 2,5, yanlar 2 cm |

**Kaynak alma**
- Zotero Web API v3: anahtar `Zotero-API-Key` başlığında; sayfa başına en çok 100 kayıt, en çok 4 eşzamanlı istek; `Backoff` ve `Retry-After` başlıklarına uyulur; `csljson`, `bibtex`, `ris` biçimleri [K32]. CORS açık, anahtar başlığına izin var [K34]: kitaplık tarayıcıdan doğrudan okunabilir, anahtar sunucuya hiç gelmez.
- DOI: doi.org'a CSL JSON `Accept` başlığıyla istek [K36]; CORS açık [K34]. Crossref sınırı: kimliksiz havuzda DOI araması saniyede 5, sorgu saniyede 1, eşzamanlı 1; `mailto` verilen havuzda 10, 3 ve 3 [K35].
- ISBN: Open Library anahtarsız ve CORS açık; Google Books anahtarsız çağrıda günlük kota hatası verdi [K38].
- DergiPark: robots.txt arama yollarını genel istemcilere kapatıyor, arama JSON ucunu yalnız adı sayılan yapay zekâ asistanlarına açıyor; dışa aktarma ve atıf uçları giriş ister, otomatik araçla kullanılmaz [K39]. Ürünün sunucusu bu izne girmez: DergiPark'a yalnız bağlantı verilir, künye DOI ile Crossref'ten alınır.
- EndNote için ortak yol RIS'tir (citation-js `plugin-ris`, MIT [K8]); EndNote'un kendi ENW ve XML biçimleri incelenmedi.

**Word (`docx` 9.15.2)**
- `docx/layout` içindekiler, sayfa ve tablo başvurularını hesaplayıp yazar; `pageNumbers: estimatePageNumbers` verilince alanlar "güncellenmeli" işareti taşımaz [K11][K13]. `features.updateFields: true` ise Word'e açılışta güncelleme sorusu sordurur [K11].
- Hesap TNR, Calibri, Arial, Cambria, Book Antiqua ile tamamlandı; **Garamond ve Palatino Linotype genişlik tablosunda yok, numaralar boş kaldı**; otomatik heceleme de hesabı durdurdu [K13]. 238 sayfada hesap yaklaşık 2,8 saniye [K13]: Web Worker ister.
- Dipnot içeriği satır içinde verilebilir (`FootnoteReferenceRun({ children })`), numara her bölümde sıfırlanabilir, tablo ve şekil listesi, yer imi, sayfa başvurusu, ham alan kodu ve şablon doldurma var [K11].
- Sonraki sürümler [K12]: 9.16.2 aynı belgeyi iki kez üretince aynı XML'i verir (altın dosya sınaması için gerekli), 9.17.0 dipnotta tablo, 9.20.0 var olan .docx'i düzenleme. Son sürüm 9.21.0 (24.12.2026). Açık sorunlarda "footnote" ve "table of contents" araması sonuç vermedi [K12].
- Zotero, Word alanına `ITEM CSL_CITATION` ve JSON yazar, belge ayarını ayrıca saklar [K40]. `docx`'in `SimpleField` nesnesiyle yazdığımız `ADDIN ZOTERO_ITEM` alanını Pandoc `docx+citations` hem metinde hem dipnotta atıf olarak geri okudu [K15].

**PDF ve teslim**
- `soffice --convert-to pdf` içindekileri **güncellemez**: numarasız içindekiler PDF'te de numarasız kaldı [K14]. 238 sayfalık denemede LibreOffice 234 sayfa bastı; başlıklar docx tahminine göre 4 sayfaya kadar kaydı [K14].
- Dizinleri güncelleyip dışa aktaran başsız makro doğru numaraları yazdı, yaklaşık 3,7 saniye sürdü; başlık stilinde anahat düzeyi yoksa aynı güncelleme içindekileri **sildi** [K14].
- LibreOffice sözlüklerinde Türkçe için yalnız yazım denetimi var, hece bölme dosyası yok [K44]. TeX'in Türkçe hece kalıpları LPPL lisanslıdır [K45].
- PDF/A, `SelectPdfVersion` 1, 2, 3 değerleriyle verilir; etiketli PDF ve yer imi seçenekleri vardır [K43].
- Windows'la gelen yazı tiplerinin yeniden dağıtımı genel olarak serbest değildir [K46]. Liberation Serif, TNR ile aynı ölçülerde ve SIL OFL lisanslıdır [K47]; PDF'te adı "Times New Roman" görünmez.
- Ulusal Tez Merkezi: tek PDF; en çok 200 MB; ek varsa `Ek.RAR`; yüklemeyi enstitü yapar, öğrenci veri giriş formunu doldurur [K52][K53]. İki SSS sayfasında da PDF/A şartı yok.
- İTÜ yeni kılavuz ve şablonu 2 Kasım 2026'da yayımladı; güz sonuna kadar eski biçim de geçer, bahardan itibaren yalnız yenisi [K54]. Kural paketine yürürlük ve geçiş tarihi bu yüzden zorunludur.
- Bilkent (doğrulanan tek ayrıntılı kural): A4, TNR 12, çift aralık; sol 4, diğerleri 2,5 cm; bölümün ilk sayfasında üst 4 cm; ön kısım Roma, kapakta i sayılır ama basılmaz; numara üst sağda; özet 150-250 kelime ve tek sayfa; 40 kelimeden uzun alıntı blok [K55].

## Yöntem ve iyi uygulama (nasıl yapılır, ölçütler)
1. **Düğümler numara saklamaz, kimlik saklar.** `dipnot` satır içi atomdur, içeriği `inline*` (içine `atif` girebilsin); `atif` kaynak kimliği, sayfa ve ön/son ek; `aciklama` (tablo ya da şekil) `id` ve tür; `gonderme` `{hedefId, tur}` tutar. Numara ve etiket ekranda ve dışa aktarmada hesaplanır. Hedefi silinen gönderme kırmızı uyarı olur, boş metin olmaz.
2. **`karar` ve `mevzuat` ayrı düğümdür, CSL'ye verilmez.** Alanlar: mahkeme, daire, esas, karar, tarih, başvuru adı, başvuru no, Resmî Gazete tarih ve sayı, paragraf. Biçimi kural paketi verir. Denemede aynı karar kaydı bir üniversite stilinde yalnız yıl olarak, OSCOLA'da İngiliz düzeninde çıktı [K15].
3. **Atıf motoru bütün belgeyi sırayla görür.** İlk ve sonraki geçiş ayrımı belge sırasına bağlıdır; bölüm bölüm biçimlemek yanlış "ilk atıf" üretir. Kapalı bölümlerin atıf listesi JSON'dan çıkarılır, düzenleyici açılmaz.
4. **OSCOLA "(n 1)" ile bölüm başında sıfırlanan numara birlikte kullanılamaz**; kural paketi bu çelişkiyi hata saymalıdır.
5. **Editörde yalnız açık bölüm yaşar.** Tiptap'ın kılavuzu editörü kenar çubuğu ve form durumundan ayrı bir bileşene koymayı ister [K7]. Kelime sayımı ve denetim, yazma durunca ve işlem dışında çalışır.
6. **İki sekme:** açılışta taslak adıyla Web Lock istenir (`ifAvailable`). Alamayan sekme salt okunur açılır, "Burada yaz" düğmesi kilidi devralır; BroadcastChannel öteki sekmeye haber verir. Çevrimdışı yazım IndexedDB'ye, bağlantı gelince hesaba gider; çakışmayı ADR-0042'nin sürüm denetimi yakalar.
7. **Word dosyası ile PDF ayrı hazırlanır.** Word'e hesaplanmış numaralar yazılır ve güncelleme sorusu kapatılır. PDF'te aynı belge LibreOffice'te dizin güncellemesinden geçer. İki dosyanın sayfaları tutmayabilir; ekran bunu tek cümleyle söyler ve teslim edilecek dosyayı seçtirir.
8. **PDF işçisi:** dönüşüm başına ayrı profil (bugünkü gibi), ağsız kapsayıcı, salt okunur kök dosya sistemi, bellek ve süre sınırı, kullanıcı başına tek bekleyen iş. Girdi yalnız bizim ürettiğimiz .docx olur; kullanıcının yüklediği dosya aynı kapsayıcıda açılmaz.
9. **Künye temizliği öneridir, sessiz düzeltme değildir.** Crossref'ten alınan 14 Türkçe hukuk kaydında görülenler [K37]: soyadı ya da adın tamamı büyük harf, başlığın tamamı büyük harf, çift boşluk, boş dil alanı, boş cilt/sayı/sayfa, cilt ile sayının aynı değer olması, aynı makaleye iki DOI. Ayrı denenen bir AÜHFD DOI'sinde iki yazar tek yazara karışmış, soyadı alanında noktalı virgül var; CSL JSON ve BibTeX yanıtı aynı bozuk kaydı taşıyor. Yazar alanında ";" her zaman uyarı verir. Ekran "Alınan" ve "Önerilen" değeri yan yana gösterir; büyük harf düzeltmesi `tr-TR` ile önerilir, kullanıcı onaylar. TR Dizin'de yazar adlarının harf düzeni tek değil, bazılarında Türkçe harf kaybolmuş [K37].
10. **.docx içe alma iki basamaktır.** Önce mammoth (BSD-2, 1.13.1): dipnotu korur, tablo biçimini ve yorumları atar, çıktıyı temizlemez [K42]; tarayıcıda çalışır, tez sunucuya gitmez. Zotero alanı taşıyan dosya için Pandoc `docx+citations` sonraki dilimdedir. Kayıplar içe almadan sonra sayıyla gösterilir (ör. "312 dipnot bulundu, 312 aktarıldı").
11. **Zotero'yu canlı bırakma seçeneği:** "Word'de Zotero ile sürdür" işaretlenirse atıflar alan kodu, yoksa düz metin yazılır. LibreOffice bu alanları tanımadığı için [K41] PDF her zaman düz metin sürümünden üretilir.
12. **Kural paketi alanları** (bugünkü `kural-semasi.ts`'ye ek): `cslStil` ve `atifKipi` (dipnot, metin içi); `tekrarAtif` (kısa başlık, "(n x)", soyadı ve s., "age."); `kararKalibi`; dipnot aralığı ve bölümde sıfırlama; bölüm ilk sayfası üst boşluğu; ön kısımda görünen ilk numara ve gizli sayfalar; ayna kenar ve cilt payı; kapak alanları ve sırası; özet alt/üst sınırı, tek sayfa şartı; anahtar kelime sayısı; tablo ve şekil açıklamasının yeri ve kalıbı; blok alıntı eşiği; kaynakça aralığı ve asılı girinti; `yururluk`, `gecisBitis`, `kaynakUrl`, `kaynakSurum`, `dogrulayan`.

## Tuzaklar
- CSL'nin İSNAD çıktısı kılavuzla birebir değil: denemede iki yazar arasına kılavuzdaki tire yerine virgül geldi, mahkeme kısaltması parantezsiz çıktı [K15][K27][K28]. Basım sayısının dipnotta çıkmaması hata değildir: İSNAD 2 kitapta onu yalnız kaynakçada yazar (madde 2.2 ve 2.3, 25.12.2026'da okundu). "İSNAD'a uygun" demeden önce kılavuz örnekleriyle altın sınama gerekir.
- APA 7 stili Türkçe yerelleştirmeyle de "&" bırakıyor [K15]; dergi "ve" isteyebilir.
- `headingStyleRange: '1-3'` yalnız Word'ün yerleşik başlık stillerini toplar [K11]. `Bolum1` gibi özel stil içindekilere girmez.
- Dizin güncellemesi anahat düzeyi olmayan başlıkta içindekileri siler [K14]; dönüşümden sonra içindekiler satırı sayılmadan PDF gösterilmez.
- `localStorage` yazımı ana iş parçacığını bekletir; taslak ile yedek aynı 5 MiB'ı paylaşır; ADR-0042'nin 2 MB'lık gövdesi iki kopyada sınıra dayanır.
- Kimlik eklentisi eski taslağı açınca gövdeyi değiştirir. İki cihaz aynı anda açarsa ayrı kimlikler üretir ve metin aynıyken sürüm çakışması görünür.
- Dipnot düğümü gelince kelime sayısı bozulur: AÜHFD sınırı dipnotu dışarıda bırakır [K31], bugünkü sayaç ayırmaz.
- OSCOLA kaynakçasında aynı yazarın sonraki eserleri iki uzun çizgiyle (U+2014) başlar; SDÜHFD bunu ister [K31], `oscola.csl` öyle üretir [K24]. Depo kuralı bu karakteri dosyalarda yasaklar: altın sınamada kaçış koduyla yazılır, kullanıcının çıktısında ise değiştirilmez. `eval/rules/kilavuz/sduhfd.txt` kopyası orta çizgi taşır, bu örnek için ölçüt olamaz.
- Crossref'e `mailto` ile kullanıcının e-postası verilmez; ürünün genel adresi verilir.
- Türkçe heceleme LibreOffice'te kalıp dosyası olmadığı için çalışmadı [K14][K44]; Word belgesinde açılırsa iki çıktı ayrışır ve sayfa hesabı durur [K13]. Heceleme kapalı kalır.

## Depoya etkisi (dosya yolu, bulgu, öneri; öncelik: yayını engeller, ilk sürümde olmalı, sonra)
**Kaynağa ya da başka bir karara aykırı bulunanlar**
- `docs/adr/0040-yazim-motoru.md:27-28` ile `plan.md:384` çelişiyor: ADR Pandoc Citeproc, plan citeproc-js diyor. Plan üstün olduğundan geçerli satır CPAL/AGPL lisanslı motoru gösteriyor [K16]; `plan.md:956` AGPL'yi ADR'siz yasaklıyor. **Yayını engeller**: atıf işi başlamadan ikisi de jgm/citeproc olarak düzeltilmeli.
- `docs/adr/0040-yazim-motoru.md:31-32` LibreOffice çevirisini yeterli sayıyor; çeviri içindekileri güncellemiyor ve sayfalar Word tahmininden kayıyor [K14].
- `plan.md:749` sözlüğündeki "age." İSNAD'a [K27], "noktalı kısaltma" ve op cit türü tekrar atıf SDÜHFD ve TOGÜHFD kurallarına [K31] aykırı; kısaltma önerisi atıf sistemine bakmalı.
- `eval/rules/kilavuz/auhfd.txt`: sayfa 23 Kasım 2026'da güncellenmiş, kopya 7 Kasım tarihli. Bugünkü karşılaştırmada kural değişmemiş, yalnız atıf sitesine yönlendiren cümle kalkmış [K31]. Paketlere yeniden okuma tarihi gerekir.
**Yayını engeller**
- `apps/web/src/app/kazu/_cekirdek/docx-aktar.ts:32-51` ve `:101-102`: `satirlar()` yalnız `text` ve `hardBreak` tanır, bloklarda bilinmeyen düğümün yalnız içeriğine inilir. Dipnot ya da atıf eklendiği gün Word'den sessizce düşer. Öneri: bilinmeyen düğüm hata verir; her düğüm türü için dışa aktarma sınaması zorunlu olur.
**İlk sürümde olmalı**
- `docx-aktar.ts:139-152`, `:193`: `Bolum1`/`Bolum2` özel stil, sabit 2,5 cm kenar, dil etiketi yok, tek bölüm. `yazma/_cekirdek/docx-uret.ts:92-117`, `:347` ise yerleşik başlıklar, `tr-TR`, dipnot stili ve Roma/Arap bölümlerini zaten yapıyor. Öneri: iki üretici tek stil modülünde birleşir.
- `docx-uret.ts:420` `updateFields: true` ve `:320` numarasız içindekiler: Word açılışta soru sorar, reddeden öğrencinin içindekileri sayfa numarasız kalır [K13]. Öneri: `estimatePageNumbers` ve `updateFields` kapalı. Hesap durursa (Palatino, Garamond) eski yola dönülür ve ekranda söylenir.
- `YazimMasasi.tsx:180-185`: kimlik eklentisi yok. Kimlikler sonradan güvenle üretilemez (öneri ve gönderme hedefi kayar); ilk dilimde eklenmeli. `hesap.ts:79` imzası kimlik özniteliğini saymamalı. Sözleşme gövdesi `looseObject` olduğundan (`packages/contracts/src/kazu.ts:31-37`) yeni düğüm sözleşme değişikliği istemez.
- `YazimMasasi.tsx:210`: kelime sayımı her editör işleminde bütün metni tarar; `:235` kayıtta panel yeniden çizilir. Editör ayrı bileşene alınır, sayım kayıt anına taşınır.
- `analiz.ts:67-71`: sayaç dipnot metnini ayırmalı (ana metin ve dipnot ayrı iki sayı).
- `yazma/_cekirdek/kural-semasi.ts:75`: `citation` serbest metin; motora bağlanamaz. Yöntem 12'deki alanlar eklenmeli.
- `services/worker-py/docxcheck/libreoffice.py:30-43`: dizin güncellemesi, ağ ve bellek yalıtımı yok; 180 saniye sınır istek yolu için uzun. PDF işi ayrı komut dosyası ister.
- `content/hukuki/tr/kosullar.md:86`: CC BY-SA anılıyor, bu dosyada citationstyles.org bağlantısı yok; CSL kullanılınca eklenmeli [K24].
**Sonra**
- `docx` 9.16.2 ve üstüne geçiş (altın dosya sınaması için), Zotero canlı alanı, Pandoc ile içe alma, iz sürme.

**ADR-0040'ta değişecek maddeler**

| Madde | Öneri |
|---|---|
| 2 (belge modeli) | "Numara ve etiket saklanmaz, türetilir"; dipnot içeriği işaretin yerinde durur; `karar` ve `mevzuat` düğümü eklenir; bölümlü saklama kimlikten sonra gelir |
| 3 (kaynakça) | Pandoc yerine jgm/citeproc (BSD-2), ayrı süreç; girdi bütün belgenin atıf dizisi; karar ve mevzuat dışarıda; içe alma citation-js (CSL eklentisi olmadan) |
| 4 (Word) | Tek üretici; alan numaraları önceden hesaplanır, güncelleme sorusu yok; paket yürürlük tarihi taşır |
| 5 (PDF) | Dizin güncelleme adımı zorunlu; "önizleme = indirilen PDF" doğru, "PDF = Word sayfaları" iddiası yapılmaz; sabit font Liberation gibi dağıtılabilir olmalı, adı yazılmalı; heceleme kapalı |
| Lisanslar | Pandoc satırı çıkar, citeproc BSD-2 ve CSL CC BY-SA 3.0 girer |

**İlk en küçük değerli dilim: "dipnotu ve içindekileri olan Word dosyası"**
Kapsam: (a) başlık ve paragrafa kimlik, (b) `dipnot` düğümü (künye elle yazılır), (c) `/kazu` indirmesinde yerleşik başlıklar, sayfa numaralı içindekiler, gerçek Word dipnotu, ön kısım Roma ve ana metin Arap, (d) bilinmeyen düğümde hata. Dışında kalanlar: atıf motoru, tablo, PDF, Zotero.
Gerekçe: Hukuk öğrencisi bugün `/kazu`'da dipnot yazamıyor, indirdiği dosyada içindekiler yok; yani metni Word'e taşıyıp biçimi elle kuruyor. Dilim bunu kaldırır, çözülmemiş motor kararına bağlı değildir ve düğüm sonradan `atif` içerecek biçimdedir. İkinci dilim: DOI ve Zotero'dan kaynak alma ile İSNAD dipnotlu biçimleme.

## Kabul ölçütleri (sayılabilir maddeler)
1. Şemadaki her düğüm türü için en az bir dışa aktarma sınaması; bilinmeyen düğümde sessiz düşme 0.
2. İndirilen .docx'te `updateFields` yok, güncellenmeli işaretli alan 0; içindekiler satırı sayısı = başlık sayısı. Word'de elle açılışta soru çıkmaz (kayıt `eval/rules/el-kontrol-kaydi.md`).
3. PDF'teki her içindekiler numarası, başlığın basıldığı sayfayla aynı (200 sayfanın üstünde bir belgede, fark 0).
4. Bölüm yer değiştirince dipnot, tablo numarası ve göndermeler tek işlemde güncellenir; hedefi silinen gönderme sayısı ekranda görünür.
5. Beş derginin karar kalıbı aynı kayıttan üretilir (kuralı olan üç dergide birebir); İSNAD kılavuzunun kitap, makale, iki yazar, karar ve tekrar atıf örnekleri altın sınamada birebir.
6. 300 sayfa ve 1.000 dipnotlu yapay belgede tuş gecikmesi, kayıt süresi ve bellek ölçülür; hedef değer ilk ölçümden sonra yazılır, veri alınamazsa geçmedi sayılır.
7. İki sekme sınaması: ikinci sekme salt okunur; devralmada kaybolan karakter 0.
8. Eski (kimliksiz) taslağı iki cihazda açmak sürüm çakışması ekranı çıkarmaz.
9. Lisans denetimi: `citeproc` npm paketi, translation-server ve GPL kod uygulama paketinde yok; CSL atfı ve bağlantısı sayfada var.
10. Her kural paketinde kaynak adresi, okuma tarihi, yürürlük tarihi ve doğrulayan var; eksikse paket "taslak" etiketiyle görünür.

## Doğrulanamadı
1. **Beş büyük üniversitenin tez kuralları.** Ankara, İstanbul, Marmara, Hacettepe, ODTÜ, Boğaziçi, Yıldız Teknik kılavuzları PDF ya da erişilemez. Yalnız arama özetinde görülenler (kullanılmaz): sol 3,5 ya da 4 cm, diğerleri 2,5 cm; TNR 12; 1,5 aralık; özet sınırı 200 ile 300 kelime arasında değişiyor. Bilkent bu listeye ölçek olarak denk değil. Doğrulama: PDF'leri kullanıcı seçip `eval/rules/kilavuz/` altına koyar.
2. **İTÜ yeni kılavuzunun ölçüleri**: yalnız duyuru okundu. Doğrulama: enstitü belge sayfası.
3. **YÖK yönergesinin ayrıntıları** (özet sınırı, şifresiz dosya, kişisel veri, yükleme süresi): kılavuz PDF; SSS bunları yazmıyor. Doğrulama: PDF elle okunur.
4. **İSNAD 3. edisyon**: yalnız arama özetinde hazırlık duyurusu; sitede yayımlandığına dair iz yok. 1. ve 2. edisyon farkları sayfası 404 verdi.
5. **TR Dizin ölçütlerinin yürürlük tarihi**: sayfada sürüm tarihi yok. TR Dizin arama ucunun kullanım koşulu da bulunamadı.
6. **docx tahmini ile gerçek Word sayfaları**: Word açılmadı; yalnız XML ve LibreOffice sınandı. Güncelleme sorusunun çıkmadığı da Word'de görülmeli.
7. **LibreOffice'te tablo listesi**: denemede boş göründü, nedeni belirlenmedi. **Bölüm başında dipnot sıfırlama**: .docx'te üretildi, PDF'te doğrulanamadı.
8. **300 sayfada editör gecikmesi**: tarayıcıda ölçülmedi; bölüm bölme kararı ADR'nin varsayımı olarak duruyor.
9. **Zotero Word eklentisinin bizim alanı tanıması**: yalnız Pandoc ile sınandı. Belge yazma izni istemeyen anahtarı tanımlıyor [K33]; gerçek hesapla denenmedi.
10. **mammoth'un Zotero alanlarını koruması** ve gerçek bir tezde dipnot kaybı: belgesinde yazmıyor, denenmedi.
11. **EndNote ENW ve XML alma**: bu biçimler ve gerçek bir EndNote dışa aktarması denenmedi. Doğrulama: aynı 20 kaynak RIS ve ENW olarak alınıp karşılaştırılır.
12. **ISBN kapsamı**: dört numara denendi, biri bulundu (Türkçe harfler eksik, ad sırası ters); numaraların gerçek kitaplara ait olduğu denetlenmediği için oran anlamına gelmez. Milli Kütüphane künyesine erişim araştırılmadı.
13. **jgm/citeproc'un kendisi çalıştırılmadı**: deney aynı motoru taşıyan yerel Pandoc 3.14 iledir. Sunucuda derleme boyutu ve süresi bilinmiyor.
14. **Palatino, Garamond ve Cambria için dağıtılabilir eş ölçülü yazı tipi** aranmadı; TAÜHFD profili için PDF sadakati söz verilemez.

## Kaynaklar
Hepsi 25.12.2026'da okundu; "deney" satırları bu makinede çalıştırıldı.
- K1 Tiptap Pricing: https://tiptap.dev/pricing
- K2 Tiptap Pages, genel bakış ve dipnotlar: https://tiptap.dev/docs/pages/overview ; https://tiptap.dev/docs/pages/extension-behavior/footnotes
- K3 Tiptap Tracked Changes: https://tiptap.dev/docs/tracked-changes/getting-started/overview
- K4 Tiptap Comments: https://tiptap.dev/docs/comments/getting-started/overview
- K5 Tiptap Conversion: https://tiptap.dev/docs/conversion/getting-started/overview
- K6 Tiptap UniqueID: https://tiptap.dev/docs/editor/extensions/functionality/uniqueid
- K7 Tiptap performans kılavuzu: https://tiptap.dev/docs/guides/performance
- K8 npm paket kayıtları (sürüm, tarih, lisans alanları): https://registry.npmjs.org/ (paket adıyla)
- K9 tiptap-footnotes README: https://github.com/buttondown/tiptap-footnotes
- K10 ProseMirror dipnot örneği: https://prosemirror.net/examples/footnote/
- K11 docx 9.15.2 kurulu paket: `node_modules/docx` tür dosyaları ve README
- K12 docx sürüm notları (9.16.2, 9.17.0, 9.20.0, 9.21.0) ve açık sorun araması: https://github.com/dolanmiu/docx/releases
- K13 Deney: docx 9.15.2 sayfa hesabı (beş yazı tipi, 238 sayfa, heceleme)
- K14 Deney: LibreOffice 26.2.3.2 başsız dönüşüm ve dizin güncelleme makrosu
- K15 Deney: Pandoc 3.14 ile İSNAD, APA, Chicago, OSCOLA ve Türk üniversite CSL dosyaları; `docx+citations` geri okuma
- K16 citeproc-js LICENSE: https://raw.githubusercontent.com/Juris-M/citeproc-js/master/LICENSE
- K17 CPAL 1.0, bölüm 14 ve 15: https://opensource.org/license/cpal-1-0
- K18 citation-js plugin-csl package.json: https://raw.githubusercontent.com/citation-js/citation-js/main/packages/plugin-csl/package.json
- K19 hayagriva Cargo.toml ve README: https://github.com/typst/hayagriva
- K20 citeproc-rs: https://github.com/zotero/citeproc-rs
- K21 jgm/citeproc README, man/citeproc.1.md, LICENSE: https://github.com/jgm/citeproc
- K22 Pandoc sürümleri, COPYRIGHT, MANUAL: https://github.com/jgm/pandoc
- K23 Zotero translation-server COPYING: https://github.com/zotero/translation-server
- K24 CSL stilleri README (Licensing) ve .csl dosyaları: https://github.com/citation-style-language/styles
- K25 locales-tr-TR.xml: https://raw.githubusercontent.com/citation-style-language/locales/master/locales-tr-TR.xml
- K26 İSNAD ana sayfa: https://www.isnadsistemi.org/
- K27 İSNAD 2, dipnotlu, 1. Genel İlkeler: https://www.isnadsistemi.org/guide/isnad2/isnad-dipnotlu/1-genel-ilkeler/
- K28 İSNAD 2, dipnotlu, 24. Mahkeme Kararı: https://www.isnadsistemi.org/guide/isnad2/isnad-dipnotlu/24-mahkeme-karari/
- K29 İSNAD 2, Akademik Yazım, 22. Dipnot Vermek: https://www.isnadsistemi.org/guide/isnad2/akademik-yazim/22-dipnot-vermek/
- K30 TR Dizin değerlendirme ölçütleri: https://trdizin.gov.tr/kriterler.html
- K31 Yazım kuralları: https://dergipark.org.tr/tr/pub/auhfd/writing-rules (md. 5, 8 ve biçim 8.4; sayfa güncellemesi 23.11.2026) ; aynı yol `sduhfd`, `tauhfd`, `toguhfd`, `yuhfd`
- K32 Zotero Web API v3 temelleri: https://www.zotero.org/support/dev/web_api/v3/basics
- K33 Zotero Web API v3, OAuth: https://www.zotero.org/support/dev/web_api/v3/oauth
- K34 Deney: `api.zotero.org`, `doi.org`, `api.crossref.org` yanıt başlıkları (CORS)
- K35 Crossref erişim ve sınırlar: https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/
- K36 DOI içerik uzlaşması: https://citation.doi.org/docs.html
- K37 Deney: `api.crossref.org/works` sorgusunda 14 Türkçe makale kaydı; https://doi.org/10.1501/Hukfak_0000001889; TR Dizin arama ucunun yazar kümeleri
- K38 Deney: https://openlibrary.org/api/books ve https://www.googleapis.com/books/v1/volumes (dört ISBN)
- K39 DergiPark robots.txt ve llms.txt: https://dergipark.org.tr/robots.txt ; https://dergipark.org.tr/llms.txt
- K40 Zotero integration.js: https://raw.githubusercontent.com/zotero/zotero/main/chrome/content/zotero/xpcom/integration.js
- K41 Better BibTeX, Pandoc ile canlı atıf: https://retorque.re/zotero-better-bibtex/exporting/pandoc/
- K42 mammoth README: https://raw.githubusercontent.com/mwilliamson/mammoth.js/master/README.md
- K43 LibreOffice PDF dışa aktarma parametreleri: https://help.libreoffice.org/latest/en-US/text/shared/guide/pdf_params.html
- K44 LibreOffice sözlükleri, tr_TR: https://github.com/LibreOffice/dictionaries/tree/master/tr_TR
- K45 tex-hyphen, hyph-tr.tex: https://github.com/hyphenation/tex-hyphen
- K46 Microsoft yazı tipi dağıtım SSS: https://learn.microsoft.com/en-us/typography/fonts/font-faq
- K47 Liberation Fonts LICENSE ve README: https://github.com/liberationfonts/liberation-fonts
- K48 MDN depolama kotaları: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- K49 MDN Web Locks ve uyumluluk verisi: https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API ; https://github.com/mdn/browser-compat-data (api/LockManager.json, api/BroadcastChannel.json)
- K50 WebKit depolama ilkesi: https://webkit.org/blog/14403/updates-to-storage-policy/
- K51 WebKit izleme önleme: https://webkit.org/tracking-prevention/
- K52 Ulusal Tez Merkezi SSS: https://tez.yok.gov.tr/UlusalTezMerkezi/sss.jsp
- K53 YÖK Yayın ve Dokümantasyon SSS: https://dokumantasyon.yok.gov.tr/tr/page/129
- K54 İTÜ duyurusu, 02.11.2026 (Senato 26.03.2026, karar 908): https://lee.itu.edu.tr/haber-detay/2026/11/02/lisansustu-tez-yazim-kilavuzu-ve-sablonu-guncellendi
- K55 Bilkent tez biçimi: https://gse.bilkent.edu.tr/?p=237 ; https://www.bilkent.edu.tr/~matefl/for_students/format/fm
