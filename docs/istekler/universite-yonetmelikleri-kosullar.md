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

Dördüncü turdan sonra (30 Aralık 2026):

- `kosullar` en çok **sekiz** madde olabilir. Uzun liste gizlenmez; dar ekranda da hepsi görünür. Gerekirse hücreler arasında sekme ya da bölüm kullanılır.
- `sonuc` satırdaki **sayının** sonucu değildir. `teslimSavunma`da bir aylık sürenin değil tezin reddinin, `savunmaSonrasi`nda azami sürenin dolmasının
  sonucu olabilir. Ekran sayının yanına "bu süreyi geçirirseniz ilişiğiniz kesilir" gibi bir cümle **üretmez**; uyarı işareti, `ozet` ya da `kosullar`
  içinde "ilişiğiniz kesilir" geçen cümleye bağlanır. Her cümle sebebini kendi içinde söyler.
- "İlişiğiniz kesilir" ilk geçtiği yerde bir kez açıklanır: "programdan kaydınız silinir".
- `content/kurum/*.json` toplamı 2,4 MB'tan 4,5 MB'a çıktı (alıntılar yüzünden; sıkıştırılmış yaklaşık 0,4 MB). Tarayıcıya yalnız seçilen üniversite
  gönderilmeli, yirmisi birden değil.
