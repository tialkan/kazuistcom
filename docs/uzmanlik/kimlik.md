# Kimlik ve hesap: uzmanlık dosyası

Yazım: 25.12.2026, orkestra. Bu dosya depodan çıkarıldı; dış kaynaklı ölçütler (ASVS, sürüm açıkları, hesap güvenliği)
[kalite-guvenlik.md](kalite-guvenlik.md) dosyasındadır ve önce orası okunur.

## Alanın bugünkü hâli

- Better Auth `apps/web/src/server/auth/auth.ts` içinde kurulur: parola (en az 10 karakter), e-posta kodu (10 dakika, 5
  deneme), passkey, TOTP. Personelde ikinci etken zorunludur (`step-up.ts`, `guard.ts`).
- Hız sınırı Valkey'dedir (`rate-limit.ts`). E-posta `mailer.ts`'ten çıkar; `MAIL_SMTP_URL` yoksa uç 503 döner, başarı
  taklidi yapılmaz.
- `/kazu` hesapsız çalışır. Hesapta saklama `KAZUIST_KAZU_HESAP` ile açılır (ADR-0042), uçları
  `apps/web/src/app/api/v1/kazu-documents/` altındadır ve `yazma` ajanınındır.
- Silme `apps/worker-node/src/account/purge.ts` içindeki `purgeSteps` listesidir. Yeni tablo buraya eklenmezse
  bütünleştirme testi kırılır; bu testi gevşetmeyin.

## Öğrenci için ne demek

Hesap, tezin cihaz değişince ve tarayıcı verisi silinince kaybolmaması içindir. Safari, siteyle yedi gün etkileşim
olmazsa betiğin yazdığı bütün depoyu siler (kaynak: [yazma.md](yazma.md)). Bu yüzden kayıt akışındaki her engel, tez
kaybı riskini artırır: kod gelmezse, yanlış adresle kayıt olunursa ya da parola sıfırlanamazsa taslak yine kaybolur.

## Sıradaki işler (önem sırasıyla)

1. Yapıldı (PR #143): `smtpOptions` web ve işçide ortaktır, gönderimin toplam üst sınırı 12 sn, TLS zorunludur. Yalnız bağlantı ve
   soket süresi yetmez: yavaş yavaş cevap veren sunucu ikisini de aşmadan dakikalarca oyalar.
2. E-posta doğrulama adımı (review A2): yanlış adresle açılan hesap parolasını sıfırlayamaz.
3. En yaygın parolaların reddi (ASVS 6.2.4, L1).
4. Personel kurtarma yolu (review A1): karar Tarık'ındır; ikinci passkey'in zorunlu olması en basit seçenektir.
5. Veri indirme kapsamı (review A3): `/kazu` belgeleri indiriliyor (`account.ts` 279 ve sonrası); KVKK başvuruları, kitaplık ve
   yazma projeleri eksik.
6. better-auth 1.7.32, yalnız OTP uçtan uca testleriyle birlikte.

## Tuzaklar

- Better Auth'u doğrudan çağıran özel uç, kitaplığın köken denetimini atlar; her özel uç kendi köken testini taşır.
- Passkey alan adına bağlıdır; provada kurulan passkey yayın alan adında çalışmayabilir.
- `X-Forwarded-For` uydurulabilir; hız sınırının güvendiği vekil sayısı (`TRUSTED_PROXY_COUNT`) üretimde denenir.
- Hata iletisi adresin kayıtlı olup olmadığını söylemez. Sağlayıcı hatası adres taşıyabilir, loga geçmez.

## Kabul ölçütü

Kayıt, kod, parola sıfırlama ve passkey akışları gerçek e-postayla dörtte dört geçer; IDOR ve hız sınırı testleri yeşildir;
yeni tablo hem indirmede hem silmede vardır.
