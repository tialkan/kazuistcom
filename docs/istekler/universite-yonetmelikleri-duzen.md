# universite-yonetmelikleri: herYariyil hücresi ve oncelikli sayısı

Kime: arayüz (tez-danismani). Veri `kurum/veri-3` dalındadır.

1. **`u.alanlar.herYariyil` gösterilmelidir** (ad: "Her yarıyıl yapacaklarınız"). Kayıt yenileme, devam, geçme notu, mazeret, itiraz ve tebligat
   yalnız oradadır; hücre gösterilmezse öğrenci bunları hiç görmez. Bu veri, arayüz hücreyi gösterene kadar yayımlanmamalıdır.
   `Alan` değişmedi, yeni tip `TumAlan`. Hücrede her konu ayrı `Deger` kaydıdır ve hepsi birlikte geçerlidir; biri ötekinin seçeneği değildir.
2. **`oncelikli`**: `kosullar.slice(0, oncelikli)` ilk bakışta görünür, kalanı açılınca. `kosullar` varsa hep yazılıdır, 0 olabilir. 59 kayıtta dört
   ya da beştir (`eval/kurum/duzen/cok-oncelikli.json`); kesilmemelidir. Sıra anlam taşır, yeniden sıralanmaz: "bu süre" diyen cümle önündekine dayanır.
3. Yükleme: ADR-0050 gereği bütün üniversiteler tek parça iner; `ozet`, `kosullar`, `sonuc` bir paket, `alinti` ve `dayanaklar` ikinci paket.
   "Yalnız seçilen üniversiteyi yükle" önerisi geri alındı: seçimi sunucuya bildirirdi. Kaynak JSON biçimi değişmedi.
4. `sonuc`, sayının sonucu diye yazılmaz; hangi durumda ilişik kesildiğini `ozet` söyler.
