---
title: Çerez politikası
slug: cerezler
route: /hukuki/cerezler
lang: tr
binding: true
version: 2026-12-23.1
date: 2026-12-23
status: taslak
consent_kind: acik_riza_analitik
---

> TASLAK, Tarık onayı bekliyor. Sürüm tarihi: 23 Aralık 2026. Bu sürümde yalnız 2. bölüm değişti: yazım masasının ve
> tez yol haritasının altı `kazu.` anahtarı eklendi (ADR-0041, ADR-0042; apps/web/src/app/kazu/_cekirdek/hesap.ts,
> yz-kayit.ts). Tarayıcı depolaması bölümü dar çekirdekli ilk yayına
> göre yazıldı (ADR-0038 madde 8). Pratik üretimde gösterilmediği için kazuist.pratik.v1 ve kazuist.pratik.deneme.v1
> anahtarları tablodan çıkarıldı; modül açıldığında geri eklenir (apps/web/src/app/pratik/_alan/depo.ts,
> DenemeEkrani.tsx). BYOK satırı koddaki anahtara göre yazıldı (packages/ai-gateway/src/byok/settings.ts
> `BYOK_STORAGE_ITEM`, `saveByokSettings`).

Dayanak: KVKK ve Kişisel Verileri Koruma Kurumu'nun çerez uygulamalarına ilişkin rehberi
"Çerez Uygulamaları Hakkında Rehber" (Kurumun internet sitesindeki güncel sürüm: Temmuz 2025, KVKK
Yayınları No: 69).

## 1. Kullandığımız çerezler

| Tür | Ne işe yarar | Süre | İzin |
|---|---|---|---|
| Zorunlu: oturum çerezi (kazuist.session_token; üretimde __Secure- ön ekli; HttpOnly, Secure, SameSite=Lax) | Girişinizi korur | 30 gün | Gerekmez |
| Zorunlu: giriş doğrulama çerezleri (kazuist.state, Google veya Apple ile girişte; kazuist.better-auth-passkey, geçiş anahtarıyla girişte; kazuist.two_factor, ikinci adım doğrulamasında; üretimde __Secure- ön ekli; HttpOnly, Secure, SameSite=Lax) | Giriş adımının sizin başlattığınız işlem olduğunu doğrular | 5 dakika; ikinci adım çerezi 10 dakika | Gerekmez |
| Analitik (Umami, kendi sunucumuzda) | Hangi sayfaların kullanıldığını kişisel veri tutmadan ölçer | Analitik henüz etkin değildir; etkinleştirilmeden önce bu satır yapılandırmadan güncellenir | Açık rızanız gerekir |

Reklam ve üçüncü taraf izleme çerezi kullanılmaz. Analitik etkin olmadığı için şu anda çerez tercihi sorulmaz
ve tercih çerezi kullanılmaz; analitik etkinleştirilmeden önce tercih kaydı ve süresi bu tabloya eklenir ve
sayfa yeni sürümle onaya sunulur.

## 2. Tarayıcı depolaması

Bazı özellikler, istediğiniz hizmeti sunmak için tarayıcınızın oturum deposunu (sessionStorage) veya yerel
deposunu (localStorage) kullanır. Bu veriler çerez değildir ve izin gerektirmez; tarayıcı ayarlarınızdan
silebilirsiniz. Sunucumuza gönderilmezler. Tek istisna, yazım masasında (/kazu) ya da tez yol haritasında (/kazu/yol)
"Hesabımda sakla" demenizdir; hangi kaydın o zaman gönderildiği tabloda yazılıdır.

| Anahtar | Ne işe yarar | Nerede ve ne kadar kalır |
|---|---|---|
| kazuist.rehber.v1 | Rehberlerde işaretlediğiniz adımlar | localStorage; siz silene kadar |
| kazuist.byok.v1 | Kendi YZ anahtarınız (OpenRouter API anahtarı), seçtiğiniz model ve "gizlilik öncelikli" tercihiniz | Varsayılan olarak sessionStorage; sekmeyi kapatınca silinir. "Bu cihazda hatırla" seçeneğini seçerseniz localStorage; siz "Anahtarı sil" diyene veya tarayıcı verilerini silene kadar |
| kazu.taslak.v1 | Yazım masasındaki çalışmanız: türü, başlığı, metni, Kazu panelindeki notlarınız ve Kazu'nun yorumları. Hesabınızda saklıyorsanız hesaptaki kopyanın numarası, sürümü ve metnin değişip değişmediğini anlamaya yarayan bir karşılaştırma değeri de burada durur | localStorage; yeni bir çalışma yerine geçene veya siz tarayıcı verilerini silene kadar. "Hesabımda sakla" derseniz sunucumuza da gönderilir |
| kazu.yol.v1 | Tez yol haritanız: programınız, yarıyılınız, işaretledikleriniz, girdiğiniz tarihler, yazdığınız yanıtlar ve Kazu'nun yorumları. Hesabınızda saklıyorsanız bir üst satırdaki numara, sürüm ve karşılaştırma değeri de | localStorage; siz tarayıcı verilerini silene kadar. "Hesabımda sakla" derseniz sunucumuza da gönderilir |
| kazu.yz.kayit.v1 | Yapay zekâ kullanım kaydınız: Kazu'dan yorum aldığınız tarih, adım, model adı ve rastgele bir numara; en çok 1.000 satır. Yazdığınız metin bu kayıtta yer almaz. Kullanım beyanı taslağınız bundan çıkar | localStorage; siz tarayıcı verilerini silene kadar. "Hesabımda sakla" derseniz çalışmanızla birlikte sunucumuza da gönderilir |
| kazu.yz.izin.v1 | "Kazu'ya sor" için verdiğiniz onayın tarihi ve ücretsiz model onayınız | localStorage; siz tarayıcı verilerini silene kadar. Sunucumuza gönderilmez |
| kazu.taslak.yedek.v1 | Aynı çalışma iki yerde değiştiğinde seçmediğiniz taslak; ona geri dönebilmeniz için tutulur | localStorage; yeni bir seçim üzerine yazana veya siz tarayıcı verilerini silene kadar. Siz ona dönmedikçe buradan sunucumuza gönderilmez |
| kazu.yolculuk.yedek.v1 | Aynı durumda seçmediğiniz tez yol haritası | localStorage; bir üst satırla aynı |

Yazım masasının ve yol haritasının kayıtlarını o tarayıcıyı kullanan herkes görebilir. Kazuist'ten çıkış yapmak ya da
hesabınızı silmek bu kayıtları tarayıcınızdan kaldırmaz. Ortak kullanılan bir bilgisayarda işiniz bitince, çalışmanızın
bir kopyasını aldıktan sonra tarayıcı verilerini silin.

Kendi anahtarınız yalnız bu tarayıcıda tutulur ve sunucumuza gönderilmez; tarayıcınız onu yalnız OpenRouter'a
yaptığı isteklerde kullanır. Anahtar aynı anda yalnız bir depoda bulunur: "Bu cihazda hatırla" seçeneğinden
vazgeçtiğinizde yerel depodaki kopya silinir. Yerel depodaki anahtarı o tarayıcıya erişen herkes kullanabilir;
ortak kullanılan bir cihazda bu seçeneği seçmeyin.

Yazım kuralları ve iz denetleyicisi (/tespit) tarayıcı deposu kullanmaz; yapıştırdığınız metin sayfayı
kapattığınızda gider.

## 3. Tercih paneli

Bu bölüm analitik etkinleştirildiğinde uygulanır. İlk ziyarette "Kabul et" ve "Reddet" düğmeleri eşit büyüklükte ve eşit görünürlükte gösterilir. Reddetmek
siteyi kullanmanızı engellemez. Tercihinizi her sayfanın altındaki "Çerez tercihleri" bağlantısından
değiştirebilirsiniz.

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
