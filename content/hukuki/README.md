# content/hukuki

TASLAK, Tarık onayı bekliyor. Sürüm: 2026-12-30 (hesapsız ilk yayın, ADR-0049; öncesi 2026-12-26, hesaplı dar yayın,
ADR-0047). Sahibi: hukuk-uyum ajanı (docs/sahiplik.md).

İlk yayında dokuz metin görünür: uyari, aydinlatma, gizlilik, cerezler, kosullar, yapay-zeka, basvuru, kaldirma,
erisilebilirlik. acik-riza, iade-ve-kredi, on-bilgilendirme, mesafeli-satis ve abonelik hesapsız kipte gösterilmez ve hiçbir
yerden bağlanmaz (docs/istekler/hukuk-uyum-hesapsiz-kip.md). Dokuz metin birlikte `yayinda` yapılır.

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
`[DOĞRULANACAK: ...]` işaretleri onaydan önce kapatılır. Hesapsız sürümde açık yer tutucular: `SORUMLU_KISI` (uyari),
`EPOSTA_KUTUSU_SAGLAYICISI_VE_ULKESI` (aydinlatma 4), `VERGI_DAIRESI` ve `VKN` (uyari), `KEP` (uyari, aydinlatma 1, basvuru).
İlk ikisi doldurulmadan yayın olmaz. Vergi ve KEP bilgisi yoksa o satırlar silinir. Erişilebilirlik beyanındaki iki işaret
ölçümle kapanır. Yurt dışı aktarım için var olmayan bir sözleşme ya da dayanak yazılmaz.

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
eklenir ve yeniden onaylanır. Eski ifadeler üç sürümdedir; "Eski metin" sütunu hangisine bakılacağını, bölüm numaraları o
sürümdeki yeri söyler:

- A: 2026-12-23.1, `git show 066d794:content/hukuki/tr/<dosya>`
- B: 2026-12-25, `git show 0ebc271:content/hukuki/tr/<dosya>`
- C: 2026-12-26.1, `git show b543afc:content/hukuki/tr/<dosya>`

| Özellik | Onu açan | Eski metin | Geri eklenecek yer |
|---|---|---|---|
| Hesap (kayıt, giriş, hesap sayfaları) | `KAZUIST_HESAP=1`; önce ADR-0049 madde 5 ve 7 (barındırma yeri ve m.9 dayanağı) | C | aydinlatma 2, 3, 4, 5, 6; gizlilik 1, 2, 3, 4, 6, 7; cerezler 1 ve 2; kosullar 4, 5, 9, 10; basvuru. Tablodaki öteki özelliklerin çoğu hesap ister: önce bu satır uygulanır. **Dikkat:** üretimde kayıt, metinler `yayinda` olsa bile kapalı kalır; açmak için hesaplı aydinlatma ve kosullar metinlerinin `date` değeri `apps/web/src/server/auth/sign-up-gate.ts` içindeki `accountTextsSince`'e yazılır |
| Ara ve kaynaklı özet | `KAZUIST_MODULLER` (`ara`) | B | aydinlatma 2 (arama, özet sorusu) ve 4; gizlilik 1; yapay-zeka 1, 2, 3, 4, 5, 6; kosullar 2, 3, 4, 5, 8; uyari. Önce bu modüllerin işlem sınırı sayacı aydinlatma 2'deki satırla eşleştirilir (docs/istekler/hukuk-uyum-prova-hesabi-ve-www.md) |
| Yargı kararı ve makale gösterimi, atıf ağı | `KAZUIST_MODULLER` (`ara`, `atif-agi`) ve yüklenmiş derlem | B | aydinlatma 2 (yargı kararlarındaki kişiler); gizlilik 5; kaldirma 1, 3, 4; kosullar 6 ve 7 (resmî metinler, künye, CSL); uyari; erisilebilirlik (PDF belgeler) |
| Kaydettiklerim | `KAZUIST_MODULLER` (`kaydettiklerim`) | B | aydinlatma 2; gizlilik 3 (yedekten dönen not) ve 4 (indirilen dosyanın kapsamı); kosullar 2 ve 4 |
| Yazma araçları | `KAZUIST_MODULLER` (`yazma`) | B | aydinlatma 2; gizlilik 2 (dosya sınırı); kosullar 2 ve 6; uyari |
| /tespit | `KAZUIST_MODULLER` (`tespit`) | B | aydinlatma 2; gizlilik 1; cerezler 2; kosullar 2 |
| Platform yapay zekâsı ve günlük ücretsiz hak | `platformAiAvailable`, `YAZMA_YZ`; platform anahtarları | A | aydinlatma 2 (ücretsiz hak sayacı, kılavuzdan çıkarılan kurallar) ve 4; gizlilik 1; yapay-zeka 3, 4, 5, 7; kosullar 5; iade-ve-kredi giriş |
| Kredi satışı | `odemeAcik` (iyzico anahtarları) | A | aydinlatma 2 ve 4 (sipariş, ödeme, fatura, iyzico, e-Arşiv); gizlilik 3 (TTK, VUK ve mesafeli satış süreleri); kosullar dayanak (6502 sayılı Kanun) ve 5; yapay-zeka 7. kosullar 9'a yeni cümle: "Silme talebiyle sona eren abonelik geri gelmez." |
| Hesapta saklama ("Hesabımda sakla") | `KAZUIST_KAZU_HESAP` | A | aydinlatma 2, gizlilik 1, 3 ve 4, kosullar 6 ve 7, cerezler 2 (gönderilen kayıtlar ve iki `yedek` anahtarı). yapay-zeka 5: kullanım kaydı hesap kopyasıyla sunucuya gider, "sunucumuza gönderilmez" sözü "Çalışmanızı hesabınızda saklamazsanız" koşuluna bağlanır. Saklama doğrulanmış e-posta ister ve hesap başına yer sınırı vardır; ikisi de yazılır |
| Google ve Apple ile giriş | Giriş ekranında düğme yok; sunucu ayarı isteğe bağlı | A | aydinlatma 2, 3 ve 4; cerezler 1 (kazuist.state) |
| Tarayıcı bildirimi | Arayüzde cihaz kaydı yapan kod yok | A | aydinlatma 2 ve 4 |
| iOS uygulaması | Depoda yok | A | aydinlatma 2, 3 ve 4; kosullar 1; gizlilik 3 |
| Kampanya izni | `kampanyaIzniAcik` (`KAZUIST_KAMPANYA_IZNI`); önce İYS bağlantısı ve doğrulanmış adres denetimi | A | aydinlatma 2 (kampanya satırı), acik-riza 2 ("şu anda kullanılmaz" notu çıkar) |
| Analitik | Kodda yok | A | aydinlatma 2; cerezler 1 (tercih paneli ve rıza cümlesi C sürümünde cerezler 3 ve 4) |
| Pratik | `KAZUIST_MODULLER` (`pratik`) | A | aydinlatma 2, cerezler 2 (iki `kazuist.pratik` anahtarı) |

## Ürün davranışıyla tutarlılık

Metinlerdeki her somut sözün kanıtı (dosya, satır ya da test) tek yerdedir: `docs/istekler/hukuk-uyum-soz-kanit.md`. Bir metin
değişince o tablo aynı değişiklikte güncellenir. Kanıtı olmayan söz ya metinden çıkar ya da tabloda "kanıt yok" diye durur ve
yayından önce karara bağlanır.
