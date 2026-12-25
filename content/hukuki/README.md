# content/hukuki

TASLAK, Tarık onayı bekliyor. Sürüm: 2026-12-25 (yalnız kendi anahtarla çalışan ilk yayın, docs/kararlar.md 17 Kasım
2026; öncesi 2026-12-23, yazım masası ve tez yol haritası). Sahibi: hukuk-uyum ajanı (docs/sahiplik.md).

Hiçbir metin Tarık onaylamadan yayımlanmaz (plan 11). Metinler uyum garantisi vermez.

## Biçim

Her dosya Markdown ve YAML ön bilgisiyle başlar. on-yuz kabuğu ön bilgiyi okur, gövdeyi render eder.

```yaml
title: Sayfa başlığı
slug: aydinlatma            # rota parçası
route: /hukuki/aydinlatma   # yayın yolu
lang: tr                    # yalnız tr (ADR-0032)
binding: true               # metinler bağlayıcıdır
version: 2026-11-12.1       # sürüm; consents.version alanına yazılan değer
date: 2026-11-12            # sürüm tarihi
status: taslak              # taslak veya yayinda; taslak durumundaki sayfa yayımlanmaz
consent_kind: aydinlatma    # varsa packages/db consent_kind değeri
```

Gövdede `{{...}}` biçimindeki yer tutucular (unvan dışı künye bilgileri, iletişim adresi, fiyat) yayından
önce doldurulur; dolmamış yer tutucu içeren sayfa yayımlanmamalıdır (istek: docs/istekler/hukuk-uyum-yayin-kapisi.md).
`[DOĞRULANACAK: ...]` işaretleri onaydan önce kapatılır. Yurt dışı aktarım dayanağına bağlı işaretler
(aydinlatma 5. bölüm) bilerek açık bırakıldı: dayanak tamamlanmadan metin yayımlanamasın diye (ADR-0033 ön koşul 1).
Yedek süresindeki işaret (gizlilik 3. bölüm) sağlayıcı seçilince kapanır: süre, sağlayıcının silinen dosyayı en çok 7
gün tutmasına dayanır.

`version` kuralı: metin değişince sürüm o günün tarihi ve `.1` olur, aynı gün ikinci değişiklikte `.2`. `date` aynı
gündür. Değişmeyen dosyanın sürümü değişmez, çünkü consents kayıtları bu değeri taşır.

## PDF'e dönüşen metinler (odeme, O6)

Üç metin (tr/on-bilgilendirme, tr/mesafeli-satis, tr/abonelik) sipariş anında doldurulup
PDF'e çevrilir ve kalıcı veri saklayıcısı olarak e-postayla gönderilir (Mesafeli Sözleşmeler Yön. m.6; Abonelik
Sözleşmeleri Yön. m.5). Yapı kuralları:

- Gövde yalnız başlık, paragraf, numaralı liste ve tablodan oluşur; görsel, bileşen ve gömülü HTML yoktur.
- Siparişe özgü alanlar aşağıdadır; sunucu her birini doldurur, eksik alan varsa PDF üretilmez:
  - tr/on-bilgilendirme.md: AYLIK_KREDI, INDIRIM, KREDI, ODEME_DONEMI, TUTAR_TL, URUN_ACIKLAMASI, URUN_ADI, URUN_TURU
    (IOS_SURUM 2026-11-12 sürümünde çıkarıldı: form yalnız web satışında kullanılır)
  - tr/mesafeli-satis.md: ALICI_AD, ALICI_EPOSTA, SIPARIS_TARIHI, TUTAR_TL, URUN_ADI
  - tr/abonelik.md: ALICI_AD, ALICI_EPOSTA, AYLIK_INDIRIM_TL, AYLIK_KREDI, AYLIK_LISTE_FIYATI_TL, DONEM_BASLANGIC, DONEM_BITIS, ODEME_DONEMI, PLAN_ADI, SOZLESME_TARIHI, TUTAR_TL, YILLIK_TUTAR_TL
  Şirket alanlarından henüz bilinmeyenler ({{KEP}}) yayın kapısında kapanır.
- Ön bilgide `pdf: true` ve `pdf_fields: [A, B, C]` (YAML akış dizisi) yukarıdaki listelerle tanımlıdır. on-yuz ön
  bilgi ayrıştırıcısı (`apps/web/src/app/(kabuk)/_hukuki/md.ts` `onBilgi`) listeyi okur; ödeme adımı
  (`legal-presentation.ts`, `createLegalSnapshot`) bu alanları şart koşar (docs/istekler/hukuk-uyum-p5-tutarlilik.md
  madde 1). Metinler `taslak` durumundayken ve `{{KEP}}` açıkken ödeme adımı yine hukuki metin göstermez.
- Gövdede `pdf_fields` dışında `{{` ile başlayan hiçbir ifade (örnek gösterimi dahil) bulunmaz; yayın kapısı onu açık
  yer tutucu sayar.
- Bağlantılar tam adresle (https://kazuist.com/...) yazılır; PDF'te tıklanmadan okunabilir.
- Ön bilgiden sonraki ilk alıntı bloğu (TASLAK notu) ve on-bilgilendirme'deki "Gösterim kuralları" paragrafı
  PDF'e girmez; PDF'in başına metin sürümü (version) ve sipariş kimliği yazılır, consents kaydıyla eşleşir.
- Gövde en az 12 punto eşdeğeriyle basılır.

## Dosyalar

- tr/: bağlayıcı Türkçe metinler (plan 11 tablosu)

Kazuist yalnız Türkçedir (ADR-0032). İngilizce bilgilendirme sürümleri ve /legal/* adresleri kaldırıldı; yükleyici
`lang: tr` dışındaki metni reddeder, `alternate` (hreflang eşi) alanı kullanılmaz.

## Kapalı özellikler

Metinler yalnız yayındaki ürünün yaptığını anlatır. Kapalı bir özellik açılmadan önce ilgili bölümler yeni sürümle geri
eklenir ve yeniden onaylanır. Eski ifadeler 2026-12-23.1 sürümündedir: `git show 1379751:content/hukuki/tr/<dosya>`; tablodaki bölüm
numaraları o sürümündür.

| Özellik | Onu açan | Geri eklenecek yer |
|---|---|---|
| Platform yapay zekâsı ve günlük ücretsiz hak | `platformAiAvailable`, `YAZMA_YZ`; platform anahtarları | aydinlatma 2 (ücretsiz hak sayacı, kılavuzdan çıkarılan kurallar) ve 4; gizlilik 1; yapay-zeka 3, 4, 5, 7; kosullar 5; iade-ve-kredi giriş |
| Kredi satışı | `odemeAcik` (iyzico anahtarları) | aydinlatma 2 ve 4 (sipariş, ödeme, fatura, iyzico, e-Arşiv); gizlilik 3 (TTK, VUK ve mesafeli satış süreleri); kosullar dayanak (6502 sayılı Kanun) ve 5; yapay-zeka 7 |
| Hesapta saklama ("Hesabımda sakla") | `KAZUIST_KAZU_HESAP` | aydinlatma 2, gizlilik 3 ve 4, kosullar 6 ve 7, cerezler 2 (gönderilen kayıtlar ve iki `yedek` anahtarı) |
| Google ve Apple ile giriş | Giriş ekranında düğme yok; sunucu ayarı isteğe bağlı | aydinlatma 2, 3 ve 4; cerezler 1 (kazuist.state) |
| Tarayıcı bildirimi | Arayüzde cihaz kaydı yapan kod yok | aydinlatma 2 ve 4 |
| iOS uygulaması | Depoda yok | aydinlatma 2, 3 ve 4; kosullar 1; gizlilik 3 |
| Kampanya izni | `kampanyaIzniAcik` (`KAZUIST_KAMPANYA_IZNI`); önce İYS bağlantısı ve doğrulanmış adres denetimi | aydinlatma 2 (kampanya satırı), acik-riza 2 ("şu anda kullanılmaz" notu çıkar) |
| Analitik | Kodda yok | aydinlatma 2; cerezler 1 (cerezler 3 ve 4 metinleri hazır) |
| Pratik | `KAZUIST_MODULLER` | aydinlatma 2, cerezler 2 (iki `kazuist.pratik` anahtarı) |

## Ürün davranışıyla tutarlılık (bağımsız denetçi için, 2026-12-25)

Metinlerdeki her olgusal iddia koddaki karşılığıyla eşleştirildi. "Ön koşul" satırları bugün kodda yoktur ve
yayından önce ilgili paketle gelir; o paket gelmezse metin değişir.

| İddia | Metin | Kanıt | Durum |
|---|---|---|---|
| Sunucular Hetzner, Almanya | uyari, aydinlatma 4-5, gizlilik 1 | ADR-0030 madde 2, ADR-0033 | Karar; sunucu siparişi ve m.9 dayanağı yok (ön koşul; docs/kvkk/hetzner-standart-sozlesme-bildirimi.md) |
| Cloudflare yalnız DNS verir, alıcı değildir | aydinlatma 4 (yazılmadı) | ADR-0004; docs/kvkk/aktarim.md | Ön koşul. 25 Aralık 2026'da kazuist.com yanıtında `server: cloudflare` vardı. Vekil açık kalırsa aydinlatma 4 ve 5'e satır eklenir |
| "Kazu'ya sor" yalnız düğmeyle ve BYOK ile çalışır; maskelemeyi tarayıcı yapar; istek Kazuist sunucusundan geçmez | yapay-zeka 1, 3, 4; aydinlatma 4; gizlilik 1; kosullar 5 | kazu/_cekirdek/yorum.ts `hazirla`, `sor`; _bilesen/KazuyaSor.tsx | Kod okumasıyla doğrulandı (23 Aralık 2026). Gerçek OpenRouter anahtarıyla denenmedi |
| Üniversite kuralı sorulmadan metin gitmez; beş cevap ve her birinin sonucu | yapay-zeka 1 ve 4, kosullar 3, cerezler 2 | kazu/_cekirdek/kural.ts `gonderimAcik`, `kapidanSor`; yz-kayit.ts `KURAL_CEVAPLARI` | PR #145 dalında okundu (25 Aralık 2026). Ön koşul: dal main'e girmeden metin yayımlanmaz |
| Program, yarıyıl ya da çalışma türü de gider, önizlemede görünür | yapay-zeka 4, aydinlatma 4 | KazuyaSor.tsx `baglam`; `Giden` ilk satırda gösterir | Doğrulandı. Önizleme bunu gösterirse metin değişir |
| En çok dört yorum; alıntısı metinde olmayan yorum gösterilmez; bir istekte en çok 13.000 karakter | yapay-zeka 1 ve 4 | yorum.ts `EN_COK_YORUM`, `KARAKTER_SINIRI` | Doğrulandı. Süzgecin bilinen açığı var (ADR-0041 madde 4); metin "hata yapabilir" der |
| Ücretsiz modele yayımlanmamış metin baştan kapalı, ayrı onayla açılır | yapay-zeka 4 | ADR-0041 madde 6; KazuyaSor.tsx `ucretsizOnay` | Doğrulandı |
| Ad maskelemenin sınırları; adres, doğum tarihi ve dosya numarası maskelenmez | yapay-zeka 3 | packages/casuist/src/answer/names.ts, ai-gateway pii.ts | Doğrulandı |
| Tarayıcıdaki anahtarlar tabloyla aynıdır; çıkış ve hesap silme `kazu.` kayıtlarını kaldırmaz | cerezler 2, gizlilik 3 | apps/web/test/cerez-anahtarlari.test.ts; anahtarları temizleyen kod yok | Test her derlemede karşılaştırır |
| Çalışma yalnız tarayıcıda durur, bizde kopyası yoktur | aydinlatma 2, gizlilik 1 ve 3, kosullar 7, cerezler 2 | yayin.ts `kazuHesabiAcik`: üretimde `KAZUIST_KAZU_HESAP=1` olmadıkça kapalı | Doğrulandı. Değişken açılırsa metinler önce güncellenir ("Kapalı özellikler") |
| Yedekleme düzenli çalışırken silinen veri yedekte en çok 30 gün kalır (21 yedek ömrü, 2 pay, en çok 7 sağlayıcı) | gizlilik 3 | infra/backup/lib.sh `check_retention`, `expire_snapshots`; retention-test.sh | Kod okumasıyla doğrulandı; toplam 30 günü aşarsa yedek çalışmaz. Ön koşul: sağlayıcı seçimi ve sunucuda kurulum |
| Yedek alınamazsa eski yedekler yine silinir, son veri tabanı yedeği durur | gizlilik 3 | systemd/kazuist-expire.timer (günlük `backup.sh expire`); lib.sh `old_snapshots`; retention-test.sh adım 4 | CI benzetir. Ön koşul: zamanlayıcının sunucuda kurulu olması |
| Silme listesi: hesap numarası ve iki tarih; silmeden 23 gün sonra çıkar | gizlilik 3, aydinlatma 2 | infra/backup/sql/deletions-load.sql, deletions-export.sql; lib.sh `deletion_sql`, `fetch_deletions` | Kod okumasıyla doğrulandı |
| Geri yükleme silinen hesapları yeniden kapatır; tek tek silinen kayıtları, geri alınan izinleri ve son 15 dakikayı kapsamaz; kullanıcılara duyurulur | gizlilik 3 | sql/deletions-reapply.sql; docs/runbook/yedek.md, "Silinen hesaplar" | Yeniden kapatma kod okumasıyla doğrulandı; duyuru elle yapılır |
| Web sunucusu erişim günlüğü tutulmaz | aydinlatma 2 (satır yok) | docs/runbook/ilk-kurulum.md, "Erişim günlüğü" | Karar; sunucuda denetlenmedi (ön koşul). Açılırsa aydinlatma 2'ye IP satırı eklenir |
| /kazu ve /kazu/yol sunulur | kosullar 2 ve 3; uyari ve erisilebilirlik bu sayfaları anmaz | kazu/page.tsx, kazu/yol/page.tsx: üretimde gizleyen koşul yok; yayin.ts yalnız hesapta saklamayı kapatır (`kazuHesabiAcik`) | Kod okumasıyla doğrulandı; canlı ortamda denenmedi |
| Hizmetin geri kalanı dar çekirdek: Ara ve kaynaklı özet, Kaydettiklerim, Yazma (şablon, kısaltma), Rehberler, /tespit | kosullar 2, uyari, erisilebilirlik, cerezler 2, aydinlatma 2 | (kabuk)/_kabuk/yayin.ts `ertelenenModuller` (pratik, kalemcik, atif-agi; üretimde 404); yazma/page.tsx Kalemcik kartı `modulGorunur` | Doğrulandı. Modül açılırsa (KAZUIST_MODULLER) metinler yeni sürümle güncellenir |
| Yazma projeleri yalnız Kalemcik arayüzünde | aydinlatma 2 (satır yok) | kalemcik/_bilesen/Kalemcik.tsx tek istemci; /api/v1/writing-projects ucu çalışır kalır (ADR-0038 madde 8) | Doğrulandı; uç açık olduğu için docs/kvkk/envanter.md satır 16'da tutuldu |
| Kredi satışı kapalı | kosullar 1, gizlilik 3, iade-ve-kredi giriş, ödeme metinlerinin TASLAK notu | server/billing/acik.ts `odemeAcik` (iyzico anahtarları yoksa false); byok.json `satisKapali` | Doğrulandı |
| Rehber ilerlemesi localStorage'da; pratik anahtarları üretimde yazılmaz | cerezler 2, aydinlatma 2, gizlilik 1 | rehberler/_alan/ilerleme.ts; pratik rotaları üretimde 404 (yayin.ts) | Doğrulandı |
| BYOK anahtarı yalnız sessionStorage'da, sekme kapanınca silinir (`kazuist.byok.v1`) | cerezler 2, gizlilik 1 ve 3, yapay-zeka 4, kosullar 5 | ai-gateway/src/byok/settings.ts; byok.json `form.saklama` | PR #144 dalında okundu (25 Aralık 2026). Ön koşul: dal main'e girmeden metin yayımlanmaz |
| BYOK yalnız OpenRouter; tarayıcıdan doğrudan çağrı; anahtar sunucuya gitmez | kosullar 5, aydinlatma 4, yapay-zeka 4 | byok/settings.ts `BYOK_CLIENT_PROVIDERS`; byok/client.ts `PrepareBody` (anahtar alanı yok); security-headers.ts connect-src openrouter.ai | Doğrulandı |
| BYOK isteklerinde data_collection deny, seçimle zdr | yapay-zeka 4, gizlilik 1 | adapters/index.ts; byok/client.ts `openRouter: { zdr: s.zdr }` | Doğrulandı |
| Tarayıcı göndermeden önce maskelemeyi yeniden denetler | aydinlatma 4, yapay-zeka 4 | byok/client.ts `assertMasked` (`maskesiz_metin`) | Doğrulandı |
| BYOK özet cümleleri sunucuda doğrulanır, saklanmaz | aydinlatma 2, yapay-zeka 4-5 | ara/_sunucu/ozet.ts verify `savedId: null`; client.ts `save: false` | Doğrulandı |
| BYOK aktarma modu sunulmuyor | acik-riza 3 | ara/_bilesen/OzetAlani.tsx bu modu göndermez | Arayüzde doğrulandı. Sunucu ucu (ara/_sunucu/ozet.ts) `byok_aktarma`yı yz_aktarim onayıyla hâlâ kabul ediyor; kapatma kararı casuist ve yz-gecidi'nin |
| /tespit metni cihazdan çıkmaz | cerezler 2, aydinlatma 2 | tespit/tespit.test.ts depolama ve ağ yasağı; tespit.json | Doğrulandı |
| İşlem sınırı sayacı IP ya da hesap numarasıyla, en çok bir gün | aydinlatma 2 | server/auth/rate-limit.ts `rules` (en uzun pencere 86.400 saniye); ara/_sunucu/hiz.ts; yazma/_sunucu/uclar.ts `hizlar` | Doğrulandı |
| Sunucu kayıtlarında soru, metin ve cevap yok | yapay-zeka 5, gizlilik 1, aydinlatma 2 | ai-gateway/src/observe.ts `ALLOWED`; ara/_sunucu/arama.ts; ADR-0039 | Doğrulandı |
| Özet sorusu sunucuda maskelenir, kaydedilmez | aydinlatma 2 ve 4, yapay-zeka 3 | ara/_sunucu/gecit.ts `maskQuery` | Doğrulandı |
| Yazma araçlarına verilen dosya bellekte okunur, 20 MB sınırı, tür denetimi | gizlilik 2, aydinlatma 2 | yazma/_cekirdek/metin-cikarma.ts; worker-py/docxcheck/api.py | Doğrulandı. Platform YZ kapalıyken kılavuzdan kural çıkmaz, dosya bırakılır |
| Virüs taraması | (çıkarıldı) | kodda ClamAV yok | Metinden çıkarıldı |
| JSON ve CSV veri indirme | gizlilik 4 | (hesap)/hesap/verilerim/page.tsx | Doğrulandı |
| Hesap silmede 14 gün bekleme | gizlilik 3, kosullar 9 | ACCOUNT_PURGE_GRACE_DAYS varsayılanı 14 (.env.example) | Doğrulandı |
| 18 yaş beyanı koşul kabulüyle | kosullar 4, gizlilik 6 | kayıt kutusu (hesap.json `form.riza`) | Doğrulandı (yol haritası 1.6b) |
| Kayıttan sonra e-posta adresi doğrulanır | aydinlatma 2 | server/auth/auth.ts `emailOTP`; kayıt sonrası adım PR #143 dalında | Kod main'de var; kayıt sonrası adım için ön koşul: PR #143 |
| Koşul kabulü, 18 yaş beyanı ve sunulan aydınlatma sürümü ayrı kaydedilir | aydinlatma 2 | ADR-0044 (önerildi, `mimar/riza-ve-kaynakca-kararlari` dalı) | Doğrulandı: `_bilesen/riza-kaydi.ts` |
| Kaldırma talebi e-postayla | kaldirma 2 | sitede form ve kayıt sayfası bağlantısı yok | Metin buna göre yazıldı |
| Hesapsız KVKK başvurusu e-posta veya yazılı | basvuru | /hesap/kvkk var, hesapsız form yok | Metin buna göre yazıldı |
| Yeni abonelik satılmaz | iade-ve-kredi 6, on-bilgilendirme 7, abonelik | (odeme)/odeme/page.tsx `abonelikSatisiKapali` | Doğrulandı |
| Analitik etkin değil | cerezler 1, gizlilik 1 | kodda Umami SDK'sı yok | Doğrulandı |
| Giriş çerezleri ve süreleri | cerezler 1 | server/auth/auth.ts (`cookiePrefix`, oturum 30 gün, `updateAge` 1 gün); Better Auth passkey ve two-factor eklentileri | Kod okumasıyla doğrulandı; canlı ortamda denenmedi |
| Veri tabanı internete kapalı | gizlilik 2 | ADR-0033 karar 2 | Ön koşul (review.md P2) |
| Koyu tema | (çıkarıldı) | plan 12 madde 2 | Metinden çıkarıldı |
| Ödeme adımında hukuki metin gösterimi | on-bilgilendirme, mesafeli-satis | legal-presentation.ts `pdf` şartı; _hukuki/test/odeme-gosterimi.test.tsx | Ayrıştırıcı düzeldi, alanlar eklendi; yayın onayı ve {{KEP}} bekleniyor |
