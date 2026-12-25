---
title: Yapay zekâ politikası
slug: yapay-zeka
route: /hukuki/yapay-zeka
lang: tr
binding: true
version: 2026-12-25.1
date: 2026-12-25
status: taslak
---

> TASLAK, Tarık onayı bekliyor. Sürüm tarihi: 25 Aralık 2026. Bu sürüm yalnız kendi anahtarınızla çalışan ilk yayını
> anlatır (docs/kararlar.md, 17 Kasım 2026): platform modu, günlük ücretsiz hak ve kredi bölümleri çıkarıldı
> (content/hukuki/README.md, "Kapalı özellikler"). Üniversite kuralı sorusu ve anahtarın yalnız açık sekmede durması
> eklendi (packages/ai-gateway/src/byok/settings.ts, apps/web/src/app/kazu/_cekirdek/yz-kayit.ts). Avrupa Birliği
> notundaki geçiş süresi cümlesi, süre 2 Aralık 2026'da bittiği için kaldırıldı (Tüzük (AB) 2024/1689 m.111/4,
> Komisyonun AI Act Service Desk sitesi, 25 Aralık 2026'da okundu).

## 1. Kazuist'te yapay zekânın rolü

Kazuist bir araştırma ve öğrenme aracıdır. Yapay zekâ iki yerde çalışır: aramadaki kaynaklı özette ve "Kazu'ya sor"da.
İkisi de yalnız kendi OpenRouter anahtarınızı eklediyseniz ve düğmeye bastığınızda çalışır. Kaynaklı özet, bulunan
kararları ve mevzuatı özetler; her cümle dayandığı kaynak pasajına bağlanır. Kazuist kişiye özgü hukuki mütalaa vermez,
avukatlık hizmeti sunmaz; çıktıyı değerlendirme ve kullanma sorumluluğu kullanıcıdadır.

### Kazu ne yapar, ne yapmaz

Kazu, yazım masasında (/kazu) ve tez yol haritasında (/kazu/yol) çalışmanızı sorgular. Yalnız siz "Kazu'ya sor"
dediğinizde çalışır.

- Yazdığınızdaki eksik, belirsiz ya da çelişkili yerleri gösterir ve soru sorar. Bir seferde en çok dört yorum ve
  sıradaki tek bir iş verir.
- Metni sizin yerinize yazmaz, hazır cümle vermez, kaynak önermez.
- Her yorum metninizden bir alıntıya bağlanır. Alıntısı metninizde bulunmayan yorum gösterilmez. Sizin yazmadığınız
  kaynak, kişi adı, yüzde ya da ondan büyük sayı içeren yorumlar da elenir. Bu eleme otomatiktir ve hata yapabilir.
- Tez danışmanınızın yerine geçmez. Yorumu kabul etmek zorunda değilsiniz; kararı siz ve danışmanınız verirsiniz.

### Üniversitenizin kuralı

Kazu, metninizi göndermeden önce üniversitenizin tez çalışmasında yapay zekâya izin verip vermediğini sorar. Cevabınız
tarayıcınızda durur ve onu istediğiniz zaman değiştirebilirsiniz.

| Cevabınız | Kazu ne yapar |
|---|---|
| İzin veriyor; beyan etmem şartıyla izin veriyor | "Kazu'ya sor" bütün adımlarda çalışır |
| İzin veriyor, ama tez taslağını yüklemeyi yasaklıyor; bilmiyorum | Yalnız tez konusu, yeterlik ve savunma adımlarında çalışır. Öteki adımlarda metin gönderilmez, onun yerine kendinize soracağınız hazır sorular gösterilir |
| İzin vermiyor | Hiçbir metin gönderilmez; hazır sorular gösterilir |

Cevabın doğruluğu size aittir. Kazuist üniversitenizin kuralını denetlemez.

## 2. Kaynak bağlama ve çekimserlik

- Dayanağı gösterilemeyen cümle gösterilmez.
- Dayanak yetersizse özet üretilmez.
- Yarıda kesilen cevap tam bir özet ya da yorum sayılmaz ve gösterilmez.
- Özet, kaynağın yerine geçmez; karar ve mevzuat metnine bağlantı her zaman verilir.

## 3. Kişisel verilerin maskelenmesi

Sorunuz ve metniniz yapay zekâ sağlayıcısına gitmeden önce kimlik numarası, telefon, e-posta, IBAN gibi
tanımlayıcılar ve tanınan kişi adları [KİŞİ-1], [TELEFON] gibi etiketlere çevrilir. Bunu kaynaklı özette Kazuist
sunucusu, "Kazu'ya sor"da tarayıcınız yapar. Eşleme yalnız istek süresince bellekte tutulur. Kararlar ise yayından önce
anonimleştirilmiştir. Maskeleme otomatik bir işlemdir ve hata yapabilir; sağlık ya da ceza kaydı gibi özel nitelikli
kişisel verilerinizi soru olarak yazmayın.

### Maskelemenin yakalayamadıkları

Adlar kurallarla tanınır: unvanla yazılan adlar (Av., Dr., Sayın gibi) ve bilinen bir ön adla birlikte yazılan
soyadları. Tek başına yazılan ad ya da soyadı, listede olmayan adlar ve yabancı adlar gözden kaçabilir. Adres, doğum
tarihi ve dosya numarası maskelenmez. Bir kişi adı geçmeden de olay ayrıntısından tanınabilir.

Bu yüzden "Kazu'ya sor" demeden önce:

- Görüştüğünüz kişilerin ve çalışmanızda geçen başka kişilerin adını çıkarın ya da kod adı kullanın (Katılımcı 1 gibi).
- Sağlık, ceza kaydı, din, siyasi görüş gibi hassas bilgileri ve gizli dosya ayrıntılarını metinden çıkarın.
- Göndermeden önce ekrandaki önizlemeyi okuyun; yazdıklarınız orada göründüğü hâliyle gider.

## 4. Metniniz nereye gider

| Nerede | Metin nereye gider |
|---|---|
| "Kazu'ya sor" | Tarayıcınız metni maskeler ve sizin anahtarınızla doğrudan OpenRouter'a (ABD) gönderir. İstek ve cevap Kazuist sunucusundan geçmez |
| Kaynaklı özet | Kazuist sunucusu soruyu ve kaynak pasajlarını maskeler ve tarayıcınıza imzalı bir paket olarak döner; tarayıcınız paketi sizin anahtarınızla doğrudan OpenRouter'a (ABD) gönderir. Kazuist sunucusu OpenRouter'a bağlanmaz ve anahtarınızı görmez |

OpenRouter isteği, seçtiğiniz modeli çalıştıran şirkete iletir. İstek tarayıcınızdan sizin OpenRouter hesabınızla
yapıldığı için OpenRouter, IP adresinizi ve hesap bilgilerinizi görür. OpenRouter'ın ve seçtiğiniz modeli sunan
sağlayıcının koşulları ve gizlilik politikası geçerlidir; kullanım bedelini OpenRouter'a siz ödersiniz. Kendi
anahtarınızı şimdilik yalnız OpenRouter için kullanabilirsiniz; OpenRouter üzerinden Anthropic, OpenAI ve Google
modellerine erişilebilir.

Her istekte veri toplayan sağlayıcılar dışarıda bırakılır (`provider.data_collection: "deny"`). "Gizlilik öncelikli"
seçeneğini işaretlerseniz istek ayrıca yalnız sıfır veri saklama uç noktalarına yönlendirilir (`provider.zdr: true`);
bazı modeller o zaman kullanılamayabilir.

### Kaynaklı özet nasıl çalışır

1. Sorunuz ve sayfadaki arama süzgeçleri Kazuist sunucusuna gider; anahtarınız bu isteğe eklenmez. Sunucu en ilgili
   kaynak pasajlarını seçer, soruyu ve pasajları maskeler ve on dakika geçerli, tek kullanımlık imzalı bir paket
   döner. Bu adım için giriş yapmış olmanız gerekir.
2. Tarayıcınız paketi göndermeden önce metinde kimlik numarası, telefon, e-posta, IBAN gibi bir tanımlayıcının
   kalıp kalmadığını yeniden denetler; kalmışsa istek OpenRouter'a gönderilmez.
3. Tarayıcınız maskelenmiş metni sizin anahtarınızla doğrudan OpenRouter'a gönderir.
4. Gelen her cümle gösterilmeden önce tarayıcınızda kaynağıyla karşılaştırılır, ardından Kazuist sunucusunda yeniden
   doğrulanır. Doğrulama için özetin cümleleri sunucuya gider; kaydedilmez ve içerik kayda yazılmaz.

### "Kazu'ya sor" nasıl çalışır

1. Yalnız siz düğmeye bastığınızda ve üniversitenizin kuralı için verdiğiniz cevap o adıma izin veriyorsa çalışır.
   Çalışmanızın kendiliğinden kaydedilmesi Kazu'ya metin göndermez.
2. İlk kullanımda gidecek metin gösterilir ve göndermek isteyip istemediğiniz sorulur. Cevabınız bu tarayıcıda
   hatırlanır. Sonraki kullanımlarda gidecek metni isterseniz önizlemede açabilirsiniz.
3. O adımda yazdıklarınız ya da yazım masasında seçtiğiniz bölüm, gerektiğinde araştırma sorunuzla birlikte gider; bütün
   çalışmanız gitmez. Yanında çalışma türünüz ya da yol haritasındaki programınız ve yarıyılınız, seçtiyseniz
   çalışma alanınız ve doktora tezinizin hedeflediği nitelik de gider; önizleme bunları da gösterir. Bir seferde en çok 13.000 karakter metin gönderilir.
4. Tarayıcınız metni maskeler, bir tanımlayıcı kalıp kalmadığını yeniden denetler ve metni sizin anahtarınızla doğrudan
   OpenRouter'a (ABD) gönderir. Kimlik numarası, telefon, e-posta ya da IBAN gibi bir tanımlayıcı kalmışsa istek
   gönderilmez. Bu denetim kişi adlarını kapsamaz. Dipnotlarınızın metni gönderilmez; yalnız yerleri ve boş ya da kaynağı
   aranacak olanlar bildirilir.
5. Yorumlar tarayıcınıza gelir ve çalışmanızla birlikte tarayıcınızda durur.

### Anahtarınızın saklanması

Anahtar yalnız açık sekmede, tarayıcının oturum deposunda (sessionStorage) durur ve sekmeyi kapatınca silinir. Kazuist
sunucusuna gönderilmez. Yeni bir sekmede anahtarı yeniden girmeniz gerekir; bu yüzden onu bir parola yöneticisinde
saklayın. "Anahtarı dene" düğmesi anahtarınızı tarayıcınızdan doğrudan OpenRouter'a sorar; yanıt saklanmaz. Anahtarı
sekme açıkken "Kendi YZ anahtarınız" sayfasından (/hesap/yz-anahtari) da silebilirsiniz.

Yalnız Kazuist için oluşturduğunuz ve harcama sınırı koyduğunuz ayrı bir anahtar kullanmanızı öneririz. OpenRouter,
sınırı olmayan anahtarların tarayıcıda kullanılmamasını önerir; Kazuist böyle bir anahtarı denediğinizde sizi uyarır.

### Ücretsiz model uyarısı

Adı `:free` ile biten ücretsiz OpenRouter modellerinde kullanım sınırları düşüktür ve sağlayıcı koşulları farklı
olabilir. Kazuist veri toplayan sağlayıcıları dışarıda bıraktığı için ücretsiz modeller bazen yanıt vermeyebilir.
Ücretsiz modellerle hassas metin göndermeyin.

Tez metniniz ücretsiz bir modele hiç gitmez: yazım masasında, tez önerisinde ve izleme raporunda ücretsiz model seçtiyseniz
Kazu metni göndermez, ücretli bir model seçmenizi ister. Tez konusu, yeterlik ve savunma adımlarında ücretsiz model
kullanabilirsiniz; Kazu bunun için ayrı bir onay ister. Onayınız bu tarayıcıda hatırlanır.

## 5. Kayıt (log)

İçerik kayda yazılmaz. OpenRouter'a giden çağrı Kazuist sunucusundan geçmez; Kazuist bu çağrının içeriğini, cevabını ve
maliyetini görmez. Kaynaklı özette doğrulama için sunucuya gelen cümleler saklanmaz ve kayda yazılmaz.

### Kullanım kaydınız ve beyan taslağı

Kazu'dan her yorum aldığınızda tarayıcınıza bir satır yazılır: tarih, adım, model adı ve rastgele bir numara. Metniniz
bu kayda girmez ve kayıt sunucumuza gönderilmez.

Yazım masasının ve yol haritasının teslim adımında bu kayıttan bir yapay zekâ kullanım beyanı taslağı çıkar.
Taslağı siz düzeltir ve tamamlarsınız: yorumları nasıl doğruladığınızı, Kazuist dışında kullandığınız araçları ve kayıtta
görünmeyen kullanımları (başka bir cihazda yaptıklarınız ya da tarayıcı verileriyle silinenler) sizin eklemeniz gerekir.
Kurumunuzun kendi beyan formu varsa o esastır.

## 6. Yapay zekâ ile üretilen içerik

Kaynaklı özet ve Kazu'nun yorumları yapay zekâ ile üretilir; bir insan tarafından yazılmaz ve gösterilmeden önce bir
insan tarafından okunmaz. İkisini de kullandığınızda bir yapay zekâ sistemiyle etkileşime girersiniz. Bu bilgi, Avrupa
Birliği'ndeki kullanıcılar için Yapay Zekâ Tüzüğü'nün (Tüzük (AB) 2024/1689) 50. maddesinin 1. fıkrası gereğince de
verilir. Kazuist yargı makamlarına karar desteği sunmak amacıyla tasarlanmamıştır; hedef kullanıcısı öğrenci,
akademisyen ve meslek adaylarıdır.
