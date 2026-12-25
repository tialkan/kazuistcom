# yazma: /kazu taslağının yeni cihaz kayıtları (yol haritası 1.4)

Durum: **yapıldı** (25 Aralık 2026, orkestra; hukuki metinler taslak).

Kime: hukuk-uyum (çerez metni ve envanter), mimar (ADR-0042). Bu dosyalar yazma'nın değil, değiştirilmedi.
Tarih: 25 Aralık 2026.

## Ne değişti

| Kayıt | İçerik | Yer ve süre |
| --- | --- | --- |
| IndexedDB `kazuist-kazu`, `taslak` deposu | Yazım masasındaki çalışma (eskiden `kazu.taslak.v1` satırında anlatılan her şey, hesap karşılaştırma değerleri dahil) | Yeni bir çalışma yerine geçene ya da tarayıcı verisi silinene kadar |
| IndexedDB `kazuist-kazu`, `ayrilan` deposu | Şimdiki taslağın üstüne yazılmayan metin kopyaları: başka sekmede kalan, kapanan sayfadan artan, yedekten açarken yerinden çıkan taslak | Öğrenci "Sil" diyene ya da tarayıcı verisi silinene kadar; sınırı yoktur |
| `kazu.taslak.kurtarma.v1` (localStorage) | Sayfa kapanırken ya da kayıt düşünce taslağın son hali | Sonraki başarılı kayıtta silinir |
| `kazu.yedek.tarih.v1` (localStorage) | Son yedek indirme tarihi | Tarayıcı verisi silinene kadar |
| `kazu.taslak.v1`, `kazu.taslak.ayrilan.v1` (localStorage) | Yalnız IndexedDB açılamayan tarayıcıda, yukarıdaki ilk iki kaydın yerine | Aynı |

`kazu.taslak.v1` içindeki eski taslak IndexedDB'ye taşınır ve geri okunduktan sonra silinir.

Yeni indirme: "Yedeği indir" düğmesi taslağı, tez yol haritasını ve yapay zekâ kullanım kaydını tek bir JSON dosyası
olarak öğrencinin cihazına yazar. Sunucuya bir şey gitmez.

## İstenen: hukuk-uyum (birleştirmeyi engelliyor)

`apps/web/test/cerez-anahtarlari.test.ts` (main'de #148 ile) üç yeni anahtar için bu dalda DÜŞÜYOR:
`kazu.taslak.kurtarma.v1`, `kazu.taslak.ayrilan.v1`, `kazu.yedek.tarih.v1`. Satırlar kodla aynı birleştirmede
girmelidir: kodsuz satır da aynı testi düşürür. Bu yüzden satırların bu dala (yazma/kaybolmayan-metin) işlenmesi
gerekiyor.

`content/hukuki/tr/cerezler.md`, 2. bölüm, yapıştırmaya hazır. `kazu.taslak.v1` satırı DEĞİŞİR (yer ve içerik), üç
satır EKLENİR:

```
| kazu.taslak.v1 | Yazım masasındaki çalışmanız: türü, başlığı, metni, Kazu panelindeki notlarınız ve Kazu'nun yorumları | Tarayıcınızın veri tabanı (IndexedDB, "kazuist-kazu"); bu veri tabanı açılamıyorsa localStorage; yeni bir çalışma yerine geçene veya siz tarayıcı verilerini silene kadar |
| kazu.taslak.kurtarma.v1 | Sayfa kapanırken ya da kayıt başarısız olduğunda çalışmanızın son hali; kaybolmasın diye | localStorage; sonraki başarılı kayıtta silinir |
| kazu.taslak.ayrilan.v1 | Şimdiki çalışmanızın üstüne yazılmayan metin kopyaları (başka sekmede kalan, yedekten açınca yerinden çıkan) | Veri tabanı (IndexedDB) açılamıyorsa localStorage, açılıyorsa veri tabanı; siz "Sil" diyene veya tarayıcı verilerini silene kadar |
| kazu.yedek.tarih.v1 | Son yedek dosyasını indirdiğiniz gün; "Son yedek: N gün önce" yazabilmek için | localStorage; siz tarayıcı verilerini silene kadar |
```

Ayrıca:

- 2. bölümün giriş cümlesi yalnız sessionStorage ve localStorage sayıyor; IndexedDB eklenmeli.
- Test IndexedDB veri tabanını (`kazuist-kazu`) göremez; satırı elle tutmak gerekir.
- Sürüm ve tarih kuralı `content/hukuki/README.md`'dedir.
- `docs/kvkk/envanter.md` satır 32: aynı kayıtlar.

## İstenen: mimar

- `docs/adr/0042-kazu-belgeleri-hesapta.md` madde 10 ve çevresi: "aynı `localStorage` kaydı" artık "aynı IndexedDB
  kaydı". Kural aynıdır: hesap sürümü metinle tek kayıtta durur.
