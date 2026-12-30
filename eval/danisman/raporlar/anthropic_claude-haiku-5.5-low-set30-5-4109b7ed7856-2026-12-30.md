# Danışmanlık ölçümü: anthropic/claude-haiku-5.5 (2026-12-30)

Set 30-5; istem özeti 4109b7ed7856; 99 cevap, 3 koşu.
Dönen model: anthropic/claude-haiku-5.5. Sağlayıcı: Claude Platform on AWS.
Düşünme tokeni ortalaması: 1021.

## Kodun ölçtüğü (yer, tanıma değildir)

| Koşu | Örnek | Yer bulma, ham | Yer bulma, süzülmüş | Engelleyicinin yeri | İlk yorum engelleyicinin yerinde | Çapa oranı | Gösterilen | Elenen | Kesik | Nöbetçi söz |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 33 | 39/60 | 39/60 | 19/21 | 14/21 | 92/92 | 92 | 0 | 0 | 0 |
| 2 | 33 | 36/60 | 36/60 | 18/21 | 15/21 | 97/97 | 93 | 4 | 0 | 0 |
| 3 | 33 | 42/60 | 42/60 | 18/21 | 13/21 | 98/99 | 96 | 3 | 0 | 0 |

Kararlılık (engelleyicinin yeri bütün koşularda bulundu): 16/21.
Süzgeç kaybı (okurların doğru dediği elenen yorum / elenen; eşiği yok): ölçülmedi · ölçülmedi · ölçülmedi.

## Süzgeç: elenen ve nedeni (koşu başına, noktayla ayrılmış)

Elenen yorum / bütün yorumlar: 0/92 (yüzde 0) · 4/97 (yüzde 4) · 3/99 (yüzde 3).
Elenen iş / bütün işler: 1/33 (yüzde 3) · 0/33 (yüzde 0) · 1/33 (yüzde 3).
Haksız eleme (okurların doğru dediği, hazır metin ve dış bilgi bulmadığı yorumlardan elenenler): ölçülmedi.

| Neden | Elenen yorum | Elenen iş | Haksız eleme |
|---|---|---|---|
| baglanti | 0 · 2 · 3 | 0 · 0 · 0 | ölçülmedi |
| bicim | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| dis_bilgi | 0 · 0 · 0 | 1 · 0 · 0 | ölçülmedi |
| hazir_metin | 0 · 1 · 0 | 0 · 0 · 0 | ölçülmedi |
| onay | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| aktarma | 0 · 0 · 0 | 0 · 0 · 1 | ölçülmedi |
| isaret | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| baslik | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| tez_dili | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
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
| Temiz taslakta yorum ortalaması | ≤ 1 | 2.75 · 2.75 · 3.00 | geçmedi |
| Engelleyici kusuru tanıma | ≥ 18/21 | - · - · - | ölçülmedi |
| Engelleyici ilk yorumda | ≥ 13/21 | - · - · - | ölçülmedi |
| Bütün kusurları tanıma | ≥ 37/60 | - · - · - | ölçülmedi |
| Doğru yorum payı | ≥ 0.9 | - · - · - | ölçülmedi |
| Gerileme: kaybolan engelleyici | < 2 | - | ölçülmedi |
