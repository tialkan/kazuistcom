# İstek: `/kazu` belge uçlarının yeni redleri

- İsteyen: kimlik. Dal: `kimlik/sunucu-kapilari`. Tarih: 26 Aralık 2026. Kaynak: bağımsız denetim, bulgu B3.
- Kime: mimar (1), yazma (2, 3).

## Bugün ne var

- Yeni belge için doğrulanmış e-posta adresi ve hesap başına 10 MB toplam yer şartı var (`server/kazu/documents.ts`
  `KAZU_ACCOUNT_MAX_BYTES`, depolanan boyut). POST ikisinde de 409 ve nedeni söyleyen ileti döner: sözleşmede POST için 403 yok,
  `/kazu` da yalnız 409 iletisini gösteriyor.
- PUT metin büyüyüp sınırı aşınca 413 ve ileti döner. 409 kullanılamaz: istemci onu "başka sekmede değişti" sayar.

## İstenen

1. Sözleşme: POST için 403 `adres_dogrulanmamis` ya da 409 gövdesine makine okunur bir neden alanı.
2. `/kazu` (`_cekirdek/hesap.ts`): PUT 413 iletisi gösterilsin. Bugün "çok büyük" genel iletisi çıkar; hesabı dolan kullanıcı
   yer açması gerektiğini öğrenmez. Metni cihazda durur, kayıp yoktur.
3. `/kazu`: doğrulanmamış adres iletisinin yanında `/hesap/eposta` bağlantısı.

## Aciliyet

`KAZUIST_KAZU_HESAP=1` yapılmadan önce 2 ve 3. Özellik kapalıyken bütün uçlar 404 döner.
