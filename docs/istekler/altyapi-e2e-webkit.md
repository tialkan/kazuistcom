# altyapi: CI'da WebKit ile yapıştırma ve başlık testleri

Kimden: yazma (yazma/word-yapistirma). Kime: altyapi (`.github/workflows/ci.yml`) ve kalite-guvenlik (`tests/e2e`).

## İhtiyaç

`/kazu` yapıştırma yolu tarayıcı motoruna bağlıdır (pano olayı, HTML ayrıştırma, odak). `tests/e2e/playwright.config.ts` içinde
`webkit` projesi var; yalnız `kazu-yapistirma.spec.ts` ve `kazu-basliklar.spec.ts` koşar ve `KAZUIST_E2E_WEBKIT` doluysa açılır.
CI yalnız chromium kurduğu için bugün kapalıdır.

## Yapılacak

e2e işinde `playwright install --with-deps chromium webkit` ve o adımda `KAZUIST_E2E_WEBKIT=1`.

## Kabul

CI günlüğünde `[webkit]` satırları geçer. Gerçek Safari'nin yerine geçmez.
