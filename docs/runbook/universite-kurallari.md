# Üniversite kuralları runbook'u

Kaynak: ADR-0050, `eval/kurum/README.md`, `docs/uzmanlik/universite-yonetmelikleri.md` bölüm 4. Yanlış bir süre öğrencinin ilişiğinin kesilmesine
yol açabilir: **emin değilsek kural ekrandan kalkar, yerine enstitüye sorulacak soru gelir.** Eksik bilgi yanlış bilgiden iyidir.

## Kim

| İş | Sorumlu |
|---|---|
| Bildirimi almak, takvimi izlemek, terfiyi istemek | orkestra |
| Kaynağa bakmak, veriyi düzeltmek | üniversite yönetmelikleri uzmanı (`content/kurum/**`, `eval/kurum/**`) |
| Düzeltmeyi kaynağa karşı okumak | düzeltmeyi yazmamış ikinci okuyucu |
| Üretime terfi | Tarık'ın onayıyla, `dagitim.md` |

## Yanlış ya da eski kural bildirimi gelince

Kartta bildirim düğmesi yok; bildirim sitedeki genel iletişim adresine gelir. Bildirimden yalnız üniversite, enstitü, düzey, kural ve varsa
resmî adres alınır; öğrencinin adı, numarası ve durumu depoya, PR'a ya da loga yazılmaz. Bildirim kanıt değildir, kaynak okunur.

1. **Aynı gün, önem.** Kural süre, ilişik kesme, savunmaya girme ya da yayın şartıysa acildir; öbürleri sonraki bakım gününe kalabilir.
2. **Kaynağa bak.** `content/kurum/<id>.json` içinde cümlenin `kaynak`, `madde` ve `alinti` alanlarını bul; üniversitenin resmî sayfasını aç.
   `node eval/kurum/tazelik.ts <id>` dosyanın değişip değişmediğini söyler. Resmî Gazete'de yeni değişiklik ayrıca aranır.
3. **Karar ver.**

   | Bulunan | Yapılacak |
   |---|---|
   | Kaynak aynı, cümlemiz yanlış | `ozetler/<id>.json` ve `duzen/<id>.json`'da cümleyi düzelt, `duzen/degisen.json`'a ekle |
   | Kaynak değişmiş | Aşağıdaki "Kaynak değişince" |
   | Acil ve aynı gün doğrulanamıyor | Kuralı geri çek (adım 4) |
   | Metin iki anlama geliyor | Hücre `belirsiz`; iki okumayı da söyle, enstitüye sorulacak soruyu yaz |
   | Cümle doğru | Değişiklik yok; hangi maddeye dayandığı bildirene yazılır |

4. **Geri çek.** Önce daralt: yanlış olan tek cümleyse yalnız o cümle çıkarılır, hücre durur. Bütün hücre çekilecekse, 30.12.2026'da bir hücrede
   baştan sona denenen sıra şudur (`<alan>.<düzey>` örneği `azamiSure.yl`):
   1. `kararlar.json`, `<id>` altına `"<alan>.<düzey>": { "hucre": { "durum": "belirsiz", "neden": "..." } }`. `neden` öğrencinin okuyacağı
      cümledir: neyin açık olmadığını, kime soracağını ve kesin olanları ("ilişiğiniz kesilir" gibi) `dayanaklar` ile söyler.
   2. `duzen/<id>.json`: `neden`'in her cümlesine `{ "cumle", "sinif" }`. Eksikse `birlestir.ts` durur ("no weight for") ve hiçbir şey yazmaz.
   3. `envanter/<id>.json`: hücreye bağlı satırlardan `<alan>.<düzey>` silinir, `gosterilmiyor` nedeni yazılır.
   4. `ozetler/<id>.json`, `tarama`: aynı bağ silinir; bağı kalmayan satıra `disi` nedeni yazılır.
   5. `duzey-farki.json`: hücre öbür düzeylerde duruyorsa doğan farklara neden yazılır.

   3, 4 ve 5'i `birlestir.ts` söylemez; eksik satırları `kurum.test.ts` adıyla sayar. Geri alırken aynı satırlar geri bağlanır. Aynı kural öbür
   düzeyde ve başka hücrede de aranır.
5. **Üret ve denetle.**

   ```bash
   node eval/kurum/birlestir.ts
   npx prettier --write content/kurum eval/kurum
   node --test eval/kurum/kurum.test.ts
   node eval/kurum/dogrula.ts
   pnpm check:text
   ```

6. **İkinci okuyucu** değişen cümleyi kaynağa karşı okur. Yazan kendi cümlesini onaylamaz.
7. **Yayımla.** PR, yeşil CI, `dagitim.md`. Veri imajın içindedir; terfi edilmeden öğrenci eski cümleyi görür. Acil düzeltme öbür işlerle
   birleştirilmez. Yeni sürüm yanlışsa `geri-alma.md`, "Uygulama geri alma".
8. **Yanıtla ve ara.** Bildirene sonucu yaz; hukuki tavsiye verme, enstitüsünden yazılı doğrulama istemesini söyle. Aynı türden hata
   bütün üniversitelerde aranır ve yakalayan bir test eklenir.

## Bakım takvimi

`tazelik.ts` kendiliğinden çalışmaz; zamanlanmış bir işi yoktur. Takvimi orkestra izler, komutu uzman çalıştırır.

| Ne zaman | İş |
|---|---|
| Her ayın ilk iş günü (ADR-0050 yarıyıl başını ister; aylık bakış bu runbook'un ekidir) | `node eval/kurum/tazelik.ts`; Resmî Gazete'de yirmi üniversitenin lisansüstü yönetmeliği aranır; aşağıdaki elle bakılanlar |
| Eylül ve Şubat başı, dersler başlamadan | Aynı iş ve ayrıca bütün `sayfa` kaynakları, senato esasları, YÖK yönetmeliği; `okumaTarihi` yenilenir |
| Hacettepe'nin 2026-2027 bahar yarıyılı başlamadan bir hafta önce ve başladığı gün | Aşağıdaki geçiş |
| Bir kaynağın okunmasının üstünden 180 gün geçince | Yeniden okunur; ADR-0050 madde 5 gereği ekranda uyarı çıkar. 30.12.2026 okuması için 28.06.2027 |

`tazelik.ts` çıktısı:

| Durum | Anlamı ve iş |
|---|---|
| `ayni` | Dosya aynı. Yeni bir değişiklik yönetmeliği çıkmadığını göstermez, o başka adreste yayımlanır |
| `degisti` | Çıkış kodu 1. "Kaynak değişince" |
| `sayfa` | Sayaç ve menü yüzünden özeti hep değişir; kural metni gözle okunur |
| `acilmadi`, `izin-yok`, `ozetsiz` | Elle bakılır. Engel aşılmaz, kendini başka istemci gibi tanıtmak yasaktır |

Elle bakılanlar: `sis.itu.edu.tr`'deki iki ve `webadmin.selcuk.edu.tr`'deki bir kaynak (sertifika zinciri eksik, Node bağlanmaz) ve İstanbul Sosyal Bilimler
benzerlik duyurusu (ham özeti yok). mevzuat.gov.tr kullanılmaz.

## Kaynak değişince

1. Yeni metni indir; `sha256` ile adresi `kunye.json`'a yaz. Yönetmelikse düz metni `eval/kurum/kaynak/` altına koy; senato esası ve duyuru depoya girmez.
2. Neyin kime, hangi tarihten beri uygulandığını geçici maddeden oku. Eski kural bir kesim için sürüyorsa iki kayıt durur, `uygulanir` ayırır.
3. Değişen maddeyi iki ayrı okuyucu `eval/kurum/sablon.md` ile okur; envanter satırları yenilenir.
4. Okuma bitene kadar değişen acil kural geri çekilir (yukarıda adım 4).
5. `node eval/kurum/dogrula.ts --yerel <metin dizini>` 0 hata, `node eval/kurum/acik.ts <id> eval/kurum/ozetler/<id>.json <metin dizini>` 0 açık vermelidir. Uyarı
   veren her kaynak için `tazelik.ts` ayrıca `ayni` demelidir: alıntıları duran bir metnin başka maddesi değişmiş olabilir.

`dogrula.ts` iletileri kaynağın değişmesiyle metin çıkarma farkını ayırır:

| İleti | Anlamı |
|---|---|
| `warning: ... the text differs, every quote is in it` | Metnin özeti farklı, bütün alıntılar yerinde. Çoğu kez PDF ya da sayfa başka araçla metne çevrilmiştir. Kesin cevabı dosyanın kendi özeti verir: `tazelik.ts <id>` |
| `error: ... quotes are missing` | Alıntı bulunamıyor: kaynak değişmiş olabilir, yeniden okunur |
| `error: ... the stored text was edited` | Depodaki metin elle değişmiş; geri alınır |

## Hacettepe'nin geçişi (2026-2027 bahar yarıyılı)

25.10.2026 yönetmeliği 2026-2027 bahar yarıyılı başında yürürlüğe girer (63/1). O güne kadar ekranda iki metin birden durur ve her kayıt
kime uygulandığını yazar. Başlangıç günü bu depoda yok; Hacettepe'nin akademik takviminden okunur, tahmin edilmez.

1. Bir hafta önce: `node eval/kurum/tazelik.ts hacettepe`; yeni yönetmelikte değişiklik ve yeni senato esası aranır. Dal hazırlanır.
2. Başladığı gün yayımlanır: `uygulanir` alanı "bahar yarıyılı başlayana kadar tüm öğrenciler" olan kayıtlar kalkar, "başından itibaren" sözü sadeleşir.
3. **Yayın şartına ayrıca bakılır.** Yeni şart yalnız o gün "doktora sınavına" girmemiş olana uygulanır (GM1/1). Metin hangi sınavı kastettiğini
   açık yazmaz, girmiş olandan hangi şartın aranacağını da söylemez. Eski şartın (43/4-5) kaydı bu kesim için enstitüden ya da yeni bir
   karardan cevap bulunmadan silinmez; "enstitünüze sorun" notu durur.
4. Yeni metin doktorada tezin tesliminden savunmaya kadar bir süre yazmıyor (47-48); eski süre yenisinin yerine konmaz.
5. Geçiş yetişmezse iki kayıt birlikte kalır: ikisi de kime uygulandığını yazdığı için yanlış değil, uzundur.
