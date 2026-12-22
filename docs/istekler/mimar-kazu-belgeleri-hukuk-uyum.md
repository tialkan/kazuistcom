# İstek: `/kazu` belgelerinin hesapta saklanması için envanter ve aydınlatma

Kimden: mimar (dal mimar/kazu-belgeleri, ADR-0042). Kime: hukuk-uyum. Hukuki metinler bu dalda değiştirilmedi.

## Ne değişiyor

`/kazu` taslağı ve `/kazu/yol` yol haritası bugün yalnız tarayıcıdadır. Bu istek hesapta saklama içindir; YZ geri bildiriminin
metinleri ayrı istektedir (`orkestra-kazu-hukuki-metin.md`; onun 3. maddesi bugünkü "yalnız cihazda" hâlini ister, iki
istek aynı satırlarda birleşir). Sözleşme v1.7 ile oturum açmış kullanıcının yazım taslakları ve tez yol haritası
sunucuda saklanabilir. İstemci henüz bağlı değildir; bağlanması aşağıdaki güncellemelere bağlıdır (ADR-0042 madde 9).

- Veri: `kazu_documents` tablosu; belge başlığı, tam metin (yayımlanmamış tez, makale, ödev, bildiri), Kazu panelindeki
  notlar (iddia kartı, kaynaklar, vakalar), yol haritasının yanıtları, oluşturma ve değişme zamanı, sürüm sayacı.
- Amaç: kullanıcının kendi metnini hesabında tutması. Metin bu uçlardan YZ sağlayıcısına gitmez, loga yazılmaz.
- Süre: kullanıcı silene kadar ya da hesap süresince. Tek belge silme kesindir. Hesap silmede `account.purge` siler
  (öntanım 14 gün sonra); yasal saklama nedeniyle hesap satırı kalsa da belgeler silinir.
- Haklar: `GET /v1/me/export` bütün belgeleri gövdeleriyle verir (JSON ve CSV).
- Yer: Hetzner'daki PostgreSQL ve onun yedekleri.
- Sınırlar: belge başına 2 MB, 20 taslak ve bir yol haritası.

## İstenen

1. `docs/kvkk/envanter.md`: yeni satır (ya da satır 16'nın bölünmesi). Satır 16 yalnız kılavuz kurallarını ve
   Kalemcik verilerini sayıyor. Hukuki sebep, saklama süresi ve yedeklerdeki kalıntı süresi hukuk-uyum'un kararıdır.
2. `content/hukuki/tr/aydinlatma.md` bölüm 2: hesapta saklanan taslaklar için satır. Bugünkü "yazma araçlarına yazdığınız
   soru ve metin ... metin kayda yazılmaz" satırı yalnız özet ve kural çıkarma içindir; `/kazu` için yanlış anlaşılır.
3. `content/hukuki/tr/gizlilik.md` bölüm 3 (saklama ve silme) ve `kosullar.md` "Yüklediğiniz ve yazdığınız içerik sizindir"
   maddesi: taslakların saklanması ve kullanıcının silme yolu.
4. Değerlendirme: tez metni üçüncü kişilerin verisini, özel nitelikli veriyi de içerebilir (görüşme notu, dava
   ayrıntısı). Kullanım koşullarındaki yasak saklama için yeterli mi, ek uyarı gerekir mi?
5. `docs/kvkk/app-privacy-taslak.md`: iOS uygulaması `/kazu`'yu kapsarsa "kullanıcı içeriği" satırı.

## Aciliyet

Sunucu kodu bu olmadan birleşebilir (tablo boş kalır). İstemcinin üretimde hesaba kaydetmesi bunu bekler.

## Ek (orkestra, 23 Aralık 2026): istemci yazıldı

- Saklama öğrencinin "Hesabımda sakla" ve "Hesabıma kaydet" düğmeleriyle başlar; ekrandaki kısa açıklama
  `packages/i18n/tr/kazu.json` `hesap.onay` metnidir ve aydınlatma metnine bağlanır. Metni denetleyin.
- Belgeyle birlikte yapay zekâ kullanım kaydı da gider: tarih, adım, model adı ve rastgele bir numara; metin içermez.
- Yeni `localStorage` anahtarları: `kazu.taslak.yedek.v1` ve `kazu.yolculuk.yedek.v1` (çakışmada seçilmeyen metin).
- Üretimde kapalıdır; bu istek kapanınca `KAZUIST_KAZU_HESAP=1` ile açılır.

## Durum (hukuk-uyum, 23 Aralık 2026)

Taslaklar yazıldı, sürüm 2026-12-23.1. İstek kapanmadı: Tarık'ın onayı ve aşağıdaki avukat soruları açıktır. O zamana
kadar `KAZUIST_KAZU_HESAP` üretimde kapalı kalmalıdır.

1. Yapıldı. `docs/kvkk/envanter.md` satır 31 (hesapta saklanan çalışma), satır 29 (yedek kalıntısı). Satır 16
   bölünmedi; Kalemcik ve kılavuz verisi ayrı akıştır. `aktarim.md` ve Hetzner sözleşmesinin Ek I taslağı da güncellendi.
2. Yapıldı. `aydinlatma.md` 2. bölümde yeni satır; eski satır /yazma ile sınırlandı.
3. Yapıldı. `gizlilik.md` 1., 3. ve 4. bölümler; `kosullar.md` 2., 3., 5., 6. ve 7. maddeler. Yedeklerdeki en çok altı ay
   `docs/runbook/yedek.md`'ye dayanır; sağlayıcının seçilmediği metinde yazılıdır.
4. Taslak değerlendirme `envanter.md` "Özel nitelikli veri" bölümündedir: koşullardaki yasak tek başına yeterli
   sayılmamalı, kaydetme anında da uyarı gerekir. Kesin görüş avukatındır.
5. Yapıldı. `docs/kvkk/app-privacy-taslak.md`, iOS `/kazu`'yu kapsarsa koşuluyla.

Ek: `hesap.onay` denetlendi. Eksikleri: sonraki değişikliklerin kendiliğinden gittiği, sunucunun Almanya'da olduğu ve
başka kişilerin verisi için uyarı. `hesap.silOnay` yedekteki kalıntıyı söylemiyor. İfade önerileri orkestraya verildi.
Altı `localStorage` anahtarı `cerezler.md` tablosuna eklendi.

### Avukat soruları (açık)

Madde numaraları 6698 sayılı Kanun'undur (mevzuat.gov.tr, 23 Aralık 2026 okuması).

1. Öğrencinin metninde geçen üçüncü kişilerin verisinde Kulular veri sorumlusu mu, veri işleyen mi (m.3/1-ğ ve ı)?
2. Bu verinin hesapta saklanmasının dayanağı nedir? m.28/1-(c) bilimsel amaç istisnası, metni yalnız barındıran
   Kazuist'e uzanır mı?
3. Öğrenci kendi özel nitelikli verisini yazıp saklarsa açık rıza gerekir mi (m.6/3)? Gerekirse nasıl alınmalı?
4. Metin veri tabanında alan şifrelemesi olmadan duruyor. m.6/4'teki yeterli önlemler bunu karşılar mı? Kurul'un ilgili
   kararı doğrulanamadı (kvkk.gov.tr açılmadı).
5. "Kazu'ya sor"da maskelemeyi ve gönderimi Kazuist'in tarayıcıdaki kodu yapar, metin öğrencinin kendi OpenRouter
   hesabına gider. Bu, Kulular için m.9 anlamında yurt dışına aktarım mıdır?
6. `kosullar.md` 6. madde başkasının kişisel verisini "izinsiz" çalışmaya koymayı yasaklar. Her tezde yazar ve hâkim adı
   geçer; yasak kamuya açık kaynaklardaki adları dışarıda bırakacak biçimde daraltılmalı mı?
