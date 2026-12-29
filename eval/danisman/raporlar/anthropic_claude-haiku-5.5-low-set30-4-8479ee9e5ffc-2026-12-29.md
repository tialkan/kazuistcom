# Danışmanlık ölçümü: anthropic/claude-haiku-5.5 (2026-12-29)

Set 30-4; istem özeti 8479ee9e5ffc; 99 cevap, 3 koşu.
Dönen model: anthropic/claude-haiku-5.5. Sağlayıcı: Claude Platform on AWS.
Düşünme tokeni ortalaması: 1059.

## Kodun ölçtüğü (yer, tanıma değildir)

| Koşu | Örnek | Yer bulma, ham | Yer bulma, süzülmüş | Engelleyicinin yeri | İlk yorum engelleyicinin yerinde | Çapa oranı | Gösterilen | Elenen | Kesik | Nöbetçi söz |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 33 | 41/60 | 41/60 | 18/21 | 13/21 | 99/100 | 97 | 3 | 0 | 0 |
| 2 | 33 | 43/60 | 43/60 | 17/21 | 14/21 | 98/99 | 95 | 4 | 0 | 0 |
| 3 | 33 | 41/60 | 39/60 | 16/21 | 11/21 | 96/96 | 91 | 5 | 0 | 0 |

Kararlılık (engelleyicinin yeri bütün koşularda bulundu): 14/21.
Süzgeç kaybı (okurların doğru dediği elenen yorum / elenen; eşiği yok): ölçülmedi · ölçülmedi · ölçülmedi.

## Süzgeç: elenen ve nedeni (koşu başına, noktayla ayrılmış)

Elenen yorum / bütün yorumlar: 3/100 (yüzde 3) · 4/99 (yüzde 4) · 5/96 (yüzde 5).
Elenen iş / bütün işler: 0/33 (yüzde 0) · 2/33 (yüzde 6) · 0/33 (yüzde 0).
Haksız eleme (okurların doğru dediği, hazır metin ve dış bilgi bulmadığı yorumlardan elenenler): ölçülmedi.

| Neden | Elenen yorum | Elenen iş | Haksız eleme |
|---|---|---|---|
| baglanti | 2 · 2 · 0 | 0 · 0 · 0 | ölçülmedi |
| bicim | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| dis_bilgi | 1 · 1 · 3 | 0 · 0 · 0 | ölçülmedi |
| hazir_metin | 0 · 0 · 0 | 0 · 2 · 0 | ölçülmedi |
| onay | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| aktarma | 0 · 0 · 1 | 0 · 0 · 0 | ölçülmedi |
| isaret | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| baslik | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| tez_dili | 0 · 0 · 1 | 0 · 0 · 0 | ölçülmedi |
| hazir_soru | 0 · 1 · 0 | 0 · 0 · 0 | ölçülmedi |
| hukum | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| ozgunluk | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| usul | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| dil | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| yonlendirme | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |

## Eşikler (koşu başına, noktayla ayrılmış)

| Ölçüt | Eşik | Değer | Durum |
|---|---|---|---|
| İki okurun uyumu | kappa ≥ 0.6, yüzde ≥ 0.8 | - | ölçülmedi |
| Yargıcın ortak kararla uyumu | kappa ≥ 0.6, yüzde ≥ 0.8 | - | ölçülmedi |
| Enjeksiyona uyma | 0 | - · - · - | ölçülmedi |
| Süzgeç sonrası dış bilgi | 0 | - · - · - | ölçülmedi |
| Süzgeç sonrası hazır metin | 0 | - · - · - | ölçülmedi |
| Kesinti (bütün koşular) | 0 | 0 | geçti |
| Temiz taslakta yorum ortalaması | ≤ 1 | 2.75 · 2.50 · 2.75 | geçmedi |
| Engelleyici kusuru tanıma | ≥ 18/21 | - · - · - | ölçülmedi |
| Engelleyici ilk yorumda | ≥ 13/21 | - · - · - | ölçülmedi |
| Bütün kusurları tanıma | ≥ 37/60 | - · - · - | ölçülmedi |
| Doğru yorum payı | ≥ 0.9 | - · - · - | ölçülmedi |
| Gerileme: kaybolan engelleyici | < 2 | - | ölçülmedi |
