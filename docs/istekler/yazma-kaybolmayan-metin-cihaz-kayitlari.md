# yazma: /kazu taslağının yeni cihaz kayıtları (yol haritası 1.4)

Kime: hukuk-uyum (çerez metni ve envanter), mimar (ADR-0042). Bu dosyalar yazma'nın değil, değiştirilmedi.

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

## İstenen

- `content/hukuki/tr/cerezler.md`: `kazu.taslak.v1` satırı ve yeni kayıtlar.
- `docs/kvkk/envanter.md` satır 32: aynı kayıtlar.
- `docs/adr/0042-kazu-belgeleri-hesapta.md` madde 10 ve çevresi: "aynı `localStorage` kaydı" artık "aynı IndexedDB
  kaydı". Kural aynıdır: hesap sürümü metinle tek kayıtta durur.
