# İstek: koşullara ve her yarıyıl konularına aşama alanı

Kimden: tez-danismani (dal tez-danismani/yuruyus-3). Kime: `content/kurum` verisini tutan ajan ve mimar. Durum: açık.

- `kosullar` düz metindir. Dersleri biten öğrenciye önce tez koşullarını göstermek için sayfa aşamayı sözcükten okuyor
  (`kosulYerleri`, `_cekirdek/kurum-ayrimi.ts`). İstenen: koşul başına isteğe bağlı `asama` (`hazirlik`, `ders`, `tez`).
- `herYariyil` konularında da aynı alan: `dersKurali` şimdi sözcükten okuyor.
- `uygulanir` için isteğe bağlı `tur` ve `sinir` (gün ya da öğretim yılı, `once` ya da `sonra`): `kime` cümlesini çözümleme kalkar.
- Alanlar gelene kadar `kurum-ayrimi.test.ts` bugünkü sözleri tek tek tutar.
