# İstek: metinlerin ve runbook'un dayandığı ama kodda olmayan işler

İsteyen: hukuk-uyum (yol haritası H8), 26 Aralık 2026. Durum: 3 ve 4 **bekliyor**, ötekiler kapandı. Sözleşme değişikliği istenmez.

| # | Kime | İstenen | Bugün | Biter sayılır | Aciliyet |
|---|---|---|---|---|---|
| 1 | altyapi, kimlik | Prova hesaplarını listeleyen, onaydan sonra silen komut. Verilen adres listesinden çalışır, önce yalnız listeler; silme `account.purge` yolundan geçer, böylece onay ve denetim kayıtlarının kuralı korunur | Yapıldı (kimlik, 26 Aralık 2026): `apps/worker-node/src/account/rehearsal-accounts.ts`, `ilk-kurulum.md` 7 | `rehearsal-accounts.test.ts` | Kapandı |
| 2 | altyapi ya da seo | `www.kazuist.com` isteğinin tek adımda kök alana yönlenmesi | Yapıldı (kimlik, 26 Aralık 2026): `apps/web/next.config.ts`, 308. `http://` ile ya da sonunda eğik çizgiyle gelen istek bir adım fazla atar. DNS kaydı açılmadı; Tarık'ın onayını bekler | `tests/security/http/www.spec.ts`; `dagitim.md` ve `dns-yedek.md` yazıldı | Kapandı |
| 3 | casuist | `ara/_sunucu/hiz.ts` `checkIpRate` anahtarı `server/auth/rate-limit.ts` `ipSubject` ile aynı kurala bağlansın; aydinlatma 2 tek kural anlatıyor | Ayrı anahtar kuruyor; `atif-agi/_sunucu/api.ts` de onu kullanıyor. Modüller kapalı | Birim testi | Ara ya da atıf ağı açılmadan önce |
| 4 | kimlik | Süresi dolan `sessions` satırlarını silen iş | Satır çıkışta ya da hesap silinince gidiyor; süre kararı bekliyor (envanter satır 3) | Test ve envanter satırı | Süre kararından sonra |
| 5 | kimlik | `expireEduVerifications` bir zamanlayıcıya bağlansın ya da kaldırılsın | Kaldırıldı (kimlik, 26 Aralık 2026): `/hesap/ogrenci` metninden "yılda bir yenilenir" de çıktı. Özet hakkı bir yılı kendisi denetler (`ara/_sunucu/ozet.ts`); öğrenci rolü kendiliğinden düşmez | `kimlik.test.ts` | Kapandı |
| 6 | kimlik | `GET /v1/me/export` KVKK başvurularını da içersin ya da `/hesap/verilerim` metni içermediğini söylesin | Yapıldı (kimlik, 26 Aralık 2026): `/hesap/verilerim` metni, dosyada KVKK başvurularının ve yalnız tarayıcıda duran çalışmaların olmadığını yazıyor. Dışa aktarma değişmedi | `hesap.spec.ts` | Kapandı |
| 7 | icerik ya da on-yuz | `packages/i18n/tr/kazu.json` `kural.neden` ("metni sizin yerinize yazmaz") ve `apps/web/public/llms.txt` satır 5 ("cümle, başlık ya da araştırma sorusu yazmaz"), `tanitim.neDegil` ile aynı hâle gelsin | Yapıldı (orkestra, 26 Aralık 2026) | Metin denetimi | Kapandı |
