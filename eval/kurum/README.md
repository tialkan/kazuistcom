# eval/kurum: üniversite kurallarının doğrulanması (ADR-0050)

| Dosya | İş |
|---|---|
| `kunye.json` | Üniversitelerin kaynakları: adres, tarih, güncelliğin nasıl denetlendiği, sha256 |
| `kaynak/*.txt` | Yönetmeliklerin düz metni. Uzun çizgi kısa çizgiye çevrildi, sayfa numaraları atıldı |
| `sablon.md` | İki okuyucuya verilen talimat |
| `okumalar/{a,b}-*.json` | Birbirinden bağımsız iki okuma. Elle yalnız biçim düzeltildi: satır sonu tiresi, “öteki düzeyle aynı” kısaltmasının açılması, Sakarya 41/1 alıntısının birimi kapsayacak kadar uzatılması, Hacettepe kayıtlarından “bugün” sözü |
| `kararlar.json` | Ayrışan ya da çelişkili hücre için yazılı karar ve okunamayan öğrenci kümeleri |
| `ozetler/<id>.json` | Öğrencinin okuduğu cümle ve koşullar (`kayitlar`), tek okumada kalan kaydın kararı (`tek`), belirsiz hücrede yine de kesin olan (`ekler`), kaynaktaki her ortalama ve ilişik cümlesinin hangi hücrede olduğu ya da neden dışarıda kaldığı (`tarama`), "veya" ya da "ancak" öncesinde biten alıntının neden yettiği (`kesik`) |
| `duzen/<id>.json` | Her koşulun ağırlığı (`sinif`: a, b, c), neyin ardında kalması gerektiği (`ardindan`, `ozeteBagli`) ve `herYariyil` hücresine taşınacaksa konusu ve alıntıları |
| `duzen/birlesen.json` | Aynı şeyi söyleyen başka cümle olduğu için kalkan cümleler ve yerine okunan cümle |
| `duzen/cok-oncelikli.json` | Önünde üçten çok koşul duran kayıtlar (`sayi`) ve bunların kaçının `a` olduğu (`ilk`); `birlestir.ts` yazar |
| `duzen/degisen.json` | Üçüncü denetimden (2228691e) sonra yazılan ya da sözü değişen her cümle: üniversite, alan, düzey, eski, yeni, kim düzeltti. Yalnız söz değişikliği; sözü aynı kalıp başka hücreye taşınan cümle burada yazmaz |
| `duzen/arkada.json` | Kayıp anlatıp önde durmayan her koşul ve nedeni. Listede olmayan böyle bir koşul testi düşürür (`agirlikHatalari`) |
| `duzey-farki.json` | Bir düzeyde gösterilip öbüründe gösterilmeyen ya da maddesinin öbür satırlarından az düzeye yazılmış her envanter satırı ve nedeni. Fark değişince test durur (`duzeyFarklari`) |
| `gondermeler.json` | Başka maddeye gönderen her envanter satırı: gönderilen maddenin sonucu cümlede hangi sözle duruyor ya da neden durmuyor. Listesiz gönderme testi düşürür. Yalnız satırın alıntısında geçen gönderme aranır; aynı maddenin fıkrasına yapılan gönderme ve alıntı dışında kalan 12 gönderme elle okundu, testte yok |
| `duzen.ts` | Birleştirmenin son adımı: koşulları sıralar, taşır, `oncelikli` sayısını yazar. Cümlenin sözünü değiştirmez |
| `envanter/<id>.json` | Yükümlülük envanteri: metnin her fıkrasında öğrencinin yapacağı, yapamayacağı, hakkı, süresi ve sonucu; bağlı olduğu hücre ya da neden gösterilmediği |
| `envanter.ts` | Metni fıkralara ayırır; envanterde atlanan fıkrayı, bağlanmamış satırı, kesik alıntıyı ve sebepsiz ilişik cümlesini bulur |
| `ornek/onceki.json` | Denetimin bulduğu iki hatanın eski kayıtları (İTÜ, Yıldız Teknik); testler bunları yakalamak zorundadır |
| `kosullar.ts` | Koşul tanıyıcı: cümleyi iki okumayla, alıntılarla ve kaynakla karşılaştırır |
| `acik.ts` | Bir üniversitede açık kalanı listeler: `node eval/kurum/acik.ts <id> [ozetler.json] [metin dizini]` |
| `birlestir.ts` | İki okumada da olan değeri `content/kurum/<id>.json`'a, kalanını `ayrismalar.json`'a yazar |
| `alanlar.ts`, `sema.ts`, `dogrula.ts` | Alanlar ve YÖK sınırları, zod şeması, alıntı ve sayı denetimi |
| `tazelik.ts` | Kaynakları yeniden indirip saklanan sha256 ile karşılaştırır, değişeni listeler; elle çalışır |
| `sirada.json` | Sonraki 26 üniversite ve kaynak adresleri |

`content/kurum/*.json` elle düzenlenmez: okumayı, kararı, `ozetler` ya da `duzen` dosyasını değiştirip `node eval/kurum/birlestir.ts`, ardından prettier çalıştırın.

## YÖK metinleri

| Dosya | Adres | Ham sha256 | Metin sha256 |
|---|---|---|---|
| `yok-yonetmelik.txt` (RG 20.4.2016/29690, 15.1.2026/33138'e kadar işlenmiş) | https://ebil.erciyes.edu.tr/Dosya/MainContent/yuksekogretim-lisansustu-egitim-ve-ogretim-yonetmeligi.pdf | `7e1cba17b945615e90b49ec86750792e971caecdde37698f3f1a7e67fc965bdf` | `b17feeda0579412ddc5c1fe1df8ccb180f5b8973687b1f3458e066e7aa57d42e` |
| `yok-degisiklik-2026-03-06.txt` (RG 6.3.2026/33188) | https://www.resmigazete.gov.tr/eskiler/2026/03/20260306-2.htm | `0e8696bacbb8e987735adbcf4f8fdf25856ca86fafcb429fb04318d09d4e3e58` | `e368aca0a1b0b27e1aea249beb0e4f7d78be6f05c64ebd5d3117766a4eae1271` |

Birleşik metin bir üniversitenin sitesindeki kopyadır; YÖK'ün kendi sitesindeki metinle karşılaştırılmadı.

## Denetim

`node --test eval/kurum/kurum.test.ts` ve `node eval/kurum/dogrula.ts`. Alıntı metinde birebir aranır; yalnız boşluk, çizgi türü ve satır sonu
tiresi eşitlenir. Sayı alıntıda biriminin yanında geçmelidir; `ozet` ve `kosullar`
içindeki her tam sayı da aynı kaydın bir alıntısında olmalıdır. YÖK sınırını aşan değer hata verir.

Birleştirme, okumalardan birinde ya da alıntıda bulunan ortalama, ilişik kesme, istisna, şart, muafiyet, sayı, yayın koşulu ya da kayıt yılı
cümlede yoksa durur ve hiçbir şey yazmaz. Bilerek bırakılanın nedeni `gerekce` alanındadır; test hepsini listeler. Yalnız bir okumanın yazdığı
kayıt da `tek` altında karar ister.

Envanter ters yönden bakar, metinden hücreye. Her fıkra okunmuş, her satır ya bir hücreye bağlanmış ya da `gosterilmiyor` ile gerekçelendirilmiş
olmalıdır. Bağ sayılması için hücrede aynı fıkradan örtüşen alıntı ve satırdaki sürenin sayısı bulunur. Metni burada olmayan kaynakta fıkra
ve kesik alıntı taraması CI'da yapılamaz, yalnız bağ denetlenir (İTÜ, Yıldız Teknik ve Atatürk senato esasları bunlardandır); tam denetim: `node eval/kurum/acik.ts <id> eval/kurum/ozetler/<id>.json <metin dizini>`.

Denetimin göremediği: tanıyıcı sözcük arar, anlam görmez; sözcükleri tutup anlamı yanlış olan cümleyi yakalamaz. Envanter
bağı da cümlenin kuralı doğru anlattığını değil, o fıkraya dayandığını gösterir. Bu yüzden cümleleri, yazarı
olmayan ikinci bir okuyucu kaynağa karşı okur.

## Tazelik

`node eval/kurum/tazelik.ts [id ...]` her kaynağı bir kez indirir; robots.txt'ye uyar, alan adı başına iki saniyede bir istek yapar, depoda bir
şey değiştirmez. `degisti` çıkan kaynak yeniden okunur; o zaman çıkış kodu 1'dir. `sayfa` web sayfasıdır, sayaç ve menü yüzünden özeti hep
değişir, gözle bakılır. Özetin aynı olması yeni bir değişiklik yönetmeliği çıkmadığını göstermez: yeni metin yeni adreste yayımlanır,
Resmî Gazete ayrıca aranır. Ne sıklıkla ve kimin çalıştıracağı: `docs/runbook/universite-kurallari.md`. İTÜ ve Selçuk sunucuları eksik sertifika zinciri gönderdiği için Node bağlanmaz; o üç kaynağa elle bakılır.

## Metnin özeti neden farklı çıkar

`metinSha256` düz metnin özetidir; dosya aynı kalsa da onu metne çeviren araç değişince değişir. `dogrula.ts` bu yüzden bütün alıntıları duran
metin için uyarı, alıntısı eksilen metin için hata verir. Kaynağın değiştiğini dosyanın kendi özeti söyler (`hamSha256`, `tazelik.ts`).
Bağımsız denetçinin kendi çıkardığı metinlerde beş ileti çıktı; iki metin yan yana kondu:

| Kaynak | Ham dosya | Fark |
|---|---|---|
| Atatürk ve Yıldız Teknik uygulama esasları | aynı | Yalnız boşluk ve satır sonu; boşluklar atılınca iki metin aynı |
| Erciyes tez çıktı kararı (2024) | aynı | Denetçinin metninde kararın görüşme bölümü ve imza listesi de var |
| İTÜ senato esasları | aynı | Denetçinin metninde sitenin başlığı ve menüsü de var |
| Uludağ Fen Bilimleri yayın şartı sayfası | farklı | Sayfadaki "Okunma Sayısı" sayacı (36652 iken 36654) ham özeti her açılışta değiştirir; bizim metinde ayrıca menü ve alt bilgi var. Kural bölümü boşluk dışında aynı |

## Telif

Resmî Gazete'de yayımlanan yönetmelikler tam metin durur. Senato esası, yönerge, duyuru ve tez kılavuzu depoya girmez; yalnız kısa alıntı ve
sha256 vardır (`metinDepoda: false`). 9.192 alıntının 1.314'ü bu yüzden CI'da denetlenemez (454'ü Yıldız Teknik, 379'u İTÜ, 293'ü Atatürk senato esasları). Metinleri indirip
`node eval/kurum/dogrula.ts --yerel <dizin>` ile denetlenir; 30.12.2026'da 9.192/9.192 bulundu. İstanbul SBE duyurusu yalnız tarayıcıda açıldığı
için metni elle alındı ve ham dosya özeti yoktur.
