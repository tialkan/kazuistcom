# İstek: `/ara`, `/yazma` ve `/tespit` gizlenirse öteki sahiplerin yapacakları

Kimden: on-yuz (dal on-yuz/ilk-bes-dakika, yol haritası 1.8). Kime: mimar, altyapi, seo, icerik, casuist, yazma, atif-agi.
Aciliyet: yalnız bu sayfalardan biri gizli açılacaksa, yayından önce. Öntanım değişmedi: üçü de açık.

## Nasıl gizlenir

`KAZUIST_MODULLER=-ara,-yazma,-tespit` (istenen adlar, başında eksi). Yalnız üretimde etkilidir; yeni ortam değişkeni yok.
Gizli sayfa ve altı 404 verir; üst menüde, alt bilgide, ana sayfada, 404 sayfasında ve site haritasında bağlantısı kalmaz
(`apps/web/src/app/(kabuk)/_kabuk/yayin.ts`). API uçları açık kalır (ADR-0038, 8. madde).

Tanınmayan ad sessizce yok sayılır. Değişkeni verdikten sonra her adres `curl -I` ile denenmeli ve 404 görülmelidir.

## Kalan bağlantılar

Gizli bir sayfaya şu yerlerden bağlantı sürer. `/rehberler` satırları yerel üretim sunucusunda üçü gizliyken görüldü; ötekiler
kod aramasıyla bulundu, tek tek açılıp denenmedi.

| Sahip | Yer | Gizlenince olan |
|---|---|---|
| icerik | `rehberler/_bilesen/Ortak.tsx` ve `kontrol-listesi/page.tsx` | `/tespit` ve kural bağlantıları 404'e gider |
| icerik | `rehberler/_bilesen/AdimListesi.tsx`, `_alan/sema.ts` bağlantıları | `/ara`, `/yazma`, `/tespit` 404'e gider |
| casuist | `kaydettiklerim/page.tsx` boş durum düğmesi | `/ara` 404; `/ara` gizliyken sayfanın kendisi de boş kalır |
| yazma | `yazma/page.tsx` tespit kartı, `tespit/page.tsx` `/yazma` bağlantısı | yalnız biri gizliyse 404 |
| yazma | `kalemcik/_bilesen/Kalemcik.tsx` | Kalemcik açılırsa `/tespit` 404 |
| atif-agi | `atif-agi/_bilesen/DetayPaneli.tsx` | Atıf ağı açılırsa `/ara` 404 |
| altyapi | `apps/worker-node/src/notify/dispatch.ts`, `teslim_hatirlatmasi` | e-postadaki bağlantı `/yazma` 404; `/kazu/yol` önerilir |
| seo | `apps/web/public/llms.txt`, 10, 12 ve 13. satırlar | durağan dosya; satırlar elle çıkarılır |

Sayfa içinde `modulGorunur('ara')` ile koşullanabilir; `Kabuk.tsx` örnektir.

## Öteki istekler

- mimar: `.env.example` içindeki `KAZUIST_MODULLER` açıklamasına eksi imi; ADR-0038'e aynı notun eklenmesi.
- altyapi: `docs/runbook/ilk-kurulum.md` 38 ve 241. satırlar; `curl` denetimi adımı. İki compose dosyası değişkeni zaten geçirir.
- seo: `/kazu` ve `/kazu/yol` `noindex` olduğu için site haritasında değildir (`(seo)/_seo/adresler.ts`,
  `siteHaritasiDisiModuller`). `noindex` 2.6'da kalkınca oradan çıkarılmalıdır.

## Sonuç

26 Aralık 2026, on-yuz (dal on-yuz/dar-yayin, ADR-0047): tablodaki bütün bağlantılar kapatıldı, `llms.txt` yeniden yazıldı,
hatırlatma e-postaları `/kazu/yol`'a gider, `.env.example`, ADR-0038 notu ve runbook satırları yazıldı. `kaydettiklerim` de
kapatılabilir oldu ve kapalı modülün API uçları artık 404 verir. İstisna: `kalemcik` ve `atif-agi` sayfalarının içindeki
bağlantılar duruyor; ikisi de kapalı olduğundan görünmez, o modül açılırken bakılmalıdır. Denetim:
`tests/e2e/specs/dar-yayin.spec.ts`, CI'da dar değerle koşar.
