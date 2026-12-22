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
