---
title: Çerez politikası
slug: cerezler
route: /hukuki/cerezler
lang: tr
binding: true
version: 2026-12-26.1
date: 2026-12-26
status: taslak
consent_kind: acik_riza_analitik
---

> TASLAK, Tarık onayı bekliyor. Sürüm tarihi: 26 Aralık 2026. Düzeltme listesi ve son açılan adım satırları eklendi;
> kullanım kaydı, ücretsiz model onayı ve yol haritası satırları güncellendi. /tespit ilk yayında kapalı olduğu için
> çıkarıldı (ADR-0047). Hesapta saklama ve Pratik kapalı olduğundan onların anahtarları tabloda yoktur
> (content/hukuki/README.md, "Kapalı özellikler"). Tablo ile kodu apps/web/test/cerez-anahtarlari.test.ts karşılaştırır.

Dayanak: KVKK ve Kişisel Verileri Koruma Kurumu'nun çerez uygulamalarına ilişkin rehberi
"Çerez Uygulamaları Hakkında Rehber" (Kurumun internet sitesindeki güncel sürüm: Temmuz 2025, KVKK
Yayınları No: 69).

## 1. Kullandığımız çerezler

| Çerez | Ne işe yarar | Süre |
|---|---|---|
| kazuist.session_token | Girişinizi korur | "Beni hatırla" kutusunu işaretlemezseniz tarayıcıyı kapatınca silinir; oturumunuz en geç bir gün sonra sunucuda da biter. İşaretlerseniz 30 gün kalır ve siteyi kullandıkça yenilenir. Çıkış yaptığınızda silinir |
| kazuist.dont_remember | "Beni hatırla" kutusunu işaretlemediğinizi hatırlar; girişinizin kalıcı olmamasını sağlar | Tarayıcıyı kapatınca ya da çıkış yaptığınızda silinir |
| kazuist.better-auth-passkey | Geçiş anahtarıyla girişte ve yeni geçiş anahtarı eklerken, işlemi sizin başlattığınızı doğrular | 5 dakika |
| kazuist.two_factor | İkinci adım doğrulamasında, işlemi sizin başlattığınızı doğrular | 10 dakika |

Dördü de bizim çerezimizdir ve yalnız giriş için kullanılır. Yayındaki sitede adlarının başına __Secure- eklenir;
HttpOnly, Secure ve SameSite=Lax ayarlıdırlar. Yeni hesap açtığınızda oturumunuz tarayıcıyla birlikte biter. Bazı
tarayıcılar "kaldığım yerden devam et" ayarında kapanan oturumu geri getirir.

Reklam, üçüncü taraf izleme ve analitik çerezi kullanılmaz. Bu yüzden şu anda çerez tercihi sorulmaz. Analitik
etkinleştirilmeden önce bu tablo yeni sürümle güncellenir ve 3. bölümdeki panel gösterilir.

## 2. Tarayıcı depolaması

Bazı özellikler, istediğiniz hizmeti sunmak için tarayıcınızın oturum deposunu (sessionStorage), yerel
deposunu (localStorage) veya veri tabanını (IndexedDB) kullanır. Aşağıdaki kayıtlar cihazınızda
kalır, sunucumuza gönderilmez. Hepsini tarayıcı ayarlarınızdan silebilirsiniz. Ana sayfa, sizi kaldığınız yere götürmek için bu
tarayıcıda yol haritası, taslak ya da konu bulma kaydı olup olmadığına bakar; kaydın içeriğini okumaz.

| Anahtar | Ne işe yarar | Nerede ve ne kadar kalır |
|---|---|---|
| kazuist.rehber.v1 | Rehberlerde işaretlediğiniz adımlar | localStorage; siz silene kadar |
| kazuist.byok.v1 | Kendi yapay zekâ anahtarınız (OpenRouter API anahtarı), seçtiğiniz model ve "gizlilik öncelikli" tercihiniz | sessionStorage; sekmeyi kapatınca ya da "Anahtarı sil" dediğinizde silinir. Tarayıcınız kapanan sekmeyi geri açarsa anahtar da geri gelebilir |
| kazu.taslak.v1 | Yazım masasındaki çalışmanız: türü, çalışma alanınız, başlığı, metni, Kazu panelindeki notlarınız ve Kazu'nun yorumları | Tarayıcınızın veri tabanı (IndexedDB, "kazuist-kazu"); bu veri tabanı açılamıyorsa localStorage; yeni bir çalışma yerine geçene veya siz tarayıcı verilerini silene kadar |
| kazu.taslak.tarih.v1 | Yazım masasındaki çalışmanızın bu tarayıcıda en son açık olduğu gün; adı olmayan taslağı size tanıtmak için | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.taslak.kurtarma.v1 | Sayfa kapanırken ya da kayıt başarısız olduğunda çalışmanızın son hali; kaybolmasın diye | localStorage; sonraki başarılı kayıtta silinir |
| kazu.taslak.ayrilan.v1 | Şimdiki çalışmanızın ya da tez yol haritanızın üstüne yazılmayan kopyalar (başka sekmede kalan, yedekten ya da hesaptan açınca yerinden çıkan, açılamayan taslak ya da yol haritası kaydı); yol haritası kopyası, yol haritanızdaki bilgilerin tamamını içerir | Veri tabanı (IndexedDB) açılamıyorsa localStorage, açılıyorsa veri tabanı; siz "Sil" diyene veya tarayıcı verilerini silene kadar |
| kazu.yedek.tarih.v1 | Son yedek dosyasını indirdiğiniz gün; "Son yedek: N gün önce" yazabilmek için | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.yol.v1 | Tez yol haritanız: programınız, yarıyılınız, süreden sayılmayan yarıyıl sayısı (nedeni sorulmaz), çalışma alanınız, yönteminiz, bitirdiğiniz aşamalar, öneri kararı, jürinin kararı, enstitünüzün kuralları, işaretledikleriniz, girdiğiniz tarihler, yazdığınız yanıtlar ve Kazu'nun yorumları. Verinizin kaynağı, etik kurul ya da kurum izninizin yeri, tarihi ve sayısı, alt sorularınız için yazdığınız veri, araç ve çözümleme, araştırma sorunuzun değişmeden önceki hâli, veri toplama ve çözümleme notlarınız (veriyi nerede sakladığınız, ilk bulgunuz ve yorumunuz dahil) ile kullanım beyanınız için yazdıklarınız da buradadır | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.konu.v1 | Konu bulma sayfasındaki aday konularınız: yedi soruya yazdığınız yanıtlar (sizi şaşırtan şey, kimin sorunu olduğu, anlaşılamayan yanı, en yakın iki çalışma, ulaşabildiğiniz kaynak, süreniz ve bilginiz, araştırma sorunuz), sonraya bıraktığınız işler, işaretledikleriniz, en son kaldığınız soru ve yerinden çıkan yazılar (iki sekmede ayrı yazılan yanıtlar, yol haritanızdaki eski soru). Hesabınıza kaydedilmez, yapay zekâ sağlayıcısına gönderilmez ve yedek dosyasına girmez. Yol haritanız yokken seçtiğiniz aday da burada işaretlenir, yol haritanızı kurunca orada bir kez önerilir. Yalnız siz isterseniz araştırma sorunuz ve şaşırtan şey, anlaşılamayan yanı, en yakın çalışmalar ile kaynak yanıtlarınız yol haritanızın boş yerlerine yazılır; oradaki kopya yol haritanızın kurallarına uyar (yedeğe ve saklıyorsanız hesaba girer, siz Kazu'ya sorarsanız yapay zekâ sağlayıcısına gider) | localStorage; siz adayları ya da tarayıcı verilerini silene kadar |
| kazu.konu.ayrilan.v1 | Konu bulma sayfasında açılamayan bir kayıt varken yeniden başlarsanız o kaydın olduğu gibi saklanan kopyası; kaybolmasın diye. Hesabınıza kaydedilmez, yapay zekâ sağlayıcısına gönderilmez ve yedek dosyasına girmez | localStorage; siz "Kopyayı sil" diyene ya da tarayıcı verilerini silene kadar |
| kazu.duzeltme.v1 | Düzeltme listeniz: danışmanınızın, tez izleme komitesinin, jürinin ya da enstitünün sizden istediği değişiklikler. Her satırda isteyenin görevi (adı sorulmaz), tarih, metindeki yeri, isteğin kendisi, türü, durumu ve sizin yanıtınız bulunur; en çok 300 satır. Liste hesabınıza kaydedilmez ve yapay zekâ sağlayıcısına gönderilmez; indirdiğiniz yedek dosyasına girer | localStorage; siz satırları ya da tarayıcı verilerini silene kadar |
| kazu.masa.adim.v1 | Kazu panelinde en son açtığınız adımın numarası; masayı açınca oradan sürdürmek için | localStorage; yeni bir çalışmaya başlayana ya da siz tarayıcı verilerini silene kadar |
| kazu.yz.kayit.v1 | Yapay zekâ kullanım kaydınız: Kazu'ya metin gönderdiğiniz tarih, adım, model adı, cevabın gelip gelmediği ve rastgele bir numara; en çok 1.000 satır. Yazdığınız metin bu kayıtta yer almaz. Kullanım beyanı taslağınız bundan çıkar | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.yz.izin.v1 | "Kazu'ya sor" için verdiğiniz gönderim onayının tarihi ve konu ve yeterlik adımları için verdiğiniz ücretsiz model onayınız | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.yz.kural.v1 | Üniversitenizin yapay zekâ kuralı için verdiğiniz cevap ve cevabın günü. Cevap beş seçenekten biridir: izin veriyor, beyan şartıyla izin veriyor, izin veriyor ama taslak yüklemeyi yasaklıyor, izin vermiyor, bilmiyorum. Kazu, metninizi bu cevaba göre gönderir ya da göndermez. Üniversitenizin adı sorulmaz | localStorage; siz cevabı değiştirene veya tarayıcı verilerini silene kadar |

Yazım masasının ve yol haritasının kayıtlarını o tarayıcıyı kullanan herkes görebilir. Kazuist'ten çıkış yapmak ya da
hesabınızı silmek bu kayıtları tarayıcınızdan kaldırmaz. Ortak kullanılan bir bilgisayarda işiniz bitince, çalışmanızın
bir kopyasını aldıktan sonra tarayıcı verilerini silin.

Tarayıcınız kendi anahtarınızı yalnız OpenRouter'a yaptığı isteklerde kullanır. Sekme açıkken o tarayıcıyı kullanan
herkes anahtarı kullanabilir; ortak bir cihazda işiniz bitince "Anahtarı sil" deyin.

## 3. Tercih paneli

Bu bölüm analitik etkinleştirildiğinde uygulanır. İlk ziyarette "Kabul et" ve "Reddet" düğmeleri eşit büyüklükte ve eşit
görünürlükte gösterilir. Reddetmek siteyi kullanmanızı engellemez. Tercihinizi her sayfanın altındaki "Çerez tercihleri"
bağlantısından değiştirebilirsiniz.

### Tercih paneli metni

**Çerez tercihleri**

Zorunlu çerezler sitenin çalışması için gereklidir. Analitik ölçüm yalnız izin verirseniz çalışır; kişisel
veri tutmaz ve kendi sunucumuzda kalır.

- Zorunlu çerezler: Her zaman açık
- Analitik ölçüm: [ ] İzin veriyorum

Düğmeler: **Reddet** | **Kabul et** | **Seçimimi kaydet**

## 4. Analitik çerez açık rıza metni

"Kazuist'in, kullanım istatistiklerini ölçmek amacıyla kişisel veri içermeyen analitik çerezi kendi
sunucusunda çalıştırmasına izin veriyorum. İznimi dilediğim zaman Çerez tercihleri bağlantısından geri
alabilirim." (Kayıt: consents, kind = acik_riza_analitik, version = bu sayfanın sürümü)
