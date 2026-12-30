# İstek: üçüncü yürüyüşte değişen sözlerin hukuk okuması

Kimden: tez-danismani (dal tez-danismani/yuruyus-3). Kime: hukuk-uyum. Durum: kapandı (hukuk-uyum, 30 Aralık 2026); hukuki metinler taslak ve onay bekler.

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

## Hukuk okuması (hukuk-uyum/sozler-5)

- Ret, düzeltme, öneri, izleme ve teslim süreleri ile sonuçları Lisansüstü Eğitim ve Öğretim Yönetmeliği'nin Resmî Gazete'deki
  ilk metniyle uyuşuyor (20 Nisan 2016, 29690; m. 9, 10, 17, 21, 22, 23). Sonraki değişiklikler bu okumada açılmadı.
- `kurum.tarih.teslim*`: söz doğru; hangi metnin üstün olduğunu söylemiyor, yalnız kısa olanın yazıldığını söylüyor.
- `kurum.retNe`: m. 9/7 ve 22/6 ile aynı. `kurum.donemGecisi`: Hacettepe'nin yeni yönetmeliğinde yürürlük bahar yarıyılı başıdır
  (Resmî Gazete, 25 Ekim 2026, m. 63 ve geçici m. 1).
- `juri.ret.once`, `gecen.*`, `kurum.ayrim`, `kosullu`, `kayitSor`: değişmedi. Kesin hüküm yok, hak uyarısı duruyor.
- `onamBilgi`: YÖK Etik Yönergesi m. 4/2-g ile uyuşuyor. `onamVeli` ve `onamKayit` düzeltildi: "Yoksa işaretleyin", onayı
  hazırlamamış öğrenciye kutuyu işaretletebilirdi.
- `izin.meb.baslik`: "Bakanlığının okulu" yerine yeniden "Bakanlığa bağlı okul" yazıldı; öbür izin metinleri de böyle der ve kısa
  hâli daha dar okunabilirdi. Bakanlık yönergesi bu okumada yeniden açılmadı.
