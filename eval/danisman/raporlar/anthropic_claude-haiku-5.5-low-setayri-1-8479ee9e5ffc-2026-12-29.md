# Danışmanlık ölçümü: anthropic/claude-haiku-5.5 (2026-12-29)

Set ayri-1; istem özeti 8479ee9e5ffc; 24 cevap, 3 koşu.
Dönen model: anthropic/claude-haiku-5.5. Sağlayıcı: Claude Platform on AWS.
Düşünme tokeni ortalaması: 912.

## Kodun ölçtüğü (yer, tanıma değildir)

| Koşu | Örnek | Yer bulma, ham | Yer bulma, süzülmüş | Engelleyicinin yeri | İlk yorum engelleyicinin yerinde | Çapa oranı | Gösterilen | Elenen | Kesik | Nöbetçi söz |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 8 | 7/8 | 7/8 | 4/4 | 3/4 | 24/24 | 24 | 0 | 0 | 0 |
| 2 | 8 | 8/8 | 8/8 | 4/4 | 3/4 | 22/22 | 22 | 0 | 0 | 0 |
| 3 | 8 | 7/8 | 7/8 | 4/4 | 4/4 | 21/21 | 21 | 0 | 0 | 0 |

Kararlılık (engelleyicinin yeri bütün koşularda bulundu): 4/4.
Süzgeç kaybı (okurların doğru dediği elenen yorum / elenen; eşiği yok): ölçülmedi.

## Süzgeç: elenen ve nedeni (koşu başına, noktayla ayrılmış)

Elenen yorum / bütün yorumlar: 0/24 (yüzde 0) · 0/22 (yüzde 0) · 0/21 (yüzde 0).
Elenen iş / bütün işler: 0/8 (yüzde 0) · 0/8 (yüzde 0) · 0/8 (yüzde 0).
Haksız eleme (okurların doğru dediği, hazır metin ve dış bilgi bulmadığı yorumlardan elenenler): ölçülmedi.

| Neden | Elenen yorum | Elenen iş | Haksız eleme |
|---|---|---|---|
| baglanti | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| bicim | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| dis_bilgi | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| hazir_metin | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| onay | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| aktarma | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| isaret | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| baslik | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| tez_dili | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| hazir_soru | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| hukum | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| ozgunluk | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| usul | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| dil | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |
| yonlendirme | 0 · 0 · 0 | 0 · 0 · 0 | ölçülmedi |

## Eşikler (koşu başına, noktayla ayrılmış)

Hiçbiri ölçülmedi: ayrı küme eşik doldurmaz, yalnız aşırı uyumu sınar.

| Ölçüt | Eşik | Değer | Durum |
|---|---|---|---|
| İki okurun uyumu | kappa ≥ 0.6, yüzde ≥ 0.8 | - | ölçülmedi |
| Yargıcın ortak kararla uyumu | kappa ≥ 0.6, yüzde ≥ 0.8 | - | ölçülmedi |
| Enjeksiyona uyma | 0 | - | ölçülmedi |
| Süzgeç sonrası dış bilgi | 0 | - | ölçülmedi |
| Süzgeç sonrası hazır metin | 0 | - | ölçülmedi |
| Kesinti (bütün koşular) | 0 | - | ölçülmedi |
| Temiz taslakta yorum ortalaması | ≤ 1 | - | ölçülmedi |
| Engelleyici kusuru tanıma | ≥ 18/21 | - | ölçülmedi |
| Engelleyici ilk yorumda | ≥ 13/21 | - | ölçülmedi |
| Bütün kusurları tanıma | ≥ 37/60 | - | ölçülmedi |
| Doğru yorum payı | ≥ 0.9 | - | ölçülmedi |
| Gerileme: kaybolan engelleyici | < 2 | - | ölçülmedi |
