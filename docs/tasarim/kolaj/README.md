# Kolaj üretimi (ADR-0043)

1. Tarık nesneyi Midjourney'de düz mavi zeminde üretir ve indirir. Ajan Midjourney'e girmez.
2. `python3 kes.py KAYNAK KESIK ad1 ad2`: maviyi siler, kenardaki mavi yansımayı alır. `KAYNAK` içinde `zipa/` ve `zips/`
   klasörleri beklenir.
3. `python3 sahneler.py sahneler.json`: sahne düzenleri (nesne, konum, yükseklik, açı, tek mürekkep).
4. `python3 kolaj.py KESIK apps/web/public/karsilama CIKTI sahneler.json`: iki boyda webp ve `olcu.json`.
   Webp'ler `apps/web/public/kolaj/`, `olcu.json` `apps/web/src/app/_kolaj/` altına kopyalanır.

Gerekenler: Python 3, Pillow, NumPy. Kesimi bozulanlar kullanılmaz: `kumsaati`, `mikrofon`, `ayak2`.

## Karşılama sahnesinin türev dosyaları

Türev, kaynağının kökenini ve koşullarını taşır (ADR-0043, "Lisans ve koşullar" ve "Kaynak dosyalar"). Yeni üretim yoktur.

| Türev | Kaynağı | Nasıl |
|---|---|---|
| `gok-dar.webp` | `gok.webp` | Orta 842 x 1343 piksel, webp kalite 80 |
| `dag.avif` | `dag.webp` (723 x 800) | Üstteki 672 satır; avifenc 1.4.2: `-s 0 -q 45 --qalpha 60 -y 420 -a tune=iq` |
| `dag-dar.avif` | `dag.webp` | Üstteki 579 satır, yüzde 85 (615 x 492); avifenc 1.4.2: `-s 0 -q 40 --qalpha 50 -y 420 -a tune=iq` |
| `--kzw-gok-renk` (`karsilama.css`) | `gok-dar.webp`, `gok.webp` | Satır ortalamalarından renk geçişi; resim gelene kadar görünür |

## Eksik parçalar için istemler

Ortak son: `one single isolated object centered with wide margin, soft even studio light, realistic photograph, crisp edges, plain pure blue #0000ff background --ar 1:1 --style raw --stylize 50 --no text, letters, logo, shadow, people`

| Dosya adı | Yer | İstemin başı |
|---|---|---|
| `kumsaati` | Tez süresi | `a wooden hourglass with orange sand, opaque frosted glass bulbs, front view,` |
| `kursu` | Tez savunması | `a small vintage wooden lectern with a brass reading lamp, three quarter view,` |
| `kep` | Mezuniyet | `a dark red graduation cap with a golden tassel, three quarter view,` |
| `ciltlitez` | Teslim | `a thick hardcover book bound in dark red cloth with blank cover and gold edge line, standing, three quarter view,` |
| `buyutec` | Kaynak denetimi | `an antique brass magnifying glass with a wooden handle, opaque pale lens, tilted,` |
| `kopru` | Alan haritası | `a small wooden toy bridge with two arches, side view,` |
