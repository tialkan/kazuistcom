---
title: Çerez politikası
slug: cerezler
route: /hukuki/cerezler
lang: tr
binding: true
version: 2026-12-30.2
date: 2026-12-30
status: taslak
consent_kind: acik_riza_analitik
---

> TASLAK, Tarık onayı bekliyor. Sürüm tarihi: 30 Aralık 2026. Hesapsız ilk yayına göre yazıldı (ADR-0049): giriş çerezleri,
> tercih paneli ve analitik rıza metni çıktı. Hesaplı düzenin metni: content/hukuki/README.md, "Kapalı özellikler", C sürümü.
> Konu bulma kaydı yedek dosyasına giriyormuş gibi yazıldı; o iş (tez-danismani/konu-yedegi) birleşmeden metin yayımlanmaz.
> "Çerez kullanmaz" sözü provada ölçülür (docs/runbook/ilk-kurulum.md, bölüm 7). Tablo ile kodu
> apps/web/test/cerez-anahtarlari.test.ts karşılaştırır.

Dayanak: KVKK ve Kişisel Verileri Koruma Kurumu'nun çerez uygulamalarına ilişkin rehberi
"Çerez Uygulamaları Hakkında Rehber" (Kurumun internet sitesindeki güncel sürüm: Temmuz 2025, KVKK
Yayınları No: 69).

## 1. Çerez kullanmıyoruz

Kazuist çerez kullanmaz: reklam, üçüncü taraf izleme, analitik ya da giriş çerezi yoktur. Bu yüzden size çerez tercihi
sorulmaz. İleride çerez kullanmaya başlarsak önce bu sayfayı yeni sürümle güncelleriz.

## 2. Tarayıcı depolaması

Bazı özellikler, istediğiniz hizmeti sunmak için tarayıcınızın oturum deposunu (sessionStorage), yerel deposunu
(localStorage) veya veri tabanını (IndexedDB) kullanır. Aşağıdaki kayıtlar cihazınızda kalır, sunucumuza gönderilmez.
Hepsini tarayıcı ayarlarınızdan silebilirsiniz. Ana sayfa, sizi kaldığınız yere götürmek için bu tarayıcıda yol
haritası, taslak ya da konu bulma kaydı olup olmadığına bakar; kaydın içeriğini okumaz.

| Anahtar | Ne işe yarar | Nerede ve ne kadar kalır |
|---|---|---|
| kazuist.rehber.v1 | Rehberlerde işaretlediğiniz adımlar | localStorage; siz silene kadar |
| kazuist.byok.v1 | Kendi yapay zekâ anahtarınız (OpenRouter API anahtarı), seçtiğiniz model ve "gizlilik öncelikli" tercihiniz | sessionStorage; sekmeyi kapatınca ya da "Anahtarı sil" dediğinizde silinir. Tarayıcınız kapanan sekmeyi geri açarsa anahtar da geri gelebilir |
| kazu.taslak.v1 | Yazım masasındaki çalışmanız: türü, çalışma alanınız, başlığı, metni, Kazu panelindeki notlarınız ve Kazu'nun yorumları | Tarayıcınızın veri tabanı (IndexedDB, "kazuist-kazu"); bu veri tabanı açılamıyorsa localStorage; yeni bir çalışma yerine geçene veya siz tarayıcı verilerini silene kadar |
| kazu.taslak.tarih.v1 | Yazım masasındaki çalışmanızın son kaydedildiği gün; taslağı size tanıtmak ve kayıtlı taslak okunamıyorsa bunu söyleyebilmek için | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.taslak.kurtarma.v1 | Sayfa kapanırken ya da kayıt başarısız olduğunda çalışmanızın son hali; kaybolmasın diye | localStorage; sonraki başarılı kayıtta silinir |
| kazu.taslak.ayrilan.v1 | Şimdiki çalışmanızın ya da tez yol haritanızın üstüne yazılmayan kopyalar (başka sekmede kalan, yedekten açınca yerinden çıkan, açılamayan taslak ya da yol haritası kaydı); yol haritası kopyası, yol haritanızdaki bilgilerin tamamını içerir | Veri tabanı (IndexedDB) açılamıyorsa localStorage, açılıyorsa veri tabanı; siz "Sil" diyene veya tarayıcı verilerini silene kadar |
| kazu.yedek.tarih.v1 | Son yedek dosyasını indirdiğiniz gün; "Son yedek: N gün önce" yazabilmek için | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.yol.v1 | Tez yol haritanız: programınız, yarıyılınız, süreden sayılmayan yarıyıl sayısı (nedeni sorulmaz), çalışma alanınız, yönteminiz, bitirdiğiniz aşamalar, öneri kararı, jürinin kararı, kabul edildiğiniz savunmanın tarihi, enstitünüzün kuralları, işaretledikleriniz, girdiğiniz tarihler, yazdığınız yanıtlar ve Kazu'nun yorumları. Verinizin kaynağı, etik kurul ya da kurum izninizin yeri, tarihi ve sayısı, alt sorularınız için yazdığınız veri, araç ve çözümleme, araştırma sorunuzun değişmeden önceki hâli, veri toplama ve çözümleme notlarınız (veriyi nerede sakladığınız, ilk bulgunuz ve yorumunuz dahil) ile kullanım beyanınız için yazdıklarınız da buradadır | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.konu.v1 | Konu bulma sayfasındaki aday konularınız: yedi soruya yazdığınız yanıtlar (sizi şaşırtan şey, kimin sorunu olduğu, anlaşılamayan yanı, en yakın iki çalışma, ulaşabildiğiniz kaynak, süreniz ve bilginiz, araştırma sorunuz), sonraya bıraktığınız işler, işaretledikleriniz, en son kaldığınız soru ve yerinden çıkan yazılar (iki sekmede ayrı yazılan yanıtlar, yol haritanızdaki eski soru). Yapay zekâ sağlayıcısına gönderilmez; indirdiğiniz yedek dosyasına girer. Yol haritanız yokken seçtiğiniz aday da burada işaretlenir, yol haritanızı kurunca orada bir kez önerilir. Yalnız siz isterseniz araştırma sorunuz ve şaşırtan şey, anlaşılamayan yanı, en yakın çalışmalar ile kaynak yanıtlarınız yol haritanızın boş yerlerine yazılır; oradaki kopya yol haritanızın kurallarına uyar (yedeğe girer, siz Kazu'ya sorarsanız yapay zekâ sağlayıcısına gider) | localStorage; siz adayları ya da tarayıcı verilerini silene kadar |
| kazu.konu.ayrilan.v1 | Konu bulma sayfasında açılamayan bir kayıt varken yeniden başlarsanız o kaydın olduğu gibi saklanan kopyası; kaybolmasın diye. Yapay zekâ sağlayıcısına gönderilmez; indirdiğiniz yedek dosyasına girer | localStorage; siz "Kopyayı sil" diyene ya da tarayıcı verilerini silene kadar |
| kazu.duzeltme.v1 | Düzeltme listeniz: danışmanınızın, tez izleme komitesinin, jürinin ya da enstitünün sizden istediği değişiklikler. Her satırda isteyenin görevi (adı sorulmaz), tarih, metindeki yeri, isteğin kendisi, türü, durumu ve sizin yanıtınız bulunur; en çok 300 satır. Liste yapay zekâ sağlayıcısına gönderilmez; indirdiğiniz yedek dosyasına girer | localStorage; siz satırları ya da tarayıcı verilerini silene kadar |
| kazu.masa.adim.v1 | Kazu panelinde en son açtığınız adımın numarası; masayı açınca oradan sürdürmek için | localStorage; yeni bir çalışmaya başlayana ya da siz tarayıcı verilerini silene kadar |
| kazu.yz.kayit.v1 | Yapay zekâ kullanım kaydınız: Kazu'ya metin gönderdiğiniz tarih, adım, model adı, cevabın gelip gelmediği ve rastgele bir numara; en çok 1.000 satır. Yazdığınız metin bu kayıtta yer almaz. Kullanım beyanı taslağınız bundan çıkar | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.yz.izin.v1 | "Kazu'ya sor" için verdiğiniz gönderim onayının tarihi ve konu ve yeterlik adımları için verdiğiniz ücretsiz model onayınız | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.kurum.v1 | Yol haritanızda seçtiğiniz üniversite (kısa kimliği, adı ve türü), enstitünüz ve üniversitenizin metni öğrencileri kayıt tarihine göre ayırıyorsa programınıza o tarihten önce mi sonra mı kaydolduğunuza verdiğiniz cevap; size üniversitenizin kuralını göstermek için. Kural metinleri bütün üniversiteler için aynı dosyalardan yüklenir, bu yüzden hangi üniversiteyi seçtiğiniz sunucuya bildirilmez. Bir kuralın alıntısını açarsanız, kuralını okuduğumuz üniversitelerden birini seçtiğiniz bu istekten anlaşılabilir. Yapay zekâ sağlayıcısına gönderilmez ve indirdiğiniz yedek dosyasına girmez | localStorage; siz seçimi silene ya da tarayıcı verilerini silene kadar |
| kazu.yariyil.v1 | Kaçıncı yarıyılda olduğunuz, bunu en son söylediğiniz gün ve sorunun size en son gösterildiği gün; sayı eskiyince "Hâlâ aynı yarıyılda mısınız?" diye sorabilmek için. İndirdiğiniz yedek dosyasına girmez | localStorage; siz tarayıcı verilerini silene kadar |
| kazu.kur.v1 | Yol haritası kurulumunda verdiğiniz yanıtlar (konunuzun belli olup olmadığı, program, yarıyıl, süreden sayılmayan yarıyıl, alan, üniversite, enstitü, bitirdiğiniz aşamalar); sayfa yenilenirse kaldığınız sorudan sürsün diye. İndirdiğiniz yedek dosyasına girmez | localStorage; yol haritanız çıkınca silinir, kurulumu yarıda bırakırsanız siz tarayıcı verilerini silene kadar |
| kazu.yz.kural.v1 | Üniversitenizin yapay zekâ kuralı için verdiğiniz cevap ve cevabın günü. Cevap beş seçenekten biridir: izin veriyor, beyan şartıyla izin veriyor, izin veriyor ama taslak yüklemeyi yasaklıyor, izin vermiyor, bilmiyorum. Kazu, metninizi bu cevaba göre gönderir ya da göndermez. Üniversitenizin adı bu kayıtta yer almaz | localStorage; siz cevabı değiştirene veya tarayıcı verilerini silene kadar |

Bu kayıtları o tarayıcıyı kullanan herkes görebilir. Ortak kullanılan bir bilgisayarda işiniz bitince, çalışmanızın bir
kopyasını aldıktan sonra tarayıcı verilerini silin.

Tarayıcınız kendi anahtarınızı yalnız OpenRouter'a yaptığı isteklerde kullanır. Sekme açıkken o tarayıcıyı kullanan
herkes anahtarı kullanabilir; ortak bir cihazda işiniz bitince "Anahtarı sil" deyin.
