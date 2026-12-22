# F. Kabuk ve görünürlük: denetim ajanının raporu

Ajanın 22 Aralık 2026 tarihli son mesajı; yalnız başlık düzeyi ve yerel yollar değişti. Maddeler `review.md` bölüm 5'te özetlenir; numaralar
orada farklı olabilir. Orkestra raporu tek tek doğrulamadı.

### Sonuç
Paket F tamam: 5 hata düzeltildi, 9 kullanılmayan metin anahtarı ya da bloğu silindi. En önemli açık bulgu canlı sitede: durağan kopya `noindex` ve `localhost:3000` adresleriyle yayımlanıyor (K1). Commit yok.

Yol kısaltmaları: `app/` = `apps/web/src/app/`, `tr/` = `packages/i18n/tr/`.

### 1. Düzeltilenler
Hata düzeltmelerinde test önce yazıldı ve kırmızı görüldü. İstisna 2. madde: takılma, süre sınırlı ayrı bir süreçle gösterildi, testi düzeltmeden sonra eklendi.

1. **`app/(casuist)/tr/[sayfa]/page.tsx:16`: bilinmeyen `/tr/...` adresi 404 vermiyordu.**
   - Sayfa kısa adı denetlemeden var olmayan veriye erişiyordu. `dynamicParams=false` tek başına yetmiyor (`/hukuki/[belge]` içinde de aynı not var). Artık `notFound()` çağrılıyor.
   - Test: yeni `(casuist)/_bilesen/rota.test.ts`. Önceden 500 dönmesi beklenir; çalışan sunucuda denenmedi.
2. **`app/(kabuk)/_hukuki/md.ts:110-117`: ilk maddesi 2-3 boşluk girintili liste sonsuz döngüye giriyordu.**
   - Eski kod 4 saniyede SIGKILL ile durduruldu; yeni kod hemen bitiyor. Bugünkü hukuki metinlerin hiçbiri bunu tetiklemiyor.
   - Test `apps/web/test/hukuki.test.ts` içinde. `md.ts:5`'teki yanlış dosya adı da düzeltildi.
3. **`app/(kabuk)/_hukuki/HukukiGovde.tsx`: tablo etiketi blok sırasını kullanıyordu.** Ekran okuyucu ilk tabloyu "Tablo 3" diye duyuruyordu. Test: yeni `_hukuki/test/govde.test.tsx`.
4. **`app/rehberler/_bilesen/{AdimListesi,KontrolListesi,IlerlemeOzeti}.tsx`: yüzde "8%" yazılıyordu, "%8" oldu.**
   - Dayanak: `docs/tespit/yazim-kurallari.md:125`. Test: yeni `rehberler/yuzde.test.tsx`.
   - `_kanit/oyna.mjs:127`'deki beklenti uyarlandı; betik çalıştırılmadı.
5. **Kullanılmayan metinler silindi** (depo araması ve tip denetimiyle):
   - `ortak.json`: `gezinme.ara`, `gezinme.yazma`, `gezinme.pratik`, `hata`, `altBilgi.yerTutucu`
   - `rehberler.json`: `ilerleme.baslik`, `ilerleme.temizlendi`, `kontrol.kuralBaglanti`, `tez.dogrulama`, `ortak.kaynaklar`

**Doğrulama**
- vitest: web'de (casuist), (kabuk), (seo), rehberler, tespit ve `test/` altında 279 geçti, 1 atlandı. i18n 24, ui 31 geçti.
- Tip denetimi (web, i18n, worker-node), eslint, prettier ve `check:text` temiz.
- Yapılmadı: üretim derlemesi, e2e, 375/768/1440 ekran görüntüsü ve sayfa düzeyinde axe. 4. madde görünür metni değiştirdiği için CLAUDE.md'ye göre ekran görüntüsü ve axe hâlâ gerekli.

### 2. Karar bekleyenler

#### Yüksek
- **K1. `infra/karsilama/site/{index,lansman,kazu}.html`: durağan kopya yanlış ortamla üretilmiş.**
  - Üç dosyada da `robots: noindex, nofollow`, canonical `http://localhost:3000` ve `og:image` `http://localhost:3000/opengraph-image` var.
  - Etki: ana sayfa dizine girmez, paylaşım kartında görsel çıkmaz. Bunlar depodaki dosyalar; canlı siteye istek atılmadı.
  - Neden: `scripts/karsilama-snapshot.mjs` üretim ortam değişkenlerini istemiyor. Ayrıca `opengraph-image`, `robots.txt` ve `llms.txt` kopyalanmıyor; O3 yüzünden bunlar 200 ile ana sayfayı döndürür.
  - Öneri: `NODE_ENV=production`, `KAZUIST_ENV=production` ve `APP_URL=https://kazuist.com` ile yeniden üretin. Betik `localhost` görürse dursun, eksik üç dosyayı da kopyalasın. `noindex` bilinçliyse DEVIR.md'ye yazılsın; `/kazu` zaten bilinçli `noindex`.
- **K2. `app/page.tsx:14`, `_karsilama/karsilama.css:26`: karşılama sahnesi site kabuğunu örtüyor.**
  - Sabit ve `z-index: 1000` olduğu için `/` ve `/lansman`'da menü ve alt bilgi (künye, hukuki bağlantılar) görünmüyor. Klavye odağı görünmeyen bağlantılara gidiyor (WCAG 2.4.7, 2.4.11).
  - Tam uygulama yayımlanınca `/ara`, `/yazma`, `/rehberler`, `/fiyatlar` ve `/giris` ana sayfadan bulunamaz.
  - Öneri: sahneye görünür künye, hukuki ve ürün bağlantıları ekleyin ya da yayında eski ana sayfaya dönün.
- **K3. `apps/web/public/karsilama/*`: görseller ADR-0034 ile çelişiyor.** DEVIR.md:26 bunların Midjourney çıktısı olduğunu yazıyor. ADR-0034 (seçenek B) ve plan 12/7 "ürüne YZ çıktısı girmez" diyor. Öneri: yeni ADR ya da görsellerin değiştirilmesi.

#### Orta
- **K4. plan.md 13.1, `/`'ı arama kutulu ana sayfa olarak tanımlıyor; artık değil.**
  - Geriye kalanlar: `tr/ortak.json:76` `anasayfa` bloğu, `(kabuk)/_kabuk/kabuk.css:221-364` `.ana-*` sınıfları ve `public/llms.txt:9` ("tek arama kutusu ve örnek sorular"; artık yanlış).
  - Eski sayfa geri gelebileceği için silmedim. Öneri: geri getirin ya da planı güncelleyip üçünü temizleyin.
- **K5. `_karsilama/sahne.ts:438-447`, `karsilama.css:32`: sahnede yakınlaştırma engelleniyor.** `preventDefault` Ctrl+tekerleği, `touch-action: none` iki parmak hareketini kesiyor (WCAG 1.4.4). Öneri: `ctrlKey` varken çıkın, `touch-action: pinch-zoom` kullanın. Tarayıcı testi gerekiyor.
- **K6. `sahne.ts:175`: azaltılmış harekette bulutlar yine kayıyor.** Hız 0,2 katına iniyor, durmuyor; harfler de gömülüyor. Normal kipte durdurma düğmesi yok (WCAG 2.2.2). 0,2 bilinçli görünüyor, bu yüzden tasarım kararı.
- **K7. `tr/yazma.json:79` (yazma paketi): yanlış gizlilik ifadesi.** "Dosyanız sunucuda saklanmaz; yalnız belleğinizde okunur" yazıyor. `content/hukuki/tr/gizlilik.md:41`'e göre dosya sunucuya yükleniyor ve orada bellekte okunuyor. Öneri: "yalnız bellekte okunur".

#### Düşük
- **K8. `sahne.ts:422-431`:** iOS izni sayfadan çıkıldıktan sonra gelirse `deviceorientation` dinleyicisi kalıyor; reddedilen söz de yakalanmıyor. Öneri: `acik` denetimi ve `catch`.
- **K9. `(kabuk)/_marka/marka.ts:52`:** paylaşım kartında üretimde gizli olan "Atıf ağı" yazıyor.
- **K10. `(seo)/_seo/kurallar.ts:24`:** robots var olmayan `/yonetim`'i kapatıyor; gerçek yol `/hesap/yonetim/*` (`noindex` var). plan.md de `/yonetim` diyor.
- **K11. `/lansman`:** dizine açık ama site haritasında yok; sayaç bittiği için kalıp kalmayacağı kararlaştırılmalı.
- **K12. `global-error.tsx`:** `kabuk-icerik` sınıfını kullanıyor ama `kabuk.css`'i yüklemiyor. Metni (`tr/ortak.json`, `hataAciklama`) o ekranda olmayan "alt bilgideki e-posta"ya yönlendiriyor.
- **K13. `tr/rehberler.json:18`:** "Dört görünüm" yazıyor, sayfa beş görünüm listeliyor.
- **K14. AdimListesi ve KontrolListesi:** "İşaretleri temizle" düğmesi tıklanınca kayboluyor, odak yitiyor.
- **K15. `hukuki/[belge]/page.tsx:15-25`:** her istekte hukuki metinler birkaç kez diskten okunup ayrıştırılıyor. Öneri: önbellek.
- **K16. `apps/web/test/baglantilar.test.ts:31`:** desen JSON içindeki `"href": "/x"` biçimini yakalamıyor. Casuist bağlantılarını betikle denetledim, kırık yok.
- **K17. `tr/hesap.json` `bildirim.tam_metin_*`:** kapsam dışı Kampüs'ün metinleri; worker-node `notify/dispatch.ts:67-68` hâlâ destekliyor. Kaldırmak sözleşme değişikliği ister.
- **K18. `tr/yazma.json:198`:** `%{yuzde}'i` eki her sayıya uymuyor (ör. "%90'i").
- **K19. Diğer paketlerde kullanılmayan metin adayları:**
  - Depoda hiç geçmeyenler: `ara.sonuc.durumEtiket`, `pratik.erisim.disBaglanti`, `pratik.erisim.pratiktenCik`, `yazma.hub.dergiler.kurallariVar`, `yazma.hub.dergiler.kurallariYok`
  - Olası: `ozet.alintiBaslik`, `kalemcik.projeler.sec`, `pratik.deneme.isaretli`, `pratik.editor.incele`, `kazu.arac.paragraf`
- **K20. Yalnız testte ya da hiç kullanılmayan kod:** `IletisimKutusu`, `token()`, `lowerTr`, `contrastRatio`, `fiyatTablosuSurumu`, `--kz-radius-lg`, `--kz-shadow-1`. Paket API'si ve plan 12/5 yüzünden dokunmadım.
- **K21. Olası:**
  - `casuist.css:308` `.casuist-tablo` hiçbir yerde kullanılmıyor; arşiv tabloları mobilde taşabilir.
  - `/lansman` alçak yatay ekranda kaydırılamayabilir.
  - Sahne hızı kare başına hesaplanıyor; 120 Hz ekranda iki kat hızlı olur.

Sorun çıkmayan alanlar: uygulamanın CSP'si, `noindex` ve site haritası uyumu, gizli modüllerin site haritasına ya da `llms.txt`'ye sızması, `public` altında kullanılmayan veya aşırı büyük dosya.

`_karsilama` ya da `ortak.karsilama` değişirse canlıya yansıması için `infra/karsilama/site` yeniden üretilip dağıtılmalı. Ben üretmedim.

### 3. Okunmayanlar
- Casuist `_icerik/*.json` metinleri (yalnız bağlantı, öznitelik ve etiketler betikle denetlendi)
- `content/rehberler/*.json`
- `rehberler/_kanit` görselleri; `oyna.mjs`'in yalnız ilgili satırları
- `public/fonts/NOTICE.txt`
- Diğer modül JSON'larının metinleri okundu; kullanım denetimi betik ve aramayla yapıldı, bileşenleri okunmadı.
