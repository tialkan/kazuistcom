# İstek: "Beni hatırla" sonrası çerez tablosu ve CI satırı

Durum: **yapıldı** (25 Aralık 2026, orkestra; hukuki metinler taslak).

İsteyen: kimlik, 25 Aralık 2026 (yol haritası 1.6b, ADR-0044 madde 5).

## 1. hukuk-uyum: `content/hukuki/tr/cerezler.md` 1. bölüm

Kutu main'e girince `kazuist.session_token` satırı yanlış kalır ve `kazuist.dont_remember` tabloda yoktur. Koddaki davranış
(`apps/web/src/server/auth/remember-me.ts`, testi `beni-hatirla.test.ts`):

| Çerez | Bugünkü davranış |
|---|---|
| kazuist.session_token | Kutu boşsa tarayıcı kapanınca biter; sunucudaki oturum da bir gün sonra biter ve uzamaz. Kutu işaretliyse 30 gün; siteyi kullandıkça yenilenir. Kayıt formunda kutu yoktur, oturum tarayıcıyla biter. Çıkışta silinir |
| kazuist.dont_remember | Yalnız kutu boşken yazılır; oturumun kalıcı yapılmamasını sağlar. Tarayıcı kapanınca biter, çıkışta silinir |

- "Tarayıcıyı kapatıp açtığınızda da girişiniz sürer" cümlesi yalnız işaretli kutu için doğrudur.
- Tablonun altındaki "Üçü de" sözü dört çerez olur. `dont_remember` de HttpOnly, Secure ve SameSite=Lax'tır; yayında adı
  `__Secure-` ile başlar.
- Bazı tarayıcılar "kaldığım yerden devam et" ayarında oturum çerezlerini geri yükler. Bu durumda da oturum bir gün sonra
  sunucuda biter.

Bitti sayılır: tabloda dört çerez var, süreler yukarıdaki davranışla aynı.

## 2. orkestra: `.github/workflows/ci.yml`

"web edu_claims and kazu_documents ... against the real PostgreSQL" adımındaki `vitest run` listesine
`src/server/auth/__tests__/beni-hatirla.test.ts` eklensin. Dosya `KAZUIST_IT_DATABASE_URL` varken aynı durumları o sunucuda da
çalıştırır, her durum yeni adres kullanır. Eklenmezse CI'da yalnız PGlite ile koşar; gerçek PostgreSQL'i `hesap.spec.ts`
parola, kod ve passkey yollarında görür, Google ve Apple yollarını görmez.

Bitti sayılır: CI kaydında "remember me on postgres" başlığı görünür.
