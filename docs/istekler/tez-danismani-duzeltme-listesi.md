# tez-danismani: düzeltme listesi ve son adım kaydı (yol haritası H6)

Durum: **metin satırları işlendi, bir karar bekliyor**. Kime: hukuk-uyum.
Tarih: 26 Aralık 2026.

## Bu dalda işlenen (orkestranın izniyle, kodla aynı birleştirmede)

- `content/hukuki/tr/cerezler.md`, 2. bölüm: `kazu.duzeltme.v1` ve `kazu.masa.adim.v1` satırları eklendi,
  `kazu.yol.v1` satırına "jürinin kararı" girdi. `status`, `version` ve `date` değişmedi; sürümü H8'de hukuk-uyum
  yükseltir.
- `docs/kvkk/envanter.md`, satır 32: aynı kayıtlar.
- Yol haritasına üç yazı alanı girdi: merak edilen üç alan, dönem özeti, tezden çıkacak makalenin sorusu. Çerez
  tablosundaki "yazdığınız yanıtlar" sözü bunları karşılar.
- Satırlardaki her süre ve sınır sözünün testi: `duzeltme.test.ts` (300 satır, silme), `kazu-duzeltme.spec.ts` (yeni
  çalışmada adımın silinmesi, listenin hesaba ve sağlayıcıya gitmemesi, yedeğe girmesi).

## Karar bekleyen soru

Hesapta saklama açılırsa düzeltme listesi sunucuya gidebilir mi? Listede başka kişilerin değerlendirmesi durur. Bugün
liste hesap kopyasının dışındadır ve öğrenciye bu söylenir (`kazu.json` `duzeltme.nerede` ve `hesap.onay`). Karar
verilene kadar kod bunu değiştirmez.
