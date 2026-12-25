---
title: Gizlilik politikası
slug: gizlilik
route: /hukuki/gizlilik
lang: tr
binding: true
version: 2026-12-25.2
date: 2026-12-25
status: taslak
---

> TASLAK, Tarık onayı bekliyor. Sürüm tarihi: 25 Aralık 2026. Bu sürümde platform yapay zekâsı, satış kayıtları ve
> hesapta saklama çıkarıldı (ilk yayında kapalı; content/hukuki/README.md, "Kapalı özellikler"), anahtarın yalnız açık
> sekmede durduğu yazıldı ve ihlal bildirimine 72 saat eklendi (Kurul'un 24 Ocak 2019 tarihli ve 2019/10 sayılı kararı,
> kvkk.gov.tr/Icerik/5362, 25 Aralık 2026'da okundu). 3. bölümdeki yedek süresi
> infra/backup/lib.sh'e göre yazıldı (.2); işaret, yedek sağlayıcısı seçilene kadar açıktır.

Bu politika, Kazuist'in kişisel verileri nasıl koruduğunu anlatır. Yasal bilgilendirme
[aydınlatma metnindedir](/hukuki/aydinlatma); bu sayfa onu tamamlar.

## 1. İlkeler

- Kazuist'in uygulaması, veri tabanı ve dosya deposu Hetzner Online GmbH'nin Almanya'daki veri merkezinde
  çalışır. Bu yurt dışı aktarımın dayanağı [aydınlatma metninin](/hukuki/aydinlatma) 5. bölümündedir.
- Reklam yoktur; verileriniz satılmaz ve reklam amacıyla paylaşılmaz.
- Üçüncü taraf izleme betiği kullanılmaz. Analitik şu anda etkin değildir; etkinleştirilirse yalnız açık rızanızla
  ve kendi sunucumuzda çalışır.
- Yapay zekâ yalnız kendi OpenRouter anahtarınızla ve siz düğmeye bastığınızda çalışır. Maskelenmiş metin
  tarayıcınızdan doğrudan OpenRouter'a gider ve her istekte veri toplayan sağlayıcılar dışarıda bırakılır. Maskeleme her
  adı yakalamaz. Ayrıntı: [Yapay zekâ politikası](/hukuki/yapay-zeka), 3. ve 4. bölümler.
- Anahtarınız yalnız açık sekmede, tarayıcının oturum deposunda durur; sekmeyi kapatınca silinir. Kazuist sunucusuna
  gönderilmez.
- Yazım masasındaki taslağınız, tez yol haritanız, yapay zekâ kullanım kaydınız, rehber işaretleriniz ve /tespit
  sayfasına yapıştırdığınız metin tarayıcınızda kalır, sunucumuza gönderilmez. Ayrıntı:
  [Çerez politikası](/hukuki/cerezler).
- Sorduğunuz sorular, yazdığınız metinler ve yapay zekâ cevapları sunucu kayıtlarına (log) yazılmaz.

## 2. Güvenlik

Bağlantılar TLS ile şifrelenir. Oturum çerezleri HttpOnly, Secure ve SameSite=Lax ayarlıdır. Veri tabanı
internete kapalıdır. Yazma araçlarına yüklenen dosyalar tür denetimi ve 20 MB boyut sınırından geçer, bellekte okunur
ve diske yazılmaz. İki adımlı doğrulama anahtarları şifreli tutulur. Yönetici işlemleri denetim kaydına yazılır.

Kişisel verileriniz kanuna aykırı yolla başkasının eline geçerse durumu öğrendiğimiz andan itibaren gecikmeden, en geç
72 saat içinde Kişisel Verileri Koruma Kurulu'na bildiririz. Etkilenen kişileri belirledikten sonra onlara da makul olan
en kısa sürede haber veririz: iletişim adresi varsa doğrudan, yoksa web sitemizden (KVKK m.12/5; Kurul'un 24 Ocak 2019
tarihli ve 2019/10 sayılı kararı).

## 3. Saklama ve silme

Hesap verileri hesabınız açık olduğu sürece tutulur. Hesabınızı web'den silebilirsiniz; silme talebinden sonra 14 gün
içinde vazgeçebilirsiniz, süre bitince hesap verileri silinir.

Hesap silindiğinde koşul kabulü, bilgilendirme, izin ve denetim kayıtlarında kimliğiniz yerine tek yönlü özet kalır.

### Yedekler

Kayıp ve arızaya karşı şifreli yedek alırız. Sildiğiniz veri yedeklerde bir süre daha kalır:

- Yedekleme düzenli çalışırken bu süre en çok 30 gündür. Bir yedek 21 gün saklanır; kalan süre, temizliğin ve yedek
  sağlayıcısının kendi kopyalarının payıdır [DOĞRULANACAK: seçilen yedek sağlayıcısının silinen dosyayı en çok 7 gün
  tuttuğu].
- Yedekleme arızalanır ve yeni yedek alınamazsa eski yedekler yine silinir, ama veri tabanının son yedeği durur, çünkü
  elimizdeki tek kopya odur. Onun süresi, arıza giderilene kadar uzar. Sunucu ya da yedek deposu hiç çalışmıyorsa silme de
  arıza bitene kadar bekler.

Yedekten geri dönmemiz gerekirse:

- Silinmesini istediğiniz hesabı yeniden kapatır ve sileriz. Bunun için hesap numaranızı, silme isteğinizin ve silmenin
  tarihini ayrı bir listede tutarız; listede adınız ve e-posta adresiniz yoktur. Yedekleme düzenli çalışırken bu kayıt,
  hesabınız silindikten 23 gün sonra listeden çıkar; listenin yedekteki eski kopyaları en çok 9 gün sonra silinir.
- Sunucu birden kaybolursa son 15 dakikada gönderilen hesap silme istekleri listede olmayabilir.
- Yedekten sonra tek tek sildiğiniz kayıtlar (örneğin bir not) ve geri aldığınız izinler eski haline dönebilir. Böyle bir
  geri dönüşü kullanıcılara duyururuz; silme ya da geri alma işlemini yeniden yapmanız gerekebilir.

### Satış kayıtları

Kredi satışı henüz açılmamıştır; satış ve fatura kaydı oluşmaz.

### Yazım masası ve tez yol haritası

- Çalışmanız yalnız tarayıcınızda durur; bizde kopyası yoktur. Tarayıcı verilerini silerseniz ya da cihazınızı
  kaybederseniz onu geri getiremeyiz. Kendi yedeğinizi alın.
- Hesabınızı silmek ya da çıkış yapmak, tarayıcınızdaki taslağı, yol haritasını ve kullanım kaydını kaldırmaz. Bunları
  tarayıcı verilerini silerek kaldırırsınız. Ortak kullanılan bir bilgisayarda bunu unutmayın.

### Kendi yapay zekâ anahtarınız

Anahtarınız sekmeyi kapatınca silinir. Daha önce silmek isterseniz "Kendi YZ anahtarınız" sayfasındaki
(/hesap/yz-anahtari) "Anahtarı sil" düğmesini kullanın. Anahtar bizde olmadığı için hesabınızı silmek onu etkilemez;
OpenRouter hesabınızdaki anahtarı OpenRouter'da ayrıca iptal edebilirsiniz.

## 4. Verilerinizi indirme

Hesap sayfasından (/hesap/verilerim) hesap verilerinizi JSON ve CSV olarak indirebilirsiniz. Yalnız tarayıcınızda duran
çalışmalar bu dosyada yer almaz.

## 5. Yargı kararlarındaki kişisel veriler

Kazuist, resmî kaynaklarda yayımlanmış kararları anonimleştirerek sunar. Taraf, vekil, tanık, bilirkişi,
ilk derece hâkimi ve savcı adları; kimlik numarası, adres, telefon, IBAN, plaka gibi tanımlayıcılar
maskelenir. Kişi adları arama dizinine ve öneri listelerine girmez. Sağlık, ceza mahkûmiyeti gibi özel
nitelikli veriler genelleştirilir. Anonimleştirme otomatik bir işlemdir ve hata yapabilir. Bir kararda sizinle
ilgili bilgi gördüyseniz [kaldırma talebi](/hukuki/kaldirma) gönderebilirsiniz.

## 6. Çocuklar

Kazuist hukuk öğrencileri, akademisyenler ve meslek adayları için tasarlanmıştır; 18 yaşından küçüklere
yönelik değildir. Hesap açarak ve kullanım koşullarını kabul ederek 18 yaşını doldurduğunuzu beyan edersiniz.

## 7. Değişiklikler

Bu politika değişirse sürüm tarihi güncellenir; esaslı değişiklikler e-postayla bildirilir.

## 8. İletişim

teknoloji@kulular.com. Künye: [Hukuki uyarı ve künye](/hukuki/uyari).
