---
title: Gizlilik politikası
slug: gizlilik
route: /hukuki/gizlilik
lang: tr
binding: true
version: 2026-12-26.1
date: 2026-12-26
status: taslak
---

> TASLAK, Tarık onayı bekliyor. Sürüm tarihi: 26 Aralık 2026. Bu sürüm ilk yayını anlatır (ADR-0047): arama, yazma
> araçları, /tespit ve yargı kararları bölümü çıkarıldı (content/hukuki/README.md, "Kapalı özellikler"). Silinen hesabı geri
> açma yolu, indirilen dosyanın kapsamı ve anahtarın geri gelebildiği durum yazıldı. 72 saat süresi Kurul'un 24 Ocak 2019
> tarihli ve 2019/10 sayılı kararındandır (kvkk.gov.tr/Icerik/5362, 25 Aralık 2026'da okundu). 3. bölümdeki işaret, yedek
> sağlayıcısı seçilene kadar açıktır.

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
  gönderilmez. Tarayıcınız kapanan sekmeyi geri açarsa anahtar da geri gelebilir.
- Yazım masasındaki taslağınız, tez yol haritanız, düzeltme listeniz, yapay zekâ kullanım kaydınız ve rehber
  işaretleriniz tarayıcınızda kalır, sunucumuza gönderilmez. Ayrıntı: [Çerez politikası](/hukuki/cerezler).
- Yazım masasına ve yol haritasına yazdıklarınız ile Kazu'nun yorumları sunucumuza gelmez, bu yüzden sunucu kayıtlarında
  (log) da yer almaz.

## 2. Güvenlik

Bağlantılar TLS ile şifrelenir. Oturum çerezleri HttpOnly, Secure ve SameSite=Lax ayarlıdır. Veri tabanı
internete kapalıdır. İki adımlı doğrulama anahtarları şifreli tutulur. Yönetici işlemleri denetim kaydına yazılır.

Kişisel verileriniz kanuna aykırı yolla başkasının eline geçerse durumu öğrendiğimiz andan itibaren gecikmeden, en geç
72 saat içinde Kişisel Verileri Koruma Kurulu'na bildiririz. Etkilenen kişileri belirledikten sonra onlara da makul olan
en kısa sürede haber veririz: iletişim adresi varsa doğrudan, yoksa web sitemizden (KVKK m.12/5; Kurul'un 24 Ocak 2019
tarihli ve 2019/10 sayılı kararı).

## 3. Saklama ve silme

Hesap verileri hesabınız açık olduğu sürece tutulur. Hesabınızı web'den silebilirsiniz (/hesap/verilerim). Silme
talebinden sonra 14 gün içinde vazgeçebilirsiniz: giriş sayfasında e-posta adresinize tek kullanımlık kod isteyin, kodu
girin ve hesabı geri açmayı seçin. Hesap kendiliğinden geri açılmaz. E-posta adresiniz doğrulanmışsa kapatma sırasında son
günü yazan bir ileti göndeririz. Süre bitince hesap verileri silinir.

Hesap silindiğinde koşul kabulü, bilgilendirme, izin ve denetim kayıtlarında kimliğiniz yerine gizli anahtarla alınmış
tek yönlü bir özet kalır. Hesabınızdan yaptığınız KVKK başvurusunun türü, durumu, tarihleri ve cevabımızın özeti kalır;
adınız, iletişim bilgileriniz ve yazdığınız açıklama silinir.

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
  Hesabınızı geri açarsanız kayıt listenin bir sonraki yenilenmesinde çıkar.
- Sunucu birden kaybolursa son 15 dakikada gönderilen hesap silme istekleri listede olmayabilir.
- Yedekten sonra geri aldığınız izinler ve değiştirdiğiniz hesap ayarları eski haline dönebilir. Böyle bir geri dönüşü
  kullanıcılara duyururuz; işlemi yeniden yapmanız gerekebilir.

### Satış kayıtları

Kredi satışı henüz açılmamıştır; satış ve fatura kaydı oluşmaz.

### Yazım masası ve tez yol haritası

- Çalışmanız yalnız tarayıcınızda durur; bizde kopyası yoktur. Tarayıcı verilerini silerseniz ya da cihazınızı
  kaybederseniz onu geri getiremeyiz. Kendi yedeğinizi alın.
- Hesabınızı silmek ya da çıkış yapmak, tarayıcınızdaki taslağı, yol haritasını, düzeltme listesini ve kullanım kaydını
  kaldırmaz. Bunları tarayıcı verilerini silerek kaldırırsınız. Ortak kullanılan bir bilgisayarda bunu unutmayın.

### Kendi yapay zekâ anahtarınız

Anahtarınız sekmeyi kapatınca silinir; tarayıcınız kapanan sekmeyi geri açarsa geri gelebilir. Kesin olarak silmek için
"Kendi YZ anahtarınız" sayfasındaki (/hesap/yz-anahtari) "Anahtarı sil" düğmesini kullanın. Anahtar bizde olmadığı için
hesabınızı silmek onu etkilemez; OpenRouter hesabınızdaki anahtarı OpenRouter'da ayrıca iptal edebilirsiniz.

## 4. Verilerinizi indirme

Hesap sayfasından (/hesap/verilerim) hesap verilerinizi JSON ve CSV olarak indirebilirsiniz. Dosyada şunlar vardır:
kimlik ve profil bilgileriniz, rolleriniz, giriş yöntemleriniz ve geçiş anahtarlarınız, oturumlarınız, edu.tr
doğrulamanız, koşul kabulü ile izin kayıtlarınız, bildirim tercihleriniz ve hesap etkinliğiniz.

Dosyada olmayanlar: parola özeti gibi gizli güvenlik bilgileri, KVKK başvurularınız ve yalnız tarayıcınızda duran
çalışmalarınız. Burada bulamadığınız bir veri için [başvuru](/hukuki/basvuru) yapabilirsiniz. Çalışmalarınızın yedeğini
yazım masasından ya da yol haritasından indirirsiniz.

## 5. Yargı kararlarındaki kişisel veriler

Kazuist şu anda yargı kararı yayımlamaz. Karar yayımlamaya başlarsa bu bölüm önce yeni sürümle yazılır.

## 6. Çocuklar

Kazuist lisansüstü öğrenciler ve akademisyenler için tasarlanmıştır; 18 yaşından küçüklere yönelik değildir. Kayıt
sayfasında kullanım koşullarını kabul ederken 18 yaşını doldurduğunuzu da beyan edersiniz. Hesabınız giriş sayfasındaki
tek kullanımlık kodla açıldıysa bu beyan hesap sayfanızda istenir.

## 7. Değişiklikler

Bu politika değişirse sürüm tarihi güncellenir; esaslı değişiklikler e-postayla bildirilir.

## 8. İletişim

teknoloji@kulular.com. Künye: [Hukuki uyarı ve künye](/hukuki/uyari).
