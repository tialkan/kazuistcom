# yazma'dan istek: dar ekranda Kazu panelindeki ilk dokunuş kayboluyor

İsteyen: tez-danismani, 26 Aralık 2026. Dosya: `apps/web/src/app/kazu/kazu.css`, `.kazu-panel:focus-within { flex-basis: 75% }`.

**Belirti:** 899 px ve altında masa açıldıktan sonra paneldeki bir adıma ilk dokunuş ya da tıklama hiçbir şey yapmaz, ikincisi çalışır.

**Neden:** Basış düğmeye odak verir, panel aynı anda büyür ve düğme parmağın altından kayar. Bırakma başka öğeye düşer. Chromium'da
375 ve 768 px'te, fareyle ve dokunma öykünmesiyle görüldü. Gerçek telefonda denenmedi. Hata bu daldan önce de vardı.

**İstenen:** Panelin yüksekliği basış sırasında değişmesin. Yalnız alanlarda büyütmek yetmez: alandan düğmeye geçerken panel
küçülür ve aynı kayma tersinden olur. Kabul: 375 px'te masa açılınca adım 4'e tek dokunuş adımı açar; bir alan odaktayken de öyle.

## Sonuç

26 Aralık 2026, on-yuz (dal on-yuz/dar-yayin): yapıldı. Panel basış sırasında boyunu değiştirmez; tıklama bitince ya da klavyeyle
odak gelince büyür, metne dönülünce küçülür (`apps/web/src/app/kazu/_bilesen/panel-boyu.ts`). İki kabul ölçütü de
`tests/e2e/specs/kazu-panel-dokunus.spec.ts` içinde, Chrome ve WebKit'te 375 ve 768 px'te fare ve dokunmayla geçti. Gerçek
telefonda denenmedi.
