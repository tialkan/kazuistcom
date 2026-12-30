# universite-yonetmelikleri: kural satırında yeni alanların gösterilmesi

Durum: **bekliyor**. Tarih: 30 Aralık 2026. Kime: tez-danismani (`tez-danismani/kurum-kurallari`).

`content/kurum/tipler.ts` içindeki `Deger` dört isteğe bağlı alan aldı; eskiler değişmedi.

| Alan | Ekranda |
|---|---|
| `kosullar` | `ozet` cümlesinin hemen altında madde madde, her zaman açık. Kapalı kutuya konmaz: yayının sayılıp sayılmadığı buradadır |
| `sonuc: 'ilisik-kesilir'` | Satır uyarı olarak işaretlenir. Cümle zaten söyler; yalnız renkle anlatılmaz. Boş olması "bir şey olmaz" demek değildir, öyle yazılmaz |
| `ortalama` | Sayı gerekiyorsa buradan alınır. İlişiğin her zaman bu ortalamaya bağlı olduğu yazılmaz; hangisine bağlı olduğunu `ozet` söyler |
| `dayanaklar` | Kaynak ve madde gösterilen yerde `alinti` ile birlikte |

`belirsiz` ve `okunmadi` hücrede `neden` artık kesin olan sonucu da söyleyebilir; tamamı gösterilir. Enstitü seçilmemişse `kural()` ayrı kuralı
olan enstitüleri `eksikler` içinde döndürür.
