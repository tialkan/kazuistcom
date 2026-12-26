# İstek: `byok_aktarma` kipinin sözleşmeden ve geçitten kaldırılması

Durum: madde 4 **işlendi** (26 Aralık 2026, H8); 1, 2 ve 3 bekliyor.

- İsteyen: kimlik. Dal: `kimlik/sunucu-kapilari`. Tarih: 26 Aralık 2026. Kaynak: bağımsız denetim, bulgu B14.
- Kime: mimar (1, 2), yz-gecidi (3), hukuk-uyum (4).

## Bugün ne var

`POST /v1/answers` artık `mode: byok_aktarma` ve `byok` alanı taşıyan her isteği 400 ile geri çevirir
(`apps/web/src/app/ara/_sunucu/ozet.ts`). Kullanıcı anahtarı sunucuya hiçbir uçtan gelmez. Sözleşme kipi hâlâ tanır.

## İstenen

1. `packages/contracts`: `AnswerRequest.mode` yalnız `platform` olur (ya da alan kalkar), `byok` alanı kalkar; OpenAPI ve sürüm.
2. `yz_aktarim` rıza türü: yeni kayıt alınmaz. Eski satırlar kalır, bu yüzden değer veri tabanı türünden silinmez.
3. `packages/ai-gateway`: `byok_aktarma` kipi ve testleri yalnız kendi içinde kullanılıyor, uygulamada çağıranı kalmadı.
4. Bayat satırlar: `content/hukuki/README.md` 115, `docs/kvkk/aktarim.md` 50 ("sunucu ucu hâlâ kabul ediyor").

## Geriye uyumluluk

Hiçbir istemci bu kipi göndermiyor (`ara/_bilesen/OzetAlani.tsx`). Migration gerekmez.

## Aciliyet

Yayını engellemez; davranış kapalıdır.
