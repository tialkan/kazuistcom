# altyapi: CI'da WebKit ile yapıştırma ve başlık testleri

Durum: kapandı (30 Aralık 2026). Ayrı iş akışı `.github/workflows/webkit.yml`: hesapsız üretim derlemesi, veri tabanı yok; zorunlu dört işe
ve `publish`'e bağlı değildir. GitHub'da üç koşu 5 ile 7 dakika sürdü (2 işçi); son koşuda 134 test geçti.

Kalite-guvenlik'e kalan iki not:

- `kazu-masa-yenileme.spec.ts`, "nothing jumps on the start screen": WebKit `interactive-widget` anahtarını tanımadığını konsola hata olarak
  yazar, sayfada sorun yoktur. Test bu iletiyi saymazsa iş akışındaki dışarıda bırakma kalkar.
- `kazu-kurum.spec.ts`, "students parted at hacettepe" (1440 px): GitHub'daki ilk iki koşudan birinde bir alıntı kapalı kaldı. Nedeni bulunamadı; yerelde
  WebKit'te yük altında 140 tıklamanın hiçbiri kaybolmadı; aynı testin 60 yinelemesi de geçti. İş akışı bir kez yeniden dener ve bunu günlükte "flaky" yazar.

Kimden: yazma (yazma/word-yapistirma). Kime: altyapi (`.github/workflows/ci.yml`) ve kalite-guvenlik (`tests/e2e`).

## İhtiyaç

`/kazu` yapıştırma yolu tarayıcı motoruna bağlıdır (pano olayı, HTML ayrıştırma, odak). `tests/e2e/playwright.config.ts` içinde
`webkit` projesi var; yalnız `kazu-yapistirma.spec.ts` ve `kazu-basliklar.spec.ts` koşar ve `KAZUIST_E2E_WEBKIT` doluysa açılır.
CI yalnız chromium kurduğu için bugün kapalıdır.

## Yapılacak

e2e işinde `playwright install --with-deps chromium webkit` ve o adımda `KAZUIST_E2E_WEBKIT=1`.

## Kabul

CI günlüğünde `[webkit]` satırları geçer. Gerçek Safari'nin yerine geçmez.
