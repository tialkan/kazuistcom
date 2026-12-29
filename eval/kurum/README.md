# eval/kurum: üniversite kurallarının doğrulanması (ADR-0050)

| Dosya | İş |
|---|---|
| `kunye.json` | Üniversitelerin kaynakları: adres, tarih, güncelliğin nasıl denetlendiği, sha256 |
| `kaynak/*.txt` | Yönetmeliklerin düz metni. Uzun çizgi kısa çizgiye çevrildi, sayfa numaraları atıldı |
| `sablon.md` | İki okuyucuya verilen talimat |
| `okumalar/{a,b}-*.json` | Birbirinden bağımsız iki okuma, olduğu gibi |
| `kararlar.json` | Ayrışan ya da çelişkili hücre için yazılı karar ve okunamayan öğrenci kümeleri |
| `birlestir.ts` | İki okumada da olan değeri `content/kurum/<id>.json`'a, kalanını `ayrismalar.json`'a yazar |
| `alanlar.ts`, `sema.ts`, `dogrula.ts` | Alanlar ve YÖK sınırları, zod şeması, alıntı ve sayı denetimi |
| `sirada.json` | Sonraki 40 üniversite ve kaynak adresleri |

`content/kurum/*.json` elle düzenlenmez: okumayı ya da kararı değiştirip `node eval/kurum/birlestir.ts`, ardından prettier çalıştırın.

## YÖK metinleri

| Dosya | Adres | Ham sha256 | Metin sha256 |
|---|---|---|---|
| `yok-yonetmelik.txt` (RG 20.4.2016/29690, 15.1.2026/33138'e kadar işlenmiş) | https://ebil.erciyes.edu.tr/Dosya/MainContent/yuksekogretim-lisansustu-egitim-ve-ogretim-yonetmeligi.pdf | `7e1cba17b945615e90b49ec86750792e971caecdde37698f3f1a7e67fc965bdf` | `b17feeda0579412ddc5c1fe1df8ccb180f5b8973687b1f3458e066e7aa57d42e` |
| `yok-degisiklik-2026-03-06.txt` (RG 6.3.2026/33188) | https://www.resmigazete.gov.tr/eskiler/2026/03/20260306-2.htm | `0e8696bacbb8e987735adbcf4f8fdf25856ca86fafcb429fb04318d09d4e3e58` | `e368aca0a1b0b27e1aea249beb0e4f7d78be6f05c64ebd5d3117766a4eae1271` |

Birleşik metin bir üniversitenin sitesindeki kopyadır; YÖK'ün kendi sitesindeki metinle karşılaştırılmadı.

## Denetim

`node --test eval/kurum/kurum.test.ts` ve `node eval/kurum/dogrula.ts`. Alıntı metinde birebir aranır; yalnız boşluk, çizgi türü ve satır sonu
tiresi eşitlenir. Sayı alıntıda biriminin yanında geçmelidir. YÖK sınırını aşan değer hata verir.

Denetimin göremediği: alıntı doğru olup öğrenciye yazılan cümle (`ozet`) yanlış olabilir. Bunu iki okuma ve göz denetler.

## Telif

Resmî Gazete'de yayımlanan yönetmelikler tam metin durur. Senato esası, yönerge, duyuru ve tez kılavuzu depoya girmez; yalnız kısa alıntı ve
sha256 vardır (`metinDepoda: false`). 389 alıntının 94'ü bu yüzden CI'da denetlenemez (71'i İTÜ Senato Esasları). Metinleri indirip
`node eval/kurum/dogrula.ts --yerel <dizin>` ile denetlenir; 30.12.2026'da 389/389 bulundu. İstanbul SBE duyurusu yalnız tarayıcıda açıldığı
için metni elle alındı ve ham dosya özeti yoktur.
