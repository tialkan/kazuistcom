# İstek: üçüncü yürüyüşte değişen sözlerin hukuk okuması

Kimden: tez-danismani (dal tez-danismani/yuruyus-3). Kime: hukuk-uyum. Durum: orkestra okudu (30 Aralık 2026), kesin hüküm veren söz bulmadı; hukuki metinler taslak ve onay bekler.

`packages/i18n/tr/kazu.json`:

- `juri.ret.once`: "Enstitünün cevabını beklemeyin" sözü ayrı ve önde; `juri.ret.itirazNe` buna göre kısaldı.
- `yol.gecen`: teslim ve düzeltme süresi geçmiş görünen öğrenciye iki seçenek, hazır soru ve hak uyarısı.
- `kurum.tarih.teslim*`: teslim için son gün; ulusal ve üniversite süresi farklıysa kısa olan ve nedeni. Kısa olanı seçmek öğrenciyi
  korumak içindir; hangi metnin üstün olduğunu söylemez. Söz bunu doğru anlatıyor mu?
- `kurum.ayrim`, `kurum.kosullu`, `kurum.kayitSor`: metnin kime uygulandığı ve kayıt tarihi sorusu.
- İzin işlerinde `onamBilgi`, `onamVeli`, `onamKayit` kısaldı; anlam kaybı var mı?

`content/hukuki/tr/cerezler.md`: `kazu.kurum.v1` satırına kayıt tarihi cevabı, `kazu.yol.v1` satırına kabul edilen savunmanın tarihi
eklendi. `docs/kvkk/envanter.md` satır 32 de öyle. İkisi de onay bekler.

Ek (dal tez-danismani/kucukler), aynı dosyada:

- `kurum.retNe`, `kurum.retteDuzeltme`: ret kartının ilk cümlesi ve üniversite metninin başlığı.
- `kurum.donemGecisi`: "... başladıysa alttaki metne bakın."
- `kurum.kayitSor.soru`, `neden`, `onceKisa`, `sonraKisa`: soru sınır tarihini kendisi söyler, düğmeler kısaldı.
- `asama.izinler.is.{2,onamBilgi,onamVeli,onamKayit}`, `alan.kurul`, `izin.meb.baslik`: 142 sözcüklük ekran kısaldı. "Açık rıza olmadan toplanan veriyi
  yayımlamak etik ihlaldir" ve "Bakanlığın okul ya da kurumu" anlamı koruyor mu?
