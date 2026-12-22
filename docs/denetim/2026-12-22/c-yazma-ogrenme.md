# C. Yazma ve öğrenme: denetim ajanının raporu

Ajanın 22 Aralık 2026 tarihli son mesajı; yalnız başlık düzeyi ve yerel yollar değişti. Maddeler `review.md` bölüm 5'te özetlenir; numaralar
orada farklı olabilir. Orkestra raporu tek tek doğrulamadı.

### Sonuç
C paketi bitti: 29 dosya değişti, hepsi kapsamda. Commit yok.
- **Kontroller:** kapsam testleri 21 dosyada 404/404 geçti. Web typecheck, dosyalarımda eslint ve prettier, `pnpm check:text` temiz.
- **Yapılmayanlar:** `pnpm build`, e2e, tarayıcı denemesi, 375/768/1440 ekran görüntüsü ve axe. Bileşen bağlantıları (`useDepo`/`yenile`, `DenemeEkrani` süre ve uyarı çağrıları, hata yardımcısının çağrıldığı yerler) yalnız tip denetiminden ve kod okumasından geçti.

Yollar, aksi yazılmadıkça `apps/web/src/app/` altındadır.

### 1. Düzeltilenler
**A. Testi düzeltmeden önce kırmızı görülenler**
- **yüksek** `yazma/_cekirdek/metin-cikarma.ts:131,214`, `yazma/_cekirdek/kelime-say.ts:33`: zip içinde aynı adla tekrarlanan `word/document.xml` her seferinde yeniden açılıyordu (girdi başına 60 MB'a kadar). Artık `zip_bomba` ile reddediliyor.
- **yüksek** `metin-cikarma.ts:92` `docxXmlMetni`: kapanmamış `<w:p >` dizisinde süre karesel büyüyordu (yaklaşık 360 KB'ta 2300 ms). Metin kutusundan sonraki paragraf metni de kayboluyordu. Tek geçişli taramaya çevrildi. Eski ve yeni sürüm, üretilen tez ve makale şablonları ile `docs/kaynak/Kazuist.docx` üzerinde aynı çıktıyı verdi.
- **orta** `metin-cikarma.ts:76`: `&#x110000;` RangeError fırlatıyordu; artık U+FFFD yazılıyor.
- **orta** `kelime-say.ts:11`: ayrık aksanlı (NFD) metinde 3 kelime 8 sayılıyordu.
- **orta** `yazma/_cekirdek/kural-cikarma.ts:164,248`: ligatür veya NFD içeren kılavuzda "birebir" alıntı kayıyordu ("bırakılı").
- **orta** `kural-cikarma.ts:325` `sayfaSec`: sayfa işareti olmayan uzun kılavuzda hiçbir metin seçilmiyor, iş `bos_metin` ile düşüyordu. Metin artık parçalanıyor. Uçtan uca `kuralCikar` testi düzeltmeyle birlikte eklendi.
- **orta** `yazma/_sunucu/projeler.ts:231`: eşzamanlı kelime kayıtları birbirini eziyordu (beklenen 400, gelen 50). Artık transaction içinde SQL artırımı var.
- **yüksek** `kazu/_cekirdek/docx-aktar.ts:32,63,165,217`: Word çıktısında kaybolan veya bozulanlar:
  - kod bloğu ile alıntı içindeki liste ve iç alıntı metni;
  - altı çizili ve üstü çizili biçim;
  - ikinci numaralı listenin kendi numarasından başlaması (`start` dahil);
  - liste maddesinin ikinci paragrafının ayrı numara alması;
  - 80 karakter sınırında ikiye bölünen karakterli dosya adı.
- **düşük** `kalemcik/_cekirdek/ozet.ts:143`: başlıktaki `$&` veya `{gunluk}` mesajı bozuyordu.
- **orta** `pratik/_alan/deneme-oturumu.ts:71`: süresi dün dolan deneme bugün kapatılınca gün geri gidiyordu. Kalıcı test `tarih` alanında kırmızıydı. Seri kaybını geçici bir denemeyle gösterdim: ekranın eski değeriyle seri 3'ten 1'e indi, günlük sayaç sıfırlandı.
- **orta** `pratik/_alan/onay.ts:63`: sürüm artınca eski onaylar kalıyor, kart şemayı bozuyordu.
- **düşük** `tespit/_veri/denetle.ts:137,154`: "TBK m. 49" ve "3. Hukuk Dairesi" iki cümle sayılıyordu.
- **düşük** `tespit/_veri/izler.ts:83`: 6.26 kuralı "2019-2020 yılları" gibi doğru kullanımı işaretliyordu.

**B. Kırmızısı görülmeyenler (kod okumasıyla bulundu; yardımcı ve testi birlikte yazıldı)**
- **düşük** `pratik/_alan/deneme.ts:234`: 20 dakikalık kısmi denemede "Kalan süre 30 dakika" duyuruluyordu.
- **düşük** `pratik/_bilesen/DenemeEkrani.tsx:380`: "Süre doldu" iletisi sonuç ekranında hiç görünmüyordu.
- **orta** `pratik/_alan/depo.ts:261`, `_bilesen/useDepo.ts:42,51`, `DesteEkrani.tsx:42`: ikinci sekme ilerlemeyi eziyordu, deste ekranı çalışmadan sonra bayat kalıyordu.
- **düşük** `yazma/_bilesen/yardimci.ts:45`: ağ hatasında tarayıcının İngilizce iletisi görünüyordu.
- **düşük** `content/desteler/onayla.ts:64`: yazmadan önce şema denetimi eklendi. Testi yok; yalnız `--liste` çalıştırıldı.

**Düzeltmelerin yan etkileri**
- 6.26 artık 1000-1999 ve 2000-2099 arasındaki sayıları ve sayıdan sonra "yıl"/"tarih" ile başlayan adları işaretlemez.
- "… sayısı 12. Mahkeme …" tek cümle sayılır.
- `onayla` eski sürümün onay satırlarını kart dosyasından siler; geçmiş yalnız git'te kalır.
- Yinelenen zip girdisi kullanıcıya `zip_bomba` iletisiyle döner.

### 2. Karar bekleyenler
**/kazu, `kazu/_bilesen/YazimMasasi.tsx` (PR #132 ile çakışmasın diye dokunulmadı)**
- **yüksek** `:90`: "Yazmaya başla" kayıtlı taslağı yaklaşık 800 ms içinde uyarısız eziyor. Öneri: onay veya yedek.
- **yüksek** `:214`, `:27-33`: kayıt başarısız olsa da "Bu cihazda kaydedildi" yazıyor. Öneri: `yaz` sonucunu göstermek.
- **orta** `:144-158`: kesintisiz yazarken hiç kaydetmiyor, sayfadan çıkınca son değişiklik gidiyor. Öneri: azami bekleme ve `pagehide` kaydı.
- **orta**: iki sekme birbirini eziyor.
- **düşük**: okunan taslağın biçimi doğrulanmıyor (`:17-24`); radiogroup ok tuşlarıyla gezilmiyor (`:67-80`); durum metni 900 px altında gizli (`kazu.css:300`); i18n `arac.paragraf` kullanılmıyor (F paketi).
- **düşük** `docx-aktar.ts`: bağlantı adresi ve yatay çizgi Word'e aktarılmıyor.

**PR #132 (`_cekirdek/analiz.ts`, `KazuPanel.tsx`)**
- **orta**: H2'nin metni H3 altındaysa bölüm "boş" sayılıyor.
- **orta**: biçimli başlık parçaları boşlukla birleşiyor ("Giri ş"), satır sonu boşluksuz birleşiyor. "Özet"/"Sonuç" bulunamıyor; "1. Sonuç" da tanınmıyor.
- **orta**: silinmiş Özet/Sonuç ya da boş belge "tamam" görünüyor.
- **düşük**: `eser` alanı boş kaynak işaretlenmiyor; kayıt silinince odak kayboluyor; yukarıdaki YazimMasasi sorunları PR'da da sürüyor. PR ayrıca `infra/karsilama/site` derleme çıktılarını taşıyor, birleştirmeden önce bakılmalı.

**yazma**
- **orta** `_bilesen/KisaltmaAraci.tsx:56-59`: 200.000 karakterden sonrası sessizce kesiliyor, dipnotlar okunmuyor. Öneri: tarayıcıda tarama ve uyarı.
- **orta** `page.tsx:22-30`, `_sunucu/dergiler.ts:22,118`: onay süzgeci 50 sınırından sonra çalışıyor, onaylı dergi listeden düşebilir.
- **orta** `_bilesen/SablonAtolyesi.tsx:106-188`: çıkarma sürerken tür değişirse `tur` ile `kayit.tur` ayrışıyor. Öneri: sonuç gelince `setTur(k.tur)`. `kuralSil` hatada sessiz.
- **orta** `_cekirdek/docx-uret.ts:268`: tez şablonu hep "en çok 250 kelime" yazıyor.
- **düşük**: `docx-uret.ts:66` `/isnad/i` "İSNAD" ile eşleşmiyor; `:333` "1. Giriş" tanınmıyor; belge metinleri i18n dışında; `kural-cikarma.ts` içindeki `\böz\b` hiç eşleşmiyor; KuralFormu geçersiz girişte eski değeri sessizce tutuyor; tarih, indirme ve dosya adı yardımcıları kopyalanmış.
- **olası**: `projeler.ts:143-185` transaction dışında, hatırlatma çiftlenebilir; yeniden başlatmada çıkarma işi `running` kalabilir; yinelenen istek yükleme kotasını harcıyor (`_sunucu/uclar.ts:279-282`).

**kalemcik**
- **yüksek** `_bilesen/Kalemcik.tsx:56-65,158-211`: hızlı proje değişiminde ya da ayrıntı isteği düşünce ekranda A varken silme ve kelime ekleme B'ye gidiyor. Öneri: `detay` yalnız `detay.id === seciliId` ise kullanılsın, geçişte `sayim` temizlensin. DOM test aracı olmadığı için düzeltmedim.
- **orta**: ilk istek reddedilirse sonsuz yükleniyor; boş giriş 0 kaydediyor; çift gönderim koruması yok; ekleme, silme ve hitap hataları sessiz.
- **orta** `yazma/_sunucu/projeler.ts:127-139`: son kayıt 14 günden eskiyse sessiz gün, oluşturma tarihinden sayılıyor. Worker sıfır kelimelik kaydı sayıyor, web saymıyor.
- **orta** `content/kalemcik.yaml`: teslim tarihi yokken "Bugün 0 kelimeyle…" çıkabiliyor (metin kararı).
- **düşük** `apps/worker-node/src/kalemcik/bildirim.ts:54`: "sen" dilinde "Çalışmanız" geçiyor; testler bunu sabitliyor.
- **olası**: worker, üretimde gizli `/kalemcik` yoluna bildirim gönderiyor (404); `KURAL_TEMIZLIK_SQL` için `template_rule_id` yabancı anahtar riski.

**pratik ve desteler**
- **orta** `DenemeEkrani.tsx`, ilk effect: havuz değişince (ör. dağıtım) süren deneme sessizce siliniyor; test bunu sabitliyor. Öneri: saklanan kimliklerden yeniden kurmak ve kullanıcıya bildirmek.
- **orta (erişilebilirlik)**: denemede Sonraki/Önceki odağı taşımıyor, duyurmuyor. **düşük**: uçlarda odak kayboluyor; `alertdialog` odak tuzağı ve Escape içermiyor.
- **orta** `content/desteler/dogrula.ts`: CI'da çalışmıyor, değişen madde kartı yayından indirmiyor. Elle düzenlemede sürüm artışı zorlanmıyor, eski onay geçerli kalıyor.
- **düşük** `_alan/kart.ts:199`: 2709, 4721 ve 6216 dışındaki kanunlar `onceki-anayasa:` öneki alıyor; "11/A" maddesi kaynak desenine uymuyor; sunucu adı denetiminde nokta sınırı yok.
- **düşük**: `BugunPaneli.tsx:81` boş alan 0 kaydediyor; tek bozuk kart bütün ilerlemeyi siliyor (test sabitliyor); `/api/v1/decks*` modül gizliliğine bağlı değil (üretimde 0 kart).
- **düşük**: `medeni-hukuk.006` açıklamasında yazım hatası var ("koşulların biridir"); editör sürüm artışıyla düzeltmeli.
- **düşük (ölü kod)**: `simdikiHatirlanabilirlik` ve `desteDurumuOzeti` yalnız testlerde kullanılıyor; `OYUN_ADLARI` ve i18n `durumAcik` olası kullanılmıyor.

**tespit ve eval/rules**
- **düşük**: atıfla biten cümle "-mektedir" sayımına girmiyor; "bazı" ile çoğul uyarısı olası yanlış (editör veya TDK doğrulasın).
- **düşük** `eval/rules/olc.ts:180`: geçici klasör silinmiyor. Canlı ölçümde tek `istekKimligi` kullanılıyor (olası sorun).
- README'ye göre doğruluk ölçütü hâlâ karşılanmadı: 10 kılavuzdan 5'i var, canlı model ölçümü yok.

Yazma uçlarında IDOR veya eksik zod doğrulaması, FSRS hesabında ve Ek G dağılımında hata bulmadım (kod okuması; FSRS referans JSON'u okunmadı).

### 3. Okunmayanlar
- `pratik.module.css`, `kalemcik.module.css` ve `tespit.module.css` tam okunmadı (yalnız odak stilleri arandı).
- `eval/rules/kilavuz/*.txt`, `eval/rules/raporlar/*.json`, `eval/rules/ekran/*`
- `pratik/_kanit/*`, `pratik/_alan/referans/fsrs-referans.json`
- `yazma.json` (tamamı değil), `tespit/_veri/kurallar.json`
- `fsrs.test.ts` 80. satırdan sonrası, `oyun.test.ts`, `dogrulama.test.ts` (çalıştırıldı, geçti)
- Bilerek çalıştırılmadı (dosya yazıyor veya ağa çıkıyor): `olc.ts`, `uret-fikstur.ts`, `dogrula.ts`, `tespit/_veri/uret.ts`, `onayla.ts` ile onay yazma.
