# ADR-0044: Koşul kabulü, aydınlatma ve izin ayrı kayıtlardır (sözleşme v1.8)

- Tarih: 2026-12-25
- Karar kodu: yok (yol haritası paketi 1.6b)
- Kaynak: `docs/yol-haritasi.md` bölüm 4 madde 9; `docs/uzmanlik/hukuk-uyum.md` bölüm 3 ve 7; `review.md` H7
- Durum: Önerildi. Karar orkestra varsayılanıdır; onay Tarık'ındır. Şema ve sözleşme yalnız ekler.
- İlgili kararlar: ADR-0023 (rıza türleri, `consents.context`), ADR-0036 (sonraki kırıcı sözleşme), ADR-0042

## Bağlam

1. Kişisel Verileri Koruma Kurulu'nun 18.2.2026 tarihli ve 2026/347 sayılı ilke kararı (RG 24.3.2026/33203): aydınlatma
   metni sözleşme değildir. Metin için onay ya da rıza istenmez; yalnız okunduğuna ve bilgi edinildiğine ilişkin geri
   bildirim alınabilir. Kararın verdiği örnek "okudum ve anladım"dır. Aydınlatma hiçbir onaya bağlı değildir ve işlemeye
   başlamadan önce yapılır. Açık rıza gereken yerde rıza metni ayrı başlıkta durur ve ayrı beyanla alınır.
2. Aydınlatma Tebliği (RG 10.3.2018/30356) m.5/1-e: aydınlatmanın yapıldığını veri sorumlusu ispatlar. Yani kayıt
   gerekir, ama bu kayıt onay değildir.
3. Bugün `consents` tablosunda aydınlatma `kind = 'aydinlatma'`, `granted = true` satırıdır; pazarlama izniyle aynı
   biçimdedir. Metnin gösterildiği ile okunduğu ayırt edilmez. 18 yaş beyanı kullanım koşullarının içindedir
   (`content/hukuki/tr/kosullar.md` 4. madde), kayıtta görünmez.
4. Tablo ekle-yalnızdır (migration 0002 tetikleyicisi): eski satır düzeltilemez ve silinemez.
5. Hesap kayıt formu dışında da açılır (e-posta kodu, Google, Apple). O yollarda kullanıcı hiçbir kutu işaretlemez; bu
   durumda "okudu" yazmak yanlış olur.

## Karar

### 1. Üç kavram, `kind` ile ayrılır

`consent_kind` listesinin sonuna üç değer eklenir (migration `0010_v1_8_acknowledgement_kinds.sql`). Yeni tablo, sütun ve
uç yoktur.

| Kavram | `kind` | Kim, ne yaptı | `version` | `granted` |
|---|---|---|---|---|
| Koşul kabulü | `kullanim_kosullari` (var) | Kullanıcı kabul etti | koşullar | karar |
| 18 yaş beyanı | `yas_beyani` (yeni) | Kullanıcı aynı kutuda beyan etti | koşullar | hep `true` |
| Aydınlatma sunuldu | `aydinlatma_sunuldu` (yeni) | Biz gösterdik, kullanıcı bir şey yapmadı | aydınlatma | hep `true` |
| Aydınlatma okundu | `aydinlatma_okundu` (yeni) | Kullanıcı "okudum ve anladım" dedi | aydınlatma | hep `true` |
| Pazarlama izni | `acik_riza_pazarlama` (var) | Kullanıcı izin verdi ya da geri aldı | açık rıza | karar |

- Yeni üç tür bir olguyu yazar, karar değildir: reddedilemez ve geri alınamaz. `ConsentInput` bunlarda `granted: false`
  gövdesini 400 ile reddeder (`acknowledgementKinds`). Sütun NOT NULL olduğu için `true` yazılır; anlamı `kind` taşır.
- 18 yaş beyanı ayrı satırdır ama ayrı kutu değildir: koşul kabulünün parçasıdır ve koşulların sürümünü taşır.
- "Sunuldu" ile "okundu" ayrı türdür, çünkü ilki bizim işimiz, ikincisi kullanıcının beyanıdır.

### 2. Eski kayıtlar ve eski istemci

- `aydinlatma` değeri listede kalır ve kabul edilir; açık sekmedeki eski form çalışır. Yeni istemci onu göndermez.
- Eski `aydinlatma` satırları olduğu gibi kalır. `granted` ne olursa olsun rıza sayılmaz, o sürümün aydınlatmasının
  yapıldığını gösterir. Okuma kuralı koddadır: `privacyNoticeKinds` (`packages/contracts/src/account.ts`).
- Yanıt biçimi değişmez; istemci tanımadığı `kind` değerini yok sayar.

### 3. "Beni hatırla" sözleşme değişikliği istemez

- KVKK Çerez Rehberi (s. 19-20): giriş çerezi rızasızdır, ama tarayıcı kapandıktan sonra da süren giriş çerezi bu
  istisnaya girmez. Rehber, isteğin kullanıcıdan geldiğini netleştirmek için "beni hatırla" kutusunu örnek verir.
- Seçim o girişe aittir, hesaba değil. Oturum çereziyle taşınır; `consents` satırı, profil alanı ya da yeni `kind` açılmaz.
- Giriş gövdeleri Better Auth'undur (`/auth/{path}`: "the handler owns the shape"); sözleşme onları tanımlamaz.

## Değerlendirilen seçenekler

- **`consents`'e iki sütun (`notice`, `adult_declared`):** her satır tek başına okunurdu, ama sunucu kodu, istek biçimi ve
  üç CHECK birlikte değişirdi. Enum değerinin taşıyamadığı bir bilgi vermiyor. Seçilmedi.
- **`granted` sütununu boş bırakılabilir yapmak:** en temiz anlam budur. Yanıttaki zorunlu boolean'ı bozar ve boş satır bir
  kez yazılınca ekle-yalnız tabloda geri alınamaz. ADR-0036'daki kırıcı sözleşmede yeniden bakılır.
- **Ayrı `notice_receipts` tablosu:** sahiplik, veri indirme, `account.purge` ve envanter bağları iki katına çıkardı.
- **Yalnız okuma kuralı yazmak:** "gösterildi" ile "okundu" yine ayrılmazdı.
- **Tek kutuya `context` alanı eklemek:** `context` yalnız sunucuda yazılır (ADR-0023); beyanı oraya koymak o kuralı bozardı.

## Geri uyumluluk ve geri dönüş

Migration satır ve sütuna dokunmaz. Uygulama önceki sürüme dönebilir: o sürüm satırları okurken `kind` değerini şemadan
geçirmez, yeni türleri olduğu gibi listeler. Yalnız `aydinlatma` satırı aradığı için hatırlatma kutusunu yeniden
gösterebilir. Bu, 1379751 commit'inin kodundan okundu; önceki sürüm yeni satırlarla çalıştırılmadı. Enum değeri güvenle
kaldırılamaz; kullanılmayan değer zararsızdır. Sıra: önce migration, sonra uygulama.

## Doğrulama

- PostgreSQL 18.6 (yerel, geçici küme), `infra/scripts/migrate.mjs`: dört eski rıza satırı olan v1.7 veri tabanında 0010
  uygulandı. Satırların özeti önce ve sonra aynı; `pg_dump` farkı yalnız üç enum değeri; ikinci çalıştırma boş geçti. Boş
  veri tabanının şeması aynı çıktı. Yeni satır güncellenemedi; hesap silinince `user_id` boşaldı, satır kaldı.
- Değişmemiş sunucu (`recordConsent`) yeni türleri 201 ile yazdı, `granted: false` için 400 verdi. Bu deneme geçici bir
  testti, depoda değildir. Eski istemcinin bütün gövdeleri `packages/contracts/test/v1-8.test.ts` içindedir.

## `kimlik` ajanının işi

1. **Kayıt formu** (`HesapFormu.tsx`, `RizaEtiketi.tsx`, `hesap.json` `form.riza*`), üç ayrı öğe:
   - Zorunlu kutu: "Kullanım koşullarını kabul ediyorum, 18 yaşını doldurdum." İki satır yazar, ikisi de koşulların
     sürümüyle: önce `yas_beyani`, o başarılı olursa `kullanim_kosullari`. Böylece beyansız kabul oluşmaz.
   - Gönder düğmesinden önce, kutusuz bir cümle ve aydınlatma metni bağlantısı. `aydinlatma_sunuldu` yazar.
   - İsteğe bağlı kutu, boş gelir: metni `acik-riza.md` 2. maddeyle birebir. İşaretlenirse `acik_riza_pazarlama` ve kampanya
     tercihi, `BildirimTercihleri.tsx` ile aynı sırada. İşaretlenmezse hiçbir şey yazılmaz.
2. **Giriş sayfası:** e-posta kodu, Google ve Apple yeni hesap açabildiği için aydınlatma bağlantısı o düğmelerin yanında
   da görünür.
3. **`account-view.ts`:** `pendingConsents` ikiye ayrılır. Koşullar: son `kullanim_kosullari` satırı güncel sürümde ve
   `granted = true` değilse bekler. Aydınlatma: güncel sürümde `privacyNoticeKinds`'ten hiçbir satır yoksa bekler,
   `granted` okunmaz. Yalnız `yas_beyani` eksik diye eski hesaba hatırlatma çıkmaz; beyan bir sonraki koşul kabulünde
   alınır. Bu değişiklik formla aynı PR'da çıkar; yoksa yeni form `aydinlatma` yazmadığı için hatırlatma hiç kapanmaz.
4. **Hatırlatma kutusu** (`RizaKutusu`, `hesap.json` `sayfa.riza`): koşullar için kayıt formundaki cümle ve kutu (18 yaş
   beyanı dahil), aynı iki satır yazılır. Kod, Google ve Apple ile açılan hesap koşulları ilk kez burada kabul eder.
   Aydınlatma için ayrı bölüm, bağlantı ve "Okudum ve anladım" düğmesi (`aydinlatma_okundu`). Aydınlatma bölümünde
   "onay", "kabul" ve "rıza" sözü geçmez ve hesabın kullanımı buna bağlanmaz.
5. **"Beni hatırla":** girişte boş kutu. Form `rememberMe` değerini her zaman açıkça gönderir; alan gönderilmezse Better Auth
   1.7.31 kalıcı oturum açar. Kayıtta kutu yoktur, `rememberMe: false` gider. Kaynak koddan okundu, çalıştırılmadı:
   - Parametreyi yalnız `/sign-in/email` ve `/sign-up/email` alır. E-posta kodu, passkey, Google ve Apple yolları almaz ve
     30 günlük çerez yazar; bu yollarda çerezi oturumla sınırlamak sunucuda ek iş ister. TOTP adımı ilk adımın seçimini
     `dont_remember` çerezinden okur.
   - `false` seçiminde oturum veri tabanında da bir gün sonra biter ve uzamaz.
6. **Testler:** `hesap-arayuzu.test.ts` ve `tests/e2e/specs/hesap.spec.ts` değişir:
   `docs/istekler/kimlik-p7-e2e-riza.md` tek kutu ve `aydinlatma` satırı bekliyordu. `idor-rate.test.ts` eski türle
   yazar ve değişmeden geçmelidir. Yeni ölçütler: her giriş yolunda kutu boşken `Set-Cookie` içinde `Max-Age` ve
   `Expires` olmadığı; aydınlatmaya bağlı "onay" sözü 0, önceden işaretli kutu 0.

`hukuk-uyum` (paket 2.3): `aydinlatma.md` 2. bölümdeki "onayladığınız" ifadesi ve 18 yaş beyanı, `cerezler.md` oturum çerezi
satırı, `docs/kvkk/envanter.md` satır 8.

## Kaynaklar (25.12.2026'da okundu)

- İlke Kararı 2026/347: https://www.resmigazete.gov.tr/eskiler/2026/03/20260324-3.pdf
- Aydınlatma Tebliği: https://www.kvkk.gov.tr/Icerik/4132/aydinlatma-yukumlulugunun-yerine-getirilmesinde-uyulacak-usul-ve-esaslar-hakkinda-teblig
- Çerez Uygulamaları Hakkında Rehber: https://www.kvkk.gov.tr/SharedFolderServer/CMSFiles/fb193dbb-b159-4221-8a7b-3addc083d33f.pdf
