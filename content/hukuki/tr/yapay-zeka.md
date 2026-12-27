---
title: Yapay zekâ politikası
slug: yapay-zeka
route: /hukuki/yapay-zeka
lang: tr
binding: true
version: 2026-12-26.1
date: 2026-12-26
status: taslak
---

> TASLAK, Tarık onayı bekliyor. Sürüm tarihi: 26 Aralık 2026. Bu sürüm yalnız ilk yayında açık olan "Kazu'ya sor"u
> anlatır (ADR-0047); kaynaklı özet çıkarıldı (content/hukuki/README.md, "Kapalı özellikler"). Hazır cümle, maskeleme ve
> kullanım kaydı sözleri koda göre düzeltildi, savunma adımının kapandığı yazıldı. Her sözün kanıtı:
> docs/istekler/hukuk-uyum-soz-kanit.md.

## 1. Kazuist'te yapay zekânın rolü

Kazuist, tez ve makale yazan öğrenciler için bir çalışma ve öğrenme aracıdır. Yapay zekâ yalnız "Kazu'ya sor"da çalışır;
bunun için kendi OpenRouter anahtarınızı eklemiş olmanız ve düğmeye basmanız gerekir. Kazuist kişiye özgü hukuki mütalaa
vermez, avukatlık hizmeti sunmaz; yorumları değerlendirme ve kullanma sorumluluğu sizindir.

### Kazu ne yapar, ne yapmaz

Kazu, yazım masasında (/kazu) ve tez yol haritasında (/kazu/yol) çalışmanızı sorgular. Yalnız siz "Kazu'ya sor"
dediğinizde çalışır.

- Yazdığınızdaki eksik, belirsiz ya da çelişkili yerleri gösterir ve soru sorar. Bir seferde en çok dört yorum ve
  sıradaki tek bir iş verir.
- Metni sizin yerinize yazmak, hazır cümle vermek ya da kaynak önermek için yapılmadı. Böyle görünen yorumlar elenir, ama
  eleme hepsini yakalamaz.
- Her yorum metninizden bir alıntıya bağlanır. Alıntısı metninizde bulunmayan yorum gösterilmez. Sizin yazmadığınız
  kaynak, kişi adı, yüzde ya da ondan büyük sayı içeren yorumlar da elenir. Teze yapıştırılacak cümle, soru ya da başlık
  veren ve çalışmanızı yeterli ya da özgün ilan eden yorumlar da elenir. Bu eleme otomatiktir ve hata yapabilir: uygunsuz
  bir yorum gösterilebilir, yerinde bir yorum elenebilir.
- Tez danışmanınızın yerine geçmez. Yorumu kabul etmek zorunda değilsiniz; kararı siz ve danışmanınız verirsiniz.

### Üniversitenizin kuralı

Kazu, metninizi göndermeden önce üniversitenizin tez çalışmasında yapay zekâya izin verip vermediğini sorar. Cevabınız
tarayıcınızda durur ve onu istediğiniz zaman değiştirebilirsiniz.

| Cevabınız | Kazu ne yapar |
|---|---|
| İzin veriyor; beyan etmem şartıyla izin veriyor | "Kazu'ya sor" bütün adımlarda çalışır |
| İzin veriyor, ama tez taslağını yüklemeyi yasaklıyor; bilmiyorum | Yalnız tez konusu ve yeterlik adımlarında çalışır. Öteki adımlarda metin gönderilmez, onun yerine kendinize soracağınız hazır sorular gösterilir |
| İzin vermiyor | Hiçbir metin gönderilmez; hazır sorular gösterilir |

Cevabın doğruluğu size aittir. Kazuist üniversitenizin kuralını denetlemez.

## 2. Çekimserlik

- Yarıda kesilen cevap gösterilmez.
- Elemeden sonra gösterilecek yorum kalmazsa Kazu bunu söyler ve kendinize soracağınız hazır sorular gösterir.

## 3. Kişisel verilerin maskelenmesi

Metniniz yapay zekâ sağlayıcısına gitmeden önce tarayıcınız onu tarar. Tanıdığı biçimde yazılmış T.C. kimlik numarası,
telefon, e-posta, IBAN, kart numarası ve plaka ile tanıdığı kişi adlarını [KİŞİ-1], [TELEFON-1] gibi etiketlere çevirir.
Hangi etiketin neyin yerine geçtiği yalnız tarayıcınızın belleğinde durur. Maskeleme otomatik bir işlemdir ve hata
yapabilir.

### Maskelemenin yakalayamadıkları

Adlar kurallarla tanınır: unvanla yazılan adlar (Av., Dr., Sayın gibi) ve bilinen bir ön adla birlikte yazılan
soyadları. Tek başına yazılan ad ya da soyadı, listede olmayan adlar ve yabancı adlar gözden kaçabilir. Alışılmadık
biçimde yazılmış bir numara ya da adres de gözden kaçabilir. Bir kişi adı geçmeden de olay ayrıntısından tanınabilir.

"Kazu'ya sor" bunlara ek olarak doğum tarihini, kapı numarasıyla yazılmış adresi ve önünde ne olduğu yazan öğrenci, hasta,
protokol ya da sicil numarasını maskelemeye çalışır. Kaynak gösterdiğiniz yazarların adı, kurum adları ve dosya numarası
maskelenmez. Öbür yapay zekâ özelliklerinde adres, doğum tarihi, öğrenci numarası ve dosya numarası maskelenmez.

Bu yüzden "Kazu'ya sor" demeden önce:

- Görüştüğünüz kişilerin ve çalışmanızda geçen başka kişilerin adını çıkarın ya da kod adı kullanın (Katılımcı 1 gibi).
- Sağlık, ceza kaydı, din, siyasi görüş gibi hassas bilgileri ve gizli dosya ayrıntılarını metinden çıkarın.
- Göndermeden önce ekrandaki önizlemeyi okuyun; yazdıklarınız orada göründüğü hâliyle gider.

## 4. Metniniz nereye gider

Tarayıcınız metni maskeler ve sizin anahtarınızla doğrudan OpenRouter'a (ABD) gönderir. İstek ve cevap Kazuist
sunucusundan geçmez.

OpenRouter isteği, seçtiğiniz modeli çalıştıran şirkete iletir. İstek tarayıcınızdan sizin OpenRouter hesabınızla
yapıldığı için OpenRouter, IP adresinizi ve hesap bilgilerinizi görür. OpenRouter'ın ve seçtiğiniz modeli sunan
sağlayıcının koşulları ve gizlilik politikası geçerlidir; kullanım bedelini OpenRouter'a siz ödersiniz. Kendi
anahtarınızı şimdilik yalnız OpenRouter için kullanabilirsiniz; OpenRouter üzerinden Anthropic, OpenAI ve Google
modellerine erişilebilir.

Her istekte veri toplayan sağlayıcılar dışarıda bırakılır (`provider.data_collection: "deny"`). "Gizlilik öncelikli"
seçeneğini işaretlerseniz istek ayrıca yalnız sıfır veri saklama uç noktalarına yönlendirilir (`provider.zdr: true`);
bazı modeller o zaman kullanılamayabilir.

### "Kazu'ya sor" nasıl çalışır

1. Yalnız siz düğmeye bastığınızda ve üniversitenizin kuralı için verdiğiniz cevap o adıma izin veriyorsa çalışır.
   Çalışmanızın kendiliğinden kaydedilmesi Kazu'ya metin göndermez.
2. İlk kullanımda gidecek metin gösterilir ve göndermek isteyip istemediğiniz sorulur. Cevabınız bu tarayıcıda
   hatırlanır. Sonraki kullanımlarda gidecek metni isterseniz önizlemede açabilirsiniz. Metinde öğrenci numarası
   olabilecek uzun bir sayı varsa metin yeniden gösterilir ve sorulur; bu sayı gizlenmez. Bir kişiyi ya da
   küçük bir kurumu gösterebilecek sözcükler de listelenir, işaretlediğiniz sözcük gizlenir.
3. O adımda yazdıklarınız ya da yazım masasında seçtiğiniz bölüm, gerektiğinde araştırma sorunuzla birlikte gider; bütün
   çalışmanız gitmez. Yanında çalışma türünüz ya da yol haritasındaki programınız ve yarıyılınız, seçtiyseniz çalışma
   alanınız ve doktora tezinizin hedeflediği nitelik de gider; önizleme bunları da gösterir. Bir seferde en çok 13.000
   karakter metin gönderilir.
4. Tarayıcınız metni maskeler, tanıdığı bir tanımlayıcı kalıp kalmadığını yeniden denetler ve metni sizin anahtarınızla
   doğrudan OpenRouter'a (ABD) gönderir. Tanıdığı biçimde bir kimlik numarası, telefon, e-posta ya da IBAN kalmışsa
   istek gönderilmez. Bu denetim kişi adlarını kapsamaz. Dipnotlarınızın metni gönderilmez; yalnız yerleri ve boş ya da
   kaynağı aranacak olanlar bildirilir.
5. Yorumlar tarayıcınıza gelir ve çalışmanızla birlikte tarayıcınızda durur.

### Anahtarınızın saklanması

Anahtar yalnız açık sekmede, tarayıcının oturum deposunda (sessionStorage) durur ve sekmeyi kapatınca silinir. Kazuist
sunucusuna gönderilmez. Yeni bir sekmede anahtarı yeniden girmeniz gerekir; bu yüzden onu bir parola yöneticisinde
saklayın. Tarayıcınız kapanan sekmeyi geri açarsa anahtar da geri gelebilir. "Anahtarı dene" düğmesi anahtarınızı
tarayıcınızdan doğrudan OpenRouter'a sorar; yanıt saklanmaz. Anahtarı sekme açıkken "Kendi YZ anahtarınız" sayfasından
(/hesap/yz-anahtari) da silebilirsiniz.

Yalnız Kazuist için oluşturduğunuz ve harcama sınırı koyduğunuz ayrı bir anahtar kullanmanızı öneririz. OpenRouter,
sınırı olmayan anahtarların tarayıcıda kullanılmamasını önerir; Kazuist böyle bir anahtarı denediğinizde sizi uyarır.

### Ücretsiz model uyarısı

Adı `:free` ile biten ücretsiz OpenRouter modellerinde kullanım sınırları düşüktür ve sağlayıcı koşulları farklı
olabilir. Kazuist veri toplayan sağlayıcıları dışarıda bıraktığı için ücretsiz modeller bazen yanıt vermeyebilir.
Ücretsiz modellerle hassas metin göndermeyin.

Yazım masasında, tez önerisinde, izleme raporunda ve savunma cevaplarında ücretsiz model seçtiyseniz Kazu metni
göndermez, ücretli bir model seçmenizi ister. Tez konusu ve yeterlik adımlarında ücretsiz model kullanabilirsiniz; Kazu
bunun için ayrı bir onay ister. Onayınız bu tarayıcıda hatırlanır.

## 5. Kayıt (log)

Metniniz ve Kazu'nun yorumları sunucu kayıtlarımıza girmez. OpenRouter'a giden çağrı Kazuist sunucusundan geçmez;
Kazuist bu çağrının içeriğini, cevabını ve maliyetini görmez.

### Kullanım kaydınız ve beyan taslağı

Kazu'ya her metin gönderdiğinizde tarayıcınıza bir satır yazılır: tarih, adım, model adı, cevabın gelip gelmediği ve
rastgele bir numara. Metin tarayıcınızdan çıktıktan sonra vazgeçerseniz ya da
cevap gelmezse de satır kalır. Metniniz bu kayda girmez ve kayıt
sunucumuza gönderilmez. Tarayıcınız kaydı yazamazsa Kazu bunu söyler.

Yazım masasının ve yol haritasının teslim adımında bu kayıttan bir yapay zekâ kullanım beyanı taslağı çıkar.
Taslağı siz düzeltir ve tamamlarsınız: yorumları nasıl doğruladığınızı, Kazuist dışında kullandığınız araçları ve kayıtta
görünmeyen kullanımları (başka bir cihazda yaptıklarınız ya da tarayıcı verileriyle silinenler) sizin eklemeniz gerekir.
Kurumunuzun kendi beyan formu varsa o esastır.

## 6. Yapay zekâ ile üretilen içerik

Kazu'nun yorumları yapay zekâ ile üretilir; bir insan tarafından yazılmaz ve gösterilmeden önce bir insan tarafından
okunmaz. "Kazu'ya sor" dediğinizde bir yapay zekâ sistemiyle etkileşime girersiniz. Bu bilgi, Avrupa
Birliği'ndeki kullanıcılar için Yapay Zekâ Tüzüğü'nün (Tüzük (AB) 2024/1689) 50. maddesinin 1. fıkrası gereğince de
verilir. Kazuist yargı makamlarına karar desteği sunmak amacıyla tasarlanmamıştır; tez ve makale yazan öğrenciler ve
akademisyenler içindir.
