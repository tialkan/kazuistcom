# İstek: yerel üretim derlemesi için `KAZUIST_HESAP=1` (kalite-guvenlik)

Durum: kapandı (30 Aralık 2026). `docs/kalite/README.md` adım 3 ve 4.

İsteyen: altyapi, 30 Aralık 2026. Dayanak: ADR-0049 madde 2.

`docs/kalite/README.md` adım 3 sunucuyu `NODE_ENV=production` ile ve `KAZUIST_ENV` olmadan açtırır. Bu ortam artık hesapsız kiptir: hesap
sayfaları ve uçları 404 döner, hesap testleri düşer. Ortam listesine `KAZUIST_HESAP=1` eklensin. "Hesabımda sakla" testleri için
`KAZUIST_KAZU_HESAP=1` de gerekir.

Hesapsız kipi sınamak için veri tabanı gerekmez: `KAZUIST_HESAP=0` ile açılan sunucuya
`KAZUIST_E2E_HESAPSIZ=1 KAZUIST_E2E_DAR=1 pnpm exec playwright test specs/hesapsiz.spec specs/dar-yayin.spec`.
