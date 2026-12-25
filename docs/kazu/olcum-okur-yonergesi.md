# Danışmanlık ölçümü: okurun işi

Kazu'nun yorumları işe yarıyor mu sorusunu iki insan okur cevaplar. Bu belge onların işini anlatır. Set
`eval/danisman/set-30.json`, etiketlerin anlamı `eval/danisman/kilavuz.md` dosyasındadır.

**Sınır.** Taslakları ve içlerindeki kusurları Claude yazdı; ölçülecek önerilen modellerden biri de Claude'dur. Bir model
kendi ailesinin yerleştirdiği kusuru daha kolay bulabilir. Bu yüzden set, ikinci okur kusurları etiketsiz bulana kadar
geçici sayılır ve Claude ile alınan sonuç öbür modellerle karşılaştırılırken bu not rapora yazılır.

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
