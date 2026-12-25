# İstek: tez iskeletinin alana göre kurulması

Kimden: tez-danismani (dal tez-danismani/eksik-asamalar). Kime: yazma. `YazimMasasi.tsx` bu dalda değiştirilmedi.

Durum: açık.

- Bugün tez iskeleti her alanda "Birinci bölüm, İkinci bölüm, Üçüncü bölüm" kuruyor (`YazimMasasi.tsx`, `iskelet(tur)`).
- İstenen: yol haritasında ya da masada alan sosyal, sağlık, fen ya da eğitim ise giriş, yöntem, bulgular, tartışma başlıkları;
  hukuk ve beşerî bilimlerde bugünkü iskelet (`docs/uzmanlik/tez-danismani.md` 8. bölüm, "Depoya etkisi" madde 14).
- Hazır olanlar: `_cekirdek/disiplin.ts` (`Disiplin`, `hukukDisi`), `disiplini(yolculuk)`, `Calisma.disiplin`. Başlık metinlerini
  `kazu.json` içine tez-danismani ekler.
- `otomatikKontroller` iskelet başlıklarına baktığı için `KazuPanel`'e giden `iskelet` de aynı seçime uymalıdır; bu kısmı
  tez-danismani yapar.
- Yeni yazılmış taslaklar etkilenir; kayıtlı taslağın başlıkları değişmez.
