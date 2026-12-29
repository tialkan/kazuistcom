# İstek: veri toplayan tez için masa iskeleti

Kimden: tez-danismani (dal tez-danismani/yontem-2). Kime: yazma (`/kazu` açılışı). Aciliyet: orta.

Durum: yapıldı (28 Aralık 2026, dal tez-danismani/kapanis). İkinci bir seçim sorulmadı: başlıklar yol haritasındaki yöntem ve alandan
çıkar (`tr.iskeletVeri`, `_bilesen/acilis.ts`). Hukuk, metin çözümlemesi, derleme ve yöntemi yazılmamış tez eskisi gibi açılır.

Tez taslağı her alanda "Birinci bölüm, İkinci bölüm, Üçüncü bölüm" başlıklarıyla açılıyor (`tr.iskelet.tez`,
`_bilesen/acilis.ts`). Veri toplayan tezde bölümler çoğu kez Yöntem, Bulgular ve Tartışma adını alır.

- Bu dalda yapılan: Kazu panelinin Yapı adımında, hukuk dışındaki tezlere bu başlıkları hatırlatan bir cümle.
- İstenen: tez türü seçilince ikinci bir seçim, "Bölümlerim konuya göre" ya da "Yöntem, Bulgular, Tartışma". Eski taslağın
  başlıkları değişmesin.
- Dikkat: `tr.iskelet` anahtarları `Tur` türüdür; yeni anahtar yeni bir çalışma türü demektir. `otomatikKontroller` ve
  `KazuPanel` geçici başlıkları (`tr.iskelet.tez` 3, 4, 5) buradan okur.
