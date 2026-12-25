# ADR-0045: Kaynakça motoru jgm/citeproc; karar ve mevzuat ayrı düğüm

- Tarih: 2026-12-25
- Karar kodu: yok (yol haritası paketi 1.9)
- Kaynak: `docs/yol-haritasi.md` 1.9; `docs/uzmanlik/yazma.md`; aşağıdaki birincil kaynaklar ve deneme
- Durum: Önerildi. Onay Tarık'ındır; onaydan önce bağımlılık eklenmez, kod yazılmaz.
- Değiştirir: ADR-0040 madde 2'nin düğüm listesi (`karar` ve `mevzuat` eklenir), madde 3, "Lisanslar" bölümünün Pandoc
  cümlesi ve "Sonuçlar"daki "İşçi imajına ... Pandoc eklenir" satırının Pandoc kısmı. ADR-0040'ın kalanı geçerlidir.
- İlgili kararlar: ADR-0042 (açık gövde şeması), plan.md 384. satır ve AGPL yasağı

## Bağlam

1. İki belge çelişiyor: plan.md kaynakça için citeproc-js der, ADR-0040 sunucuda Pandoc Citeproc der. plan.md üstündür.
2. citeproc-js iki lisanslıdır: CPAL 1.0 (ya da sonrası) veya AGPL 3 (ya da sonrası). AGPL projede ADR'siz yasaktır. CPAL
   15. madde ağ üzerinden kullandırmayı dağıtım sayar ve kaynak kodu sunmayı ister; 14. madde ve Ek B, onu içeren
   uygulamanın arayüzünde her açılışta geliştiricinin adının görünmesini ister. citation-js'in `plugin-csl` eklentisi MIT'dir
   ama citeproc-js'e bağlıdır; aynı lisansı getirir.
3. Pandoc GPL'dir. ADR-0040'taki ayrı süreç kullanımı lisans yüzünden değil, gereği kalmadığı için değişiyor: bize yalnız
   Pandoc'un içindeki atıf motoru gerekiyor ve o motor ayrı bir BSD paketidir.
4. `/kazu` hesapsız çalışır, taslak ve Word dosyası tarayıcıda üretilir. Motor sunucuda olursa kaynak listesi sunucuya gider.
5. Türk hukuk dergileri karar ve mevzuatı birbirinden farklı yazdırır. CSL'de `number`, `authority` ve `division` vardır;
   esas ve karar numarası için ayrı alan yoktur.

## Karşılaştırma (sürüm ve lisanslar 25.12.2026'da kaynağından okundu)

| Seçenek | Lisans | Bakım | Tarayıcıda | Türkçe | İSNAD 2 dipnotlu | Dergi ve enstitü kuralına uyma |
|---|---|---|---|---|---|---|
| citeproc-js 2.5.0 | CPAL 1.0+ veya AGPL 3+ | Etkin | Evet | Denenmedi | Denenmedi | CSL stil dosyası |
| **jgm/citeproc 0.14.3** | BSD-2-Clause | Etkin (16.12.2026) | Kanıtlanmadı; Pandoc'un resmî WASM paketi aynı motoru taşır, tek başına derlenmedi | Doğru (İ/ı, "vd.", "bs.") | Kılavuz örneklerinin çoğu birebir, sapmalar aşağıda | CSL stil dosyası; ilk dipnot numarasını bilir ("n 1") |
| Hayagriva 0.10.1 | MIT veya Apache-2.0 | Etkin (22.12.2026) | Evet; npm'de 2024 tarihli WASM paketi var (0.0.1, 3,4 MB), güncel sürüm bizde derlenmedi | Hatalı: "Içinde" (açık hata #536) | jgm'ye yakın | CSL; ilk dipnot numarası çalışmıyor (#500), yıl eki sırası yanlış |
| Citum 0.85.0 | MIT | Etkin, 1.0 öncesi, kırıcı değişiklik uyarısı var | Evet | Denenmedi | Denenmedi; deposunda İSNAD için sınama çıktısı var | Kendi YAML biçimi; CSL dosyası araçla çevrilir |
| Pandoc 3.15 | GPL-2.0+ | Etkin | WASM 64 MB | jgm ile aynı | jgm ile aynı | CSL stil dosyası |
| Kendi biçimleyicimiz | Bizim | Bizim | Evet | Bizim | Yazılır | Her stil elle yazılır |

citeproc-rs arşivlenmiştir. CSL deposunda 2.873 stil vardır; İstanbul, Ankara, Marmara, Galatasaray, Bilgi ve Uludağ
üniversitelerinin dosyaları da içindedir. Güncellikleri tek tek denetlenmedi.

### Deneme

Yerel Pandoc 3.14 (jgm/citeproc'u taşır) ve Hayagriva 0.10.1; değiştirilmemiş `isnad-dipnotlu.csl`, `isnad-metinici.csl` ve
`apa.csl`; `tr-TR`; İSNAD kılavuzunun kendi örnekleri ve beş uydurma künye.

| Durum | jgm/citeproc | Hayagriva |
|---|---|---|
| İSNAD makale: ilk, tekrar, kaynakça | birebir | birebir |
| İSNAD iki yazar arası (kılavuz " – ") | ", "; stil yamasıyla ilk dipnot düzeldi, tekrar düzelmedi | "-"; stil yamasıyla düzeldi |
| İSNAD kanun dipnotu ve tekrarı | birebir (md. düz metin verildi) | "Kanun No." düştü (girdi farklıydı) |
| İSNAD AYM kararı, ilk dipnot | kısaltma parantezsiz | aynı |
| APA kitap bölümü | "İçinde" | "Içinde" |
| APA aynı yazar, aynı yıl | ek kaynakça sırasına göre doğru; metinde girilen sıra kaldı | ek ters: kaynakçada 2023b, 2023a'dan önce; metinde ";" |
| APA aynı soyadlı iki yazar | adın baş harfi eklendi | eklenmedi |

## Karar

1. **Motor jgm/citeproc'tur.** citeproc-js ve `plugin-csl` alınmaz. Gerekçe: lisansı izinlidir ve
   denenen iki izinli motordan Türkçeyi ve APA'yı doğru yapan odur.
2. **Çalışacağı yer önce tarayıcıdır.** Paket tek başına WASM'a derlenir ve yalnız ilk atıfta yüklenir. Kabul: altın sınama
   geçer ve indirme sıkıştırılmış 5 MB'ı aşmaz (öneri sınırıdır, ölçüm değildir). Deneme tek iş paketidir; uzatılmaz.
3. **Olmazsa sunucuda ayrı süreçtir** (paketin `executable` bayrağıyla derlenen, standart girişten JSON alan program). Sunucuya
   yalnız kaynak künyeleri, atıf sırası, sayfa ve ön/son ek gider, metin gitmez; hiçbiri saklanmaz ve loglanmaz. Bu yol yeni
   uç (sözleşme sürümü), hız sınırı ve `hukuk-uyum`'un metin güncellemesini ister; o iş başlamadan ayrı istek yazılır.
4. **Motor bir arayüzün arkasındadır:** girdi CSL JSON kaynaklar, belge sırasında bütün atıflar, CSL stili ve dil; çıktı atıf
   metinleri, kaynakça ve uyarılar. İlk ve sonraki atıf ayrımı için bölüm değil bütün belge verilir. Hayagriva'nın
   yukarıdaki hataları kapanırsa aynı arayüzle değiştirilebilir.
5. **Genel biçimleyiciyi kendimiz yazmayız.** Yazar kısaltma, yıl eki, sıralama ve binlerce stil CSL'nin işidir. Kendi kodumuz
   yalnız karar ve mevzuattır (aşağıda).
6. **Altın sınama önce yazılır:** İSNAD kılavuzunun örnekleri, APA 7 ve ilk iki derginin kendi örnekleri. Geçmeden arayüz
   "İSNAD'a uygun" demez.
7. **Stiller:** CSL dosyaları CC BY-SA 3.0'dır. Yazar listesi korunur, uygulamada CSL projesinin adı ve
   https://citationstyles.org/ bağlantısı bulunur. Değiştirdiğimiz stil aynı lisansla ve değişiklik notuyla depoda durur.
8. **İçe alma:** citation-js `core`, `plugin-bibtex` ve `plugin-ris` (0.9.0, MIT). CSL eklentisi kurulmaz.

## `karar` ve `mevzuat` düğümleri

Bunlar CSL'ye verilmez; biçimi kural paketi verir. Kaynak bilgisi belgenin kaynak listesinde bir kez durur, metindeki düğüm
ona `sourceId` ile bağlanır ve yalnız o atfa ait yeri taşır. Düğüm numara ve hazır metin saklamaz. Adlar var olan
sözleşmeyle (`RecordSummary`, `NormRef`) ve `packages/casuist` `DecisionRef` ile aynıdır.

**Karar kaynağı**

| Alan | Zorunlu | Not |
|---|---|---|
| `kind` | evet | `yargi`, `aym_bireysel`, `abad`, `aihm` (`DecisionRef.kind`) |
| `court`, `chamber` | `court` evet | Tam ad: "Yargıtay", "4. Hukuk Dairesi". Kısaltmayı ("Y 11 HD") kural paketi üretir |
| `shortName` | hayır | Paketin tablosunda olmayan mahkeme için kullanıcının yazdığı kısaltma |
| `esasNo`, `kararNo` | `yargi` için `kararNo` | "2015/1234". Kurul kararında esas numarası olmayabilir; dergi istiyorsa uyarı çıkar |
| `number` | diğer üç tür için evet | Başvuru ya da dava numarası |
| `applicant` | hayır | Başvuru adı: "Sözdar Oral" |
| `date` | evet | ISO tarih |
| `rgDate`, `rgNo` | hayır | Resmî Gazete'de yayımlanan karar |
| `sourceUrl`, `accessDate` | hayır | İSNAD kaynakçası adres ister |
| `recordId` | hayır | Kazuist kaydından geldiyse |

**Mevzuat kaynağı**

| Alan | Zorunlu | Not |
|---|---|---|
| `kind` | evet | `kanun`, `khk`, `cbk`, `yonetmelik`, `teblig`, `diger` |
| `kanunAdi`, `shortName` | `kanunAdi` evet | "Fikir ve Sanat Eserleri Kanunu", "FSEK" |
| `kanunNo` | hayır | Yönetmelikte yoktur |
| `acceptedDate` | hayır | TOGÜHFD kabul tarihini ister |
| `rgDate`, `rgNo` | hayır | Resmî Gazete'de yayımlanmayanda `issuer` ve `issuedYear` kullanılır |
| `issuer`, `issuedYear` | hayır | Yayımlayan kurum ve yıl |
| `sourceUrl`, `accessDate`, `recordId` | hayır | Karardaki gibi |

**Metindeki düğüm:** `sourceId`, `prefix`, `suffix`; kararda `paragraph` ("12"), mevzuatta `madde`, `fikra`, `bent`. `madde`
metindir ("Ek 47", "Geçici 1").

- Eksik zorunlu alan uyarı olur; eksik alan tahminle doldurulmaz.
- İlk ve tekrar biçimi ayrıdır, sıra normal atıflarla ortak sayılır. "(n 1)" isteyen stil de aynı sırayı kullanır.
- Dışa aktarma tanımadığı düğümde durur ve hata verir; atfı sessizce atlamaz. Eski taslak değişmeden açılır.
- Sözleşme değişmez: gövde şeması açıktır (ADR-0042) ve düğümler istemcinindir. Uygulama `yazma` ajanınındır.

Kural paketinin üretmesi gereken kalıplar (sınama girdisi olarak):

| Kural | İlk atıf | Tekrar |
|---|---|---|
| İSNAD 2, karar | Anayasa Mahkemesi (AYM), K. 2015/19953 (26 Haziran 2019). | AYM, K. 2015/19953. |
| İSNAD 2, kanun | Fikir ve Sanat Eserleri Kanunu (FSEK), Resmî Gazete 7981 (13 Aralık 1951), Kanun No. 5846, md. 35/4. | FSEK, md. 35/4. |
| AÜHFD | Yargıtay 4. Hukuk Dairesi, E. 2015/1234, K. 2016/5678, 12 Mayıs 2016. | Yargıtay 4. HD, E. 2015/1234, K. 2016/5678. |
| TOGÜHFD, bireysel başvuru | AYM, Sözdar Oral, B No 2018/21028, T 13.9.2022, § 12 | örnek yok |
| TOGÜHFD, daire | D 9 D, E 2021/14074, K 2022/12707, T 2.7.2014 | örnek yok |
| SDÜHFD | Yargıtay 2 HD, 4558/3543, 11.03.2017. | örnek yok |

## plan.md için önerilen metin (384. satır)

`| Kaynakça | jgm/citeproc (BSD-2-Clause) ve CSL; önce tarayıcıda WASM, olmazsa sunucuda ayrı süreç (ADR-0045). Karar ve mevzuat CSL dışında, kural paketiyle. İçe alma: citation-js (CSL eklentisi olmadan) ile RIS, BibTeX | CSL stilleri CC BY-SA 3.0; atıf korunur. citeproc-js (CPAL/AGPL) kullanılmaz |`

`docs/istekler/casuist-kaydettiklerim.md` madde 3'teki citeproc-js seçeneği de bu kararla kapanır; o dışa aktarma aynı
motoru ve aynı karar kalıplarını kullanır.

## Doğrulanmayanlar

- jgm/citeproc tek başına çalıştırılmadı ve WASM'a derlenmedi; deneme aynı motoru taşıyan Pandoc 3.14 iledir (içindeki
  motor 0.14.3'ten eski olabilir). WASM boyutu bilinmiyor.
- citeproc-js ve Citum çalıştırılmadı.
- `isnad-metinici.csl` aynı yazarın aynı yıldaki iki çalışmasına yıl eki koymuyor; kılavuzla karşılaştırılmadı.
- OSCOLA ve Bluebook stilleri bu denemede yoktu. jgm/citeproc'un Haskell bağımlılıklarının lisansları tek tek okunmadı;
  eklenirken okunur.

## Kaynaklar (25.12.2026'da okundu)

- citeproc-js lisansı: https://github.com/zotero/citeproc-js (LICENSE, CPAL Ek B); CPAL: https://opensource.org/license/cpal-1-0
- jgm/citeproc: https://github.com/jgm/citeproc (LICENSE, README, `citeproc.cabal`); Pandoc: https://github.com/jgm/pandoc
- Hayagriva: https://github.com/typst/hayagriva, hatalar #470, #500, #536; Citum: https://github.com/citum/citum-core
- CSL: https://docs.citationstyles.org/en/stable/specification.html, https://github.com/citation-style-language/styles
- İSNAD 2: https://www.isnadsistemi.org/guide/isnad2/isnad-dipnotlu/24-mahkeme-karari/ ve 22-mevzuat sayfaları
- Dergi kuralları: `eval/rules/kilavuz/` (auhfd, toguhfd, sduhfd)
