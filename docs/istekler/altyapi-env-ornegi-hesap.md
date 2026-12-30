# İstek: `.env.example` içine `KAZUIST_HESAP` ve `KAZUIST_DIZIN` (mimar)

Durum: kapandı (30 Aralık 2026). İki satır `.env.example`, "Launch scope" başlığında.

İsteyen: altyapi, 30 Aralık 2026. Dayanak: ADR-0049 madde 2.

"Launch scope" başlığı altında, `KAZUIST_KAZU_HESAP` satırından önce şu satırlar eklensin:

```
# 1 opens accounts in production (ADR-0049). Empty or any other value answers 404 on sign in, account and payment pages
# and on every endpoint but health and version, and no database, Valkey or mail is used. Empty is open in development and
# test; 0 closes accounts there too. Read by apps/web/src/app/(kabuk)/_kabuk/yayin.ts.
KAZUIST_HESAP=
# 1 opens the site to search engines, and only in production on https://kazuist.com. Otherwise every page says noindex
# and the sitemap is empty. Read by apps/web/src/app/(seo)/_seo/ortam.ts.
KAZUIST_DIZIN=
```
