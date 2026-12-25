# İstek: kayıt ve hatırlatma ekranında koşul kabulü ile aydınlatmanın ayrılması

İsteyen: hukuk-uyum, 25 Aralık 2026. Kime: kimlik (`packages/i18n/tr/hesap.json` ve `(hesap)` ekranları). Davranış ve
kayıt türleri ADR-0044'tedir (`mimar/riza-ve-kaynakca-kararlari` dalı, "`kimlik` ajanının işi"); bu dosya yalnız ekranda
yazacak sözleri verir. Çelişki olursa ADR geçerlidir. Yol haritası 2.3; `docs/uzmanlik/hukuk-uyum.md` ölçüt 1 ve 2.

Dayanak: Kişisel Verileri Koruma Kurulu'nun 18 Şubat 2026 tarihli ve 2026/347 sayılı ilke kararı (RG 24/3/2026, 33203;
https://www.resmigazete.gov.tr/eskiler/2026/03/20260324-3.pdf, 25 Aralık 2026'da okundu). Karar, aydınlatma metni için
onay ya da rıza istenmemesini ister ve "okudum ve kabul ediyorum" ifadesini kötü örnek olarak gösterir. Yalnız metnin
okunduğuna ilişkin geri bildirim alınabilir ("okudum ve anladım").

## 1. Kayıt formu: üç ayrı öğe

| Öğe | Biçim | Önerilen metin |
|---|---|---|
| Koşullar ve yaş | Zorunlu kutu, boş gelir | "{kosullar} kabul ediyorum, 18 yaşını doldurdum." |
| Aydınlatma | Kutu yok; düğmenin üstünde tek cümle ve bağlantı | "Kişisel verilerinizi nasıl işlediğimizi {aydinlatma} okuyabilirsiniz." |
| Kampanya e-postası | İsteğe bağlı ayrı kutu, boş gelir | `content/hukuki/tr/acik-riza.md` 2. maddedeki cümle, kelimesi kelimesine |

Aydınlatma cümlesi gönder düğmesinden önce durur; kullanıcıdan bir şey işaretlemesi istenmez. E-posta koduyla giriş de
yeni hesap açabildiği için aynı cümle giriş sayfasında o düğmenin yanında görünür.

## 2. Değişecek anahtarlar (`packages/i18n/tr/hesap.json`)

| Anahtar | Bugün | Öneri |
|---|---|---|
| `form.riza` | "{kosullar} okudum ve kabul ediyorum. {aydinlatma} okudum." | "{kosullar} kabul ediyorum, 18 yaşını doldurdum." |
| yeni: `form.aydinlatma` | | "Kişisel verilerinizi nasıl işlediğimizi {aydinlatma} okuyabilirsiniz." |
| `form.rizaAydinlatma` | "Aydınlatma metnini" | "aydınlatma metninden" |
| `form.rizaGerekli` | "Devam etmek için kullanım koşullarını kabul etmeniz gerekir." | "Devam etmek için kullanım koşullarını kabul etmeniz ve 18 yaşını doldurmuş olmanız gerekir." |
| `form.rizaKayitHata` | "... onayınız kaydedilemedi. Hesabım sayfasında yeniden onaylayabilirsiniz." | "Hesabınız oluşturuldu, ancak koşulları kabul ettiğiniz kaydedilemedi. Hesabım sayfasında yeniden kabul edebilirsiniz." |
| `sayfa.kayit.aciklama` | "... kullanım koşullarını kabul etmeniz ve aydınlatma metnini okumanız gerekir." | "Hesap oluşturmak için kullanım koşullarını kabul etmeniz gerekir." |
| `sayfa.riza.baslik` | "Güncel metinleri onaylayın" | "Kullanım koşulları değişti" |
| `sayfa.riza.aciklama` | "Kullanım koşullarının veya aydınlatma metninin güncel sürümünü henüz onaylamadınız." | "Kazuist'i kullanmayı sürdürmek için güncel kullanım koşullarını kabul edin." |
| `sayfa.riza.dugme` | "Onaylayın" | "Kabul ediyorum" |
| `sayfa.riza.tamam` | "Onayınız kaydedildi." | "Kaydedildi." |
| `sayfa.riza.hata` | "Onayınız kaydedilemedi. Lütfen yeniden deneyin." | "Kaydedilemedi. Lütfen yeniden deneyin." |

`form.rizaAydinlatma` öteki yerlerde de kullanılıyorsa hâl eki orada denetlenir.

## 3. Aydınlatma metni değişince

Koşulların yeni sürümü kabul ister (bölüm 2). Aydınlatma metninin yeni sürümü için ayrı bir bölüm gösterilir ve hesabın
kullanımı buna bağlanmaz. Önerilen metin: başlık "Aydınlatma metnimiz güncellendi", cümle "Neyin değiştiğini
{aydinlatma} okuyabilirsiniz.", düğme "Okudum ve anladım". Bugün `apps/web/src/server/auth/account-view.ts`
`requiredConsentTexts` aydınlatmayı kabul istenen metinler arasında sayıyor; ADR-0044 bunu ayırır.

## 4. "Beni hatırla" kutusu

Giriş formuna boş gelen bir kutu: "Beni hatırla (30 gün, çerez kullanır)". İşaretlenmezse oturum çerezi tarayıcı
kapanınca biter; işaretlenirse bugünkü gibi 30 gün kalır. Kaynak: Çerez Uygulamaları Hakkında Rehber (Kurum, Temmuz 2025,
s. 19-20; 25 Aralık 2026'da okundu). Teknik sınırlar ADR-0044'te, kimlik işi 5. maddededir. `content/hukuki/tr/cerezler.md`
1. bölümü bugünkü 30 günlük çerezi anlatır; kutu main'e girince süre satırını ve `dont_remember` çerezini hukuk-uyum
ekler.

## Bitti sayılır

- Kayıt formunda aydınlatmaya bağlı "kabul", "onay" ya da "rıza" sözcüğü 0.
- Önceden işaretli kutu 0; koşul kabulü olmadan hesap açılmaz, 18 yaş sözü kutunun metninde.
- Kampanya kutusu boş gelir ve işaretlenmeden hesap açılır.
- Aydınlatma sürümü değişince kullanıcıdan kabul istenmez.
