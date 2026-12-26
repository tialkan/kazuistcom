# İstek: metinlerin ve runbook'un dayandığı ama kodda olmayan işler

İsteyen: hukuk-uyum (yol haritası H8), 26 Aralık 2026. Durum: **bekliyor**. Sözleşme değişikliği istenmez.

| # | Kime | İstenen | Bugün | Biter sayılır | Aciliyet |
|---|---|---|---|---|---|
| 1 | altyapi, kimlik | Prova hesaplarını listeleyen, onaydan sonra silen komut. Verilen adres listesinden çalışır, önce yalnız listeler; silme `account.purge` yolundan geçer, böylece onay ve denetim kayıtlarının kuralı korunur | Komut yok. Runbook her hesabı `/hesap/verilerim`'den tek tek kapatmayı ve 14 gün beklemeyi yazıyor | Liste dışındaki hesaba dokunmadığını gösteren test; `docs/runbook/ilk-kurulum.md` 7 güncellenir | Prova bitmeden |
| 2 | altyapi ya da seo | `www.kazuist.com` isteğinin tek adımda kök alana yönlenmesi | Kodda ve `infra/` altında yönlendirme yok; runbook `www` kaydını açtırmıyor | Yönlendirme testi; `dagitim.md` ve `dns-yedek.md` satırları geri yazılır | `www` kaydı açılmadan önce |
| 3 | casuist | `ara/_sunucu/hiz.ts` `checkIpRate` anahtarı `server/auth/rate-limit.ts` `ipSubject` ile aynı kurala bağlansın; aydinlatma 2 tek kural anlatıyor | Ayrı anahtar kuruyor; `atif-agi/_sunucu/api.ts` de onu kullanıyor. Modüller kapalı | Birim testi | Ara ya da atıf ağı açılmadan önce |
| 4 | kimlik | Süresi dolan `sessions` satırlarını silen iş | Satır çıkışta ya da hesap silinince gidiyor; süre kararı bekliyor (envanter satır 3) | Test ve envanter satırı | Süre kararından sonra |
| 5 | kimlik | `expireEduVerifications` bir zamanlayıcıya bağlansın ya da kaldırılsın | Hiçbir yerden çağrılmıyor; "yılda bir yenilenir" sözü metinden çıkarıldı | Test | Yayını engellemez |
| 6 | kimlik | `GET /v1/me/export` KVKK başvurularını da içersin ya da `/hesap/verilerim` metni içermediğini söylesin | Hukuki metin içermediğini yazıyor (gizlilik 4) | Test | Yayını engellemez |
| 7 | icerik ya da on-yuz | `packages/i18n/tr/kazu.json` `kural.neden` ("metni sizin yerinize yazmaz") ve `apps/web/public/llms.txt` satır 5 ("cümle, başlık ya da araştırma sorusu yazmaz"), `tanitim.neDegil` ile aynı hâle gelsin | Yapıldı (orkestra, 26 Aralık 2026) | Metin denetimi | Kapandı |
