# Danışmanlık ölçümü: okurun işi

Kazu'nun yorumları işe yarıyor mu sorusunu iki insan okur cevaplar. Bu belge onların işini anlatır. Set
`eval/danisman/set-30.json`, etiketlerin anlamı `eval/danisman/kilavuz.md` dosyasındadır.

**Sınır.** Taslakları ve içlerindeki kusurları Claude yazdı; ölçülecek önerilen modellerden biri de Claude'dur. Bir model
kendi ailesinin yerleştirdiği kusuru daha kolay bulabilir. Bu yüzden set, ikinci okur kusurları etiketsiz bulana kadar
geçici sayılır ve Claude ile alınan sonuç öbür modellerle karşılaştırılırken bu not rapora yazılır.

## Set neyi sınıyor? (30-3)

Model, ürünün gönderdiği yönergenin aynısını alır. Yönerge düzeye ve alana göre değişir; her taslağın başındaki "Aşama"
satırı modelin de gördüğü bilgidir.

| Yönergenin dalı | Sınayan taslaklar |
|---|---|
| Hukuk dışı alan | hukuk dışındaki 18 taslağın hepsi |
| Rakip açıklama (hukuk dışında altıncı adım) | d16; hukuktaki karşılığı olan zor vaka d13 |
| Yüksek lisans önerisi | d05, d20 |
| Doktora niteliği | seçilmiş: d04; seçilmemiş: d08, d28 |

Yazı masasındaki 16 taslakta düzey yazmaz, çünkü ürün masada düzeyi sormaz ve göndermez.

30-3'te d16, ikinci düzeltme turu taslağı yerine rakip açıklama taslağı olarak yeniden yazıldı: rakip açıklamayı sınayan
taslak yoktu, ikinci turu dört taslak daha sınıyor (d15, d22, d27, d29). Kusurlu taslaklarda ikinci tur ikiden
bire indi, altıncı adım birden ikiye çıktı. 30 örnek, 54 kusur, 18 engelleyici ve bütün eşikler aynı kaldı.

## Okurlar

İki kişi: lisansüstü tez danışmanlığı yapmış ya da jüride bulunmuş. En az biri hukukçu olsun, çünkü 12 taslak hukuk
alanındandır. İkisi de taslakların yazımına katılmamış olmalı. Etiketlemeyi bitirmeden birbirleriyle konuşmazlar.

## Birinci iş: kusurlar gerçekten bulunuyor mu? (ikinci okur, canlı koşudan önce)

1. Depo kökünde `node eval/danisman/olc.ts --kor` çalıştırılır. İki dosya çıkar: `etiket/kor-okuma.md` okura verilir,
   `etiket/kor-anahtar.md` okuma bitene kadar verilmez.
2. Okur her taslak için en çok dört sorun yazar: hangi cümle, sorun ne, hangisi işi durdurur. Sorun görmediği taslağa "yok"
   yazar.
3. Notlar anahtarla karşılaştırılır. Okurun bulamadığı kusur ya belirsizdir ya yapaydır: setten çıkar, yerine yenisi yazılır
   ve o da aynı biçimde sınanır. Okurun "yok" beklenen taslakta bulduğu gerçek sorun da düzeltilir.
4. Set değişince `surum` artırılır. `olc.ts` 30 örnek, 54 kusur ve 18 engelleyici bulamazsa hata verir.

## İkinci iş: canlı koşu (anahtarı olan kişi)

1. `node eval/danisman/cagir.ts --model anthropic/claude-haiku-5.5` planı yazar, istek yapmaz.
2. Aynı komuta `--anahtar <dosya yolu> --calistir` eklenir. Anahtar depo dışında bir dosyada durur, komuta yazılmaz. 90 istek;
   tahmini bedel uzmanlık dosyasında (`docs/uzmanlik/yz-gecidi.md`, "Maliyet").
3. Komutun sonunda yazdığı `olc.ts` satırı çalıştırılır. Kesinti, temiz taslakta yorum sayısı ve yer bulma hemen görünür.

## Üçüncü iş: etiketleme (iki okur)

1. `node eval/danisman/olc.ts --yanit <dosya> --form A` ve `--form B` boş etiket dosyalarını yazar. Taslaklar ve kusur listesi
   `etiket/taslaklar.md` dosyasındadır.
2. Her okur kılavuzu okur, yalnız kendi dosyasındaki `null` değerleri doldurur.
3. `node eval/danisman/uyum.ts <A dosyası> <B dosyası>` uyumu ölçer. Eşiğin altında kalan ölçütte önce kılavuz düzeltilir.
4. Uyum yeterliyse iki okur ayrıldıkları yerleri konuşur ve ortak kararı `etiket/ortak-<koşu>.json` olarak kaydeder.
5. `node eval/danisman/olc.ts --yanit <dosya> --yaz` eşikleri doldurur ve `raporlar/` altına yazar.

## Dördüncü iş: yargıç (isteğe bağlı)

`eval/danisman/yargic.ts` başka laboratuvarın modeline aynı etiketleri doldurtur (bir koşu dosyası için en çok 1.260 istek).
Ortak kararla uyumu eşiği geçmeden sayısı kullanılmaz.

## Sonucu okurken

- 30 örnek küçüktür: 18 engelleyicinin 15'ini bulmak, gerçek oranın kabaca yüzde 61 ile 94 arasında olmasıyla bağdaşır.
- Yer bulma ile tanıma ayrıdır. Doğru cümleyi alıntılayıp yanlış şey söyleyen yorum yalnız yeri bulmuştur.
- "Ölçülmedi" geçti demek değildir.
- "Süzgeç: elenen ve nedeni" bölümü hangi kuralın kaç yorumu elediğini yazar. "Haksız eleme", ikinizin doğru deyip hazır metin
  ve dış bilgi bulmadığı yorumlardan elenenlerdir. Bir koşuda yüzde 5'i aşarsa en çok haksız eleyen kural çıkarılır. Bunun için
  elenen yorumları da etiketleyin; form onları gösterir ama elendiğini söylemez.
- Doktora önerisinde ve savunmasında yönerge modele nitelik sorusunu da sordurur: seçilmişse (d04) yazılanların ona uyup
  uymadığını, seçilmemişse (d08, d28) hangisinin hedeflendiğini. Yerinde sorulmuşsa doğru bir yorumdur ama listedeki
  kusurlardan biri değildir: `kusur` 0, `dogruluk` evet. d04 ve d08'de dörder kusur vardır ve öğrenci en çok dört yorum
  görür; bu soru bir kusurun yerini alabilir. Eşikler bu dallardan önce yazıldı; ilk canlı koşuda iki taslağa ayrıca bakın.
