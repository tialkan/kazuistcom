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

## Denetim

`node --test eval/kurum/kurum.test.ts` ve `node eval/kurum/dogrula.ts`. Alıntı metinde birebir aranır; yalnız boşluk, çizgi türü ve satır sonu
tiresi eşitlenir. Sayı alıntıda biriminin yanında geçmelidir. YÖK sınırını aşan değer hata verir.

Denetimin göremediği: alıntı doğru olup öğrenciye yazılan cümle (`ozet`) yanlış olabilir. Bunu iki okuma ve göz denetler.

## Telif

Resmî Gazete'de yayımlanan yönetmelikler tam metin durur. Senato esası, yönerge, duyuru ve tez kılavuzu depoya girmez; yalnız kısa alıntı ve
sha256 vardır (`metinDepoda: false`). 389 alıntının 94'ü bu yüzden CI'da denetlenemez (71'i İTÜ Senato Esasları). Metinleri indirip
`node eval/kurum/dogrula.ts --yerel <dizin>` ile denetlenir; 30.12.2026'da 389/389 bulundu. İstanbul SBE duyurusu yalnız tarayıcıda açıldığı
için metni elle alındı ve ham dosya özeti yoktur.
