# yazma: yazım masasının adresi ve son kayıt günü

Kime: hukuk-uyum (çerez metni, envanter), tez-danismani (`kazu.json`). Bu dosyalar yazma'nın değil, değiştirilmedi.
Tarih: 30 Aralık 2026.

## 1. `kazu.taslak.tarih.v1` amacı genişledi

`content/hukuki/tr/cerezler.md` "adı olmayan taslağı size tanıtmak için", `docs/kvkk/envanter.md` satır 32 "taslağın son açık
olduğu gün" diyor. Gün artık başlangıç ekranında her taslağın yanında "Son kayıt" olarak yazılıyor ve kayıtlı taslak
okunamadığında bunu söylemek için de kullanılıyor. Yazıldığı an değişmedi (masadaki her başarılı kayıt, masa açılışı dahil).

Öneri (çerez metni): "Yazım masasındaki çalışmanızın son kaydedildiği gün; taslağı size tanıtmak ve kayıtlı taslak
okunamıyorsa bunu söyleyebilmek için".

## 2. Tarayıcı geçmişi

İmleç yeri (`kazuImlec`: bölümün kimliği ve içindeki konum, metin yok) masanın geçmiş kaydında (`history.state`) tutuluyor.
Ayrı bir cihaz kaydı açılmadı; tarayıcı geçmişiyle birlikte silinir. Çerez metnine satır gerekip gerekmediğine hukuk-uyum karar
versin.

## 3. Kullanılmayan iki metin

`packages/i18n/tr/kazu.json` içinde `giris.ezmeOnay` ve `giris.adsizTarih` artık hiçbir yerde okunmuyor; silinebilir. Yeni
karşılıkları `kazu-yazim.json` `giris` altında.
