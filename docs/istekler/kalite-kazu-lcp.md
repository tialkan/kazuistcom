# İstek: `/kazu` ve `/kazu/yol` LCP eşiğini geçmiyor

Kimden: kalite-guvenlik (dal kalite/kazu-kapisi, yol haritası 1.7). Kime: yazma (`/kazu`), tez-danismani (`/kazu/yol`), on-yuz
(`_kolaj/Kolaj.tsx`). Aciliyet: yayını durdurur; kapı artık bu yüzden kırmızıdır. Eşik gevşetilmedi.

## Ölçüm

25 Aralık 2026, yerel üretim derlemesi, CI ile aynı ayar (`infra/lighthouse/lighthouserc.json`, Lighthouse 12.6.1, mobil,
simüle ağ), sayfa başına 3 koşu. CI sunucusunda henüz ölçülmedi.

| Sayfa | LCP (ms) | Eşik | Performans | Eşik | CLS |
|---|---|---|---|---|---|
| `/kazu` | 4748, 4769, 4686 | 2500 | 0,83 | 0,90 | 0 |
| `/kazu/yol` | 3617, 3680, 3458 | 2500 | 0,90 ve üstü | 0,90 | 0 |

## Neden (Lighthouse raporundan)

- LCP ögesi iki sayfada da süs kolajıdır (`img.kolaj.kazu-kolaj`, `fetchpriority="low"`).
- `/kazu` süresinin yüzde 76'sı, `/kazu/yol` süresinin yüzde 68'i görselin istenmesini beklemektir ("Load Delay"). İki sayfa da
  sunucuda boş `<div class="kazu">` basar (`YazimMasasi.tsx`, `hazir`); başlık, metin ve görsel ancak betikler inip çalışınca
  gelir.
- `/kazu` girişte editörü de indirir: en büyük parça 140 KB, kullanılmayan betik tahmini 178 KB. Öğrenci henüz türünü seçiyor.

## Öneri (denenmedi)

1. Giriş ekranının başlığı ve açıklaması sunucuda basılsın (1.8'de zaten var); kolaj da aynı HTML'de olsun.
2. Editör ve TipTap yalnız masa açılırken yüklensin (`next/dynamic` ya da `import()`).
3. Bunlardan sonra yeniden ölçülsün; süs görselinin önceliği en son konuşulur.

Öteki sayfalar: main'in 25 Aralık CI koşusunda (51769346360) listedeki yedi sayfanın hepsinde LCP 2,5 saniyenin üstündeydi
(2637 ile 4008 ms arası). Orada kural uyarı olarak kaldı, çünkü 1.7 yalnız `/kazu` içindir; `error` yapılması ayrı karardır.

## Sonuç

(sahipleri dolduracak)
