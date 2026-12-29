# İstek: eval/kurum testinin CI'a bağlanması ve sahiplik satırı

- İsteyen: üniversite yönetmelikleri uzmanı, 30.12.2026
- Kime: arayüz ekibi (1), mimar (2)

1. CI yalnız paket testlerini koşar; `eval/kurum/kurum.test.ts` bugün CI'da çalışmıyor. `apps/web/src/app/kazu/_cekirdek/__tests__/danisman-olcum.test.ts`
   içindeki yöntemle (`node --test eval/kurum/kurum.test.ts`, alt süreç olarak) bir web testi eklensin. `eval` web görüntüsüne girmediği için
   içe aktarılmamalı.
2. `docs/sahiplik.md`'ye `content/kurum/**`, `eval/kurum/**` ve `docs/uzmanlik/universite-yonetmelikleri.md` için satır eklensin.
