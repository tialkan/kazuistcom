# İstek: sağlık denetimi e-postada gönderimle aynı kuralı kullansın

- Durum: **yapıldı** (#147, orkestra); testler `apps/web/test/health-deps.test.ts` içinde.
- İsteyen: kimlik. Dal: `kimlik/hesap-saglamligi`. Tarih: 25 Aralık 2026.
- Kime: altyapi (`apps/web/src/server/deps.ts`, `.env.example`, `docs/runbook/ilk-kurulum.md`).

## Sorun

Kod gönderen `apps/web/src/server/auth/mailer.ts` artık `localhost` dışında şifresiz bağlantıyı reddeder. Sağlık
denetimindeki `mailTransport` ise bağlantıyı nodemailer'ın varsayılanıyla kurar. STARTTLS sunmayan bir sağlayıcıda
`/api/health` "ok" derken hiçbir kod gitmez; ayrıca denetim, parolayı o sunucuya şifresiz yollar.

## İstenen

1. `mailTransport` seçenekleri `smtpOptions(url, { connectMs: 5000, idleMs: 5000 })` ile kurulsun (aynı dosyadan dışa
   açık). Test: STARTTLS sunmayan sunucuda denetim başarısız olur (`eposta-gonderimi.test.ts` içindeki sahte sunucu).
2. `.env.example` ve runbook'ta `MAIL_SMTP_URL` satırına eklensin: 465 ya da `smtps://` doğrudan TLS, diğer portlarda
   STARTTLS zorunlu, sorgu parametreleri (`?requireTLS=...`, `?tls...`) yok sayılır, sertifika geçerli olmalıdır.

Provada sağlayıcı seçilmeden önce 1. madde bitmelidir; yoksa sağlık yeşilken kayıt kodu gitmeyebilir.
