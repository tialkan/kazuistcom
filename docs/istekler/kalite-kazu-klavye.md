# İstek: `/kazu` ve `/kazu/yol` klavyeyle kullanılırken bulunanlar

Kimden: kalite-guvenlik (dal kalite/kazu-kapisi, yol haritası 1.7). Kime: on-yuz (kabuk), yazma (masa), tez-danismani (panel,
yol); çoğu 1.8 paketinin işidir. Aciliyet: 1. ve 2. madde yayından önce (WCAG 2.2 AA). Uygulama kodu değiştirilmedi.

Klavye tuzağı bulunmadı: başla, yaz, dipnot ekle, editörden çık, Word indir akışı yalnız klavyeyle tamamlanıyor
(`tests/e2e/specs/kazu-klavye.spec.ts`, yeşil). Aşağıdakiler 25 Aralık 2026'da yerel üretim derlemesinde, Chrome ile ölçüldü.

## 1. Odak görünmeyen bağlantılarda dolaşıyor (yüksek; WCAG 2.4.11 AA)

`.kazu` sabit bir katmandır (`kazu.css:3`) ve ürün kabuğunu örter, ama kabuğun bağlantıları Tab sırasında kalır.

- `/kazu` ve `/kazu/yol`: Tab sırasındaki 28 bağlantının (üst menü 9, alt bilgi 19) hiçbir noktası görünmüyor. İlk 9 Tab
  basışında ekranda odak yoktur; Enter öğrenciyi görmediği bir sayfaya götürür.
- Sınayan test: `tests/e2e/specs/kazu-odak.spec.ts`, 375 ve 1440 px. **Kırmızıdır ve bilerek kırmızı bırakıldı.**
- Öneri: bu iki sayfada kabuğun üst ve alt bölümü `inert` olsun ya da hiç basılmasın. Sahip: on-yuz.

## 2. Telefonda dipnot listesi panelin altında kalıyor (yüksek; WCAG 2.4.11 AA)

375 px'te Kazu paneli açıkken editörden sonraki ilk Tab "Dipnotlar" listesindeki düğmeye gider; düğme bütünüyle panelin
altındadır. Aynı testin üçüncü durumu yakalar. Öneri: açık panel kadar kaydırma payı ya da 1.8'deki yeni panel yerleşimi.
Sahip: yazma.

## 3. Listeden Tab ile çıkmak metni değiştiriyor (orta)

İki maddelik listede imleç ikinci maddedeyken:

| Basış | Olan |
|---|---|
| Tab | Madde bir düzey içeri girer, odak editörde kalır |
| Tab | Odak panele geçer; madde içeride kalmıştır |
| Shift+Tab | Madde eski düzeyine döner |
| Shift+Tab | Madde listeden çıkar, düz paragraf olur |
| Shift+Tab | Odak editörden çıkar |

Word düğmesi editörden önce olduğu için oraya giden öğrenci listesini bozarak gider ve bunu söyleyen bir yazı yoktur. Tuzak
değildir, çünkü odak sonunda çıkar. Öneri: Alt+F10 ile araç çubuğuna geçiş ve bunu söyleyen bir ipucu
(`docs/uzmanlik/kalite-guvenlik.md`, "Klavye tuzağı"); Alt+F10 bugün bir şey yapmıyor. Sahip: yazma.

## 4. Odak iki yerde kayboluyor (orta; WCAG 2.4.3)

- "Yazmaya başla"dan sonra odak `body`'ye düşer; editöre 17 Tab gerekir. Öneri: odak editöre, ilk boş paragrafa gitsin.
- "Word olarak indir"den sonra düğme bir an kapandığı için odak yine `body`'ye düşer. Öneri: `disabled` yerine
  `aria-disabled`. Sahip: yazma.

## 5. Araç çubuğu ve radyo grupları APG kalıbında değil (orta; zaten 1.8'de)

- `role="toolbar"`: 10 ayrı Tab durağı var, kabul ölçütü 1. Editörden Word düğmesine 14 Shift+Tab gerekiyor.
- Çalışma türü `radiogroup`: her seçenek ayrı Tab durağı; Sağ ok ne odağı ne seçimi taşıyor.

Düzeltme gelince `kazu-klavye.spec.ts` içine Tab durağı 1 ve ok tuşu testi eklenir; bugün yazılmadı, bu yüzden CI bu maddeyi
yakalamaz.

## 6. Telefonda başlık alanı kullanılamıyor (orta; klavye dışı)

375 ve 320 px'te üst çubuktaki "Çalışmanın geçici başlığı" alanı 18 px genişliğe iniyor (768 px'te 369 px). Sahip: yazma.

## Sonuç

25 Aralık 2026, on-yuz, dal on-yuz/ilk-bes-dakika. Yerel üretim derlemesinde Chrome ile sınandı.

1. Düzeltildi. `/kazu` ve `/kazu/yol` açıkken kabuğun üstü, altı ve "İçeriğe atla" bağlantısı `display: none`
   (`kazu.css`, `body:has(> main > .kazu)`). `kazu-odak.spec.ts` yeşil.
2. Düzeltildi. Panel 900 px ve altında metnin üstünde değil altında durur. Klavye açılınca metne yer bırakıp kapanır.
3. Tab ve Shift+Tab listede eskisi gibi düzey değiştirir (Word alışkanlığı), ama artık söylenir: imleç listedeyken sayfanın
   altında bir satır çıkar. Esc'ten sonra basılan tek Tab metni değiştirmeden çıkar. Dokunmatik ekranda satır görünmez;
   ekran okuyucu onu editörün açıklaması olarak okur.
4. Düzeltildi. Masa açılınca odak ilk boş paragrafa, salt okunur sekmede sayfaya gider. Word düğmesi `aria-disabled` oldu.
   Yol haritası kurulunca odak "Şimdi" başlığına gider.
5. Düzeltildi. Araç çubuğu tek Tab durağıdır (ok tuşları, Home, End); Alt+F10 metinden çubuğa, Esc geri götürür. Tür seçimi
   tarayıcının kendi radyo grubudur.
6. Düzeltildi. 375 px'te başlık alanı en az 150 px, kayıt durumu altındadır.

Testlerde değişen: `kazu-klavye.spec.ts` içinde "odak editöre 60 basışta varır" yerine "odak kendiliğinden editördedir";
"Dipnot ekle"ye Shift+Tab yerine çubuk kalıbıyla (ok tuşları) gidilir; üç yeni test. `kazu-odak.spec.ts` düğmenin görünmesini
değil açılmasını bekler, çünkü form artık sunucudan kapalı gelir. Hiçbir sınır gevşetilmedi.
