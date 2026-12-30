# İlk giren öğrenci: dört tiple baştan sona deneme

Tarih: 30 Aralık 2026. Dal: `tez-danismani/ilk-giris`. Yerel üretim derlemesi, Chromium, 390 x 844 px.

Deneme bir betikle yapıldı: ana sayfadan başlayıp önce dokunarak, sonra yalnız klavyeyle ilerledi. Betik okumaz. Bu yüzden
aşağıdaki "ilk 60 saniye" sütunu **ekranda ne durduğunu** söyler, bir insanın onu kaç saniyede anladığını söylemez.
**Gerçek öğrenciyle, gerçek telefonla ve ekran okuyucuyla denenmedi.**

## Özet

| Öğrenci | Ana sayfadan haritaya basış | Kart ve yol şeridi | İlk iş | Bitiş ölçütü | Klavyeyle |
|---|---|---|---|---|---|
| Yüksek lisans, 1. yarıyıl, konusu yok | 8 | 93 kelime | Size uygun bir tez konusu bulun | Adayın sorusunu yol haritasına yazmak | Konu bulma sayfasına ulaştı |
| Yüksek lisans, 5. yarıyıl, gecikiyor | 11 | 77 kelime | Ne yapmak istiyorsunuz, bu neden gerekli? | Amaç ve alandaki yer, birer paragraf | İlk soruya ulaştı |
| Doktora, 4. yarıyıl, yeterlik öncesi | 10 | 86 kelime | Neye, hangi sırayla çalışacaksınız? | Konu listesini haftalara bölmek | İlk soruya ulaştı |
| Doktora, 8. yarıyıl, savunma tarihi alınmış | 16 | 69 kelime | Teziniz alana ne ekledi? | İki cevabı birkaç cümleyle yazmak | İlk soruya ulaştı |

Basış sayısına ana sayfadaki düğme ve bitirilen aşamaların kutuları dahildir; doktora öğrencisinin sekiz kutusu bu yüzden
sayıyı büyütür. Dördünde de işin düğmesi kaydırmadan görünür (alt kenarı en çok 426. pikselde).

## Tek tek

### 1. Konusu olmayan yüksek lisans öğrencisi (1. yarıyıl)

- **Görür:** aşama 1 / 9; konu bulma işi, nedeni ve ne zaman bittiği; danışman atanması için sürenin bu yarıyılın sonu olduğu
  (m. 8/1). "Düzeltme aldım" ve aylık görüşme görünmez: henüz kimse düzeltme isteyemez.
- **Danışmansız:** konu bulmanın yedi sorusunu cevapladı, adayını yol haritasına yazdı ve haritaya döndü; kart kendiliğinden
  danışman aşamasının ilk sorusuna geçti. Karttan danışman sorusuna konu bitmeden de gidilir.
- **Durur:** öğretim üyeleriyle görüşme ve enstitünün ataması. Ekran bunu yazar, o arada yapabileceği işi gösterir.

### 2. Geciken yüksek lisans öğrencisi (5. yarıyıl)

- **Görür:** aşama 3 / 9, öneri; savunma için 6. yarıyılın sonuna kadar 1 yarıyıl kaldığı (m. 7/1).
- **Danışmansız:** önerinin üç sorusunu, veri kaynağını ve kimden veri alacağını yazar; izin beklerken kuramsal bölüme geçer.
- **Durur:** önerinin kabulü (danışman ve enstitü), hangi kurula başvurulacağı (enstitü), yazılı izin (kurul).

### 3. Yeterliğe hazırlanan doktora öğrencisi (4. yarıyıl)

- **Görür:** aşama 4 / 11, yeterlik; 5. yarıyılın sonuna kadar 1 yarıyıl kaldığı (m. 19/2).
- **Danışmansız:** hazırlığın dört sorusunu, sonra konunun ilk dört sorusunu ve önerinin üç sorusunu.
- **Durur:** sınavın kendisi, konunun kesinleşmesi, önerinin tez izleme komitesi önünde savunulması.

### 4. Savunma tarihi alınmış doktora öğrencisi (8. yarıyıl)

- **Görür:** aşama 10 / 11, savunma; süre (m. 17/1); ilk hazırlık sorusu.
- **Danışmansız:** beş hazırlık sorusunun tamamını; karardan önce makale sorusunu.
- **Durur:** jürinin kararı. Karardan sonra düzeltme, teslim ve makale soruları kararın türüne göre açılır.

## Denemede bulunan ve bu dalda düzeltilen

| Bulgu | Düzeltme |
|---|---|
| Derslerini bitirmiş, sınavı yaklaşan doktora öğrencisine ilk iş olarak tez konusu gösteriliyordu | Dersler bitmiş ve yeterlik açıksa önce yeterlik gelir; konu ondan sonra |
| Geciken öğrenci haritada kalan süresini görmüyordu | Savunma süresi yol şeridine yazılır |
| Konusuz öğrencide kart "konu", şerit "danışman" aşamasını söylüyordu | İkisi de aynı aşamayı söyler |
| Jüri kararı beklenirken "jürinin istediklerini yazın" öneriliyordu | Karardan çıkan işler karardan önce önerilmez |

## Açık kalan

- Üniversite sorularının ekranı veriyle hiç çizilmedi; yalnız sırası ve kaydı birim testindedir.
- Üniversite, enstitü ve anabilim dalı soruları verisi gelene kadar görünmez; süreler ulusal yönetmeliğindir.
- Öğrenci "Yine de tamamladım" diyerek onay beklenen bir aşamayı geçebilir. Bu bilinçlidir (öğrenci onayı aldığı hâlde
  işaretlememiş olabilir), ama acemi için yanlış ilerleme yoludur. İzinler bunun dışındadır: izin gelmeden veri aşaması açılmaz.
- Aşamaların ne kadar süreceği yazılmaz: yönetmelikteki en geç tarihlerin dışında dayanağımız yoktur.

Kalıcı test: `tests/e2e/specs/kazu-ilk-giris.spec.ts`.

## İkinci yürüyüşten sonra (30 Aralık 2026)

Bağımsız yürüyüşün on dört bulgusu düzeltildi. Yukarıdaki "aşama n / t" yazıları artık "t aşamadan n'i tamam" biçimindedir. Düzeltilmiş
sürüm dört öğrenciyle baştan sona yeniden yüründü (robotla, 390 px): yüksek lisans (kabul), ODTÜ'de doktora (düzeltme, ikinci savunma,
kabul), izin bekleyen yüksek lisans (iki yarıyıl sonrasına alınan saatle, izin gelince sona kadar) ve savunmadan sonra düzeltme alan
yüksek lisans (ikinci savunmanın kararını beklerken geri dönüş, sonra kabul). Dördü de sona vardı. Gerçek öğrenciyle denenmedi.

Kalıcı test: `tests/e2e/specs/kazu-karar.spec.ts`.
