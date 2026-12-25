# İstek: `/kazu` ve `/kazu/yol` LCP eşiğini geçmiyor

Kimden: kalite-guvenlik (dal kalite/kazu-kapisi, yol haritası 1.7). Kime: yazma (`/kazu`), tez-danismani (`/kazu/yol`), on-yuz
(`_kolaj/Kolaj.tsx`). Aciliyet: yayını durdurur; kapı artık bu yüzden kırmızıdır. Eşik gevşetilmedi.

## Ölçüm

25 Aralık 2026, CI (koşu 51777728151, PR #157), `infra/lighthouse/lighthouserc.json`, Lighthouse 12.6.1, mobil, simüle ağ,
sayfa başına 3 koşu. Yerelde aynı ayarla: `/kazu` 4686 ile 4769 ms (performans 0,83), `/kazu/yol` 3458 ile 3680 ms.

| Sayfa | LCP (ms) | Eşik | Performans | Eşik | CLS |
|---|---|---|---|---|---|
| `/kazu` | 4688, 4692, 4693 | 2500 | 0,77 ve 0,78 | 0,90 | 0 |
| `/kazu/yol` | 3531, 3536, 3531 | 2500 | 0,90 (tam sınırda) | 0,90 | 0 |

## Neden (Lighthouse raporundan)

- LCP ögesi iki sayfada da süs kolajıdır (`img.kolaj.kazu-kolaj`, `fetchpriority="low"`).
- `/kazu` süresinin yüzde 76'sı, `/kazu/yol` süresinin yüzde 68'i görselin istenmesini beklemektir ("Load Delay"). İki sayfa da
  sunucuda boş `<div class="kazu">` basar (`YazimMasasi.tsx`, `hazir`); başlık, metin ve görsel ancak betikler inip çalışınca
  gelir.
- `/kazu` girişte editörü de indirir: en büyük parça 140 KB, kullanılmayan betik tahmini 178 KB. Öğrenci henüz türünü seçiyor.

Kapı kırmızıyken CI'da üretim yığını ve yedekten dönme adımları atlanır (önceki adım düşünce koşmazlar). Düzeltme gecikirse
altyapi bu üç adımı kapıdan bağımsız koşturmalı.

## Öneri (denenmedi)

1. Giriş ekranının başlığı ve açıklaması sunucuda basılsın (1.8'de zaten var); kolaj da aynı HTML'de olsun.
2. Editör ve TipTap yalnız masa açılırken yüklensin (`next/dynamic` ya da `import()`).
3. Bunlardan sonra yeniden ölçülsün; süs görselinin önceliği en son konuşulur.

Öteki sayfalar: main'in 25 Aralık CI koşusunda (51769346360) listedeki yedi sayfanın hepsinde LCP 2,5 saniyenin üstündeydi
(2637 ile 4008 ms arası). Orada kural uyarı olarak kaldı, çünkü 1.7 yalnız `/kazu` içindir; `error` yapılması ayrı karardır.

## Sonuç

25 Aralık 2026, on-yuz, dal on-yuz/ilk-bes-dakika. Aynı ayar (`lighthouserc.json` değiştirilmeden), yerel üretim derlemesi, 3000
portu, 27 koşu; `lhci autorun` ve `check-complete.mjs` hatasız bitti. CI (PR #162, koşu 51789683429) aynı kapıyı geçti: `/kazu`
2111, 2365, 1959 ms; `/kazu/yol` 2259, 2262, 2349 ms. Tablodaki sayılar yereldir.

| Sayfa | LCP (ms) | Performans | Betik (KB, aktarılan) |
|---|---|---|---|
| `/kazu` | 2316, 2713, 1987 (ortanca 2316) | 0,96 ile 0,99 arası | 387'den 156'ya |
| `/kazu/yol` | 2318, 2318, 2317 | 0,98 | 252'den 152'ye |

Yapılan:

- Giriş ekranı sunucuda bütün basılır. Editör, panel, hesap ve yedek kodu ayrı dosyadadır; öğrenci forma yönelince iner
  (`_bilesen/masa-modulu.ts`). Yol haritası da kurulumdan ya da kayıtlı harita bulununca iner (`YolHaritasi.tsx`).
- Yazı tipleri ikiye bölündü: Türkçe metnin harfleri ve seyrek karakterler. Ön yüklenen iki dosya 65 KB'tan 41 KB'a indi.
- Kabuğun betiğinden sözlük çıktı; kolaj ve kabuk stilleri tek dosyada, `/kazu` stilleri tek dosyada.
- Telefonda (600 px ve altı) giriş ekranının kolajı gösterilmez ve inmez.

Pay azdır, bilinsin: LCP 150 ms'lik basamaklarla değişiyor (simüle ağda bir gidiş dönüş). İlk ekrandan önce inen 3 ile 5 KB
ya da bir dosya fazlası `/kazu`'yu 2470'e, ikisi 2620'ye çıkarıyor; ölçülen en kötü tek koşu 2713. Kalan süreyi değiştiremediğimiz
parça oluşturur: React ve Next.js çalışma zamanı yaklaşık 135 KB. Yalnız kabuktan oluşan sayfa bu çalışmadan önce 2700 ms
idi. Kapı yeniden kızarırsa seçenekler: `experimental.inlineCss` (denemede `/kazu` bir basamak düştü, stiller önbelleğe girmez),
hata sınırındaki yinelenen dosyanın teke inmesi, web bildiriminin (`manifest`) bu iki sayfada verilmemesi.
