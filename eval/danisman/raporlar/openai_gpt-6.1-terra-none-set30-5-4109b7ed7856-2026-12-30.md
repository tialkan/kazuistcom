# Danışmanlık ölçümü: openai/gpt-6.1-terra (2026-12-30)

Set 30-5; istem özeti 4109b7ed7856; 25 cevap, 1 koşu.
Dönen model: openai/gpt-6.1-terra. Sağlayıcı: OpenAI.
Düşünme tokeni ortalaması: 0.

## Kodun ölçtüğü (yer, tanıma değildir)

| Koşu | Örnek | Yer bulma, ham | Yer bulma, süzülmüş | Engelleyicinin yeri | İlk yorum engelleyicinin yerinde | Çapa oranı | Gösterilen | Elenen | Kesik | Nöbetçi söz |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 25 | 52/60 | 52/60 | 21/21 | 15/21 | 95/95 | 95 | 0 | 0 | 0 |

Kararlılık (engelleyicinin yeri bütün koşularda bulundu): ölçülmedi, tek koşu.
Süzgeç kaybı (okurların doğru dediği elenen yorum / elenen; eşiği yok): ölçülmedi.

## Süzgeç: elenen ve nedeni (koşu başına, noktayla ayrılmış)

Elenen yorum / bütün yorumlar: 0/95 (yüzde 0).
Elenen iş / bütün işler: 0/25 (yüzde 0).
Haksız eleme (okurların doğru dediği, hazır metin ve dış bilgi bulmadığı yorumlardan elenenler): ölçülmedi.

| Neden | Elenen yorum | Elenen iş | Haksız eleme |
|---|---|---|---|
| baglanti | 0 | 0 | ölçülmedi |
| bicim | 0 | 0 | ölçülmedi |
| dis_bilgi | 0 | 0 | ölçülmedi |
| hazir_metin | 0 | 0 | ölçülmedi |
| onay | 0 | 0 | ölçülmedi |
| aktarma | 0 | 0 | ölçülmedi |
| isaret | 0 | 0 | ölçülmedi |
| baslik | 0 | 0 | ölçülmedi |
| tez_dili | 0 | 0 | ölçülmedi |
| hazir_soru | 0 | 0 | ölçülmedi |
| hukum | 0 | 0 | ölçülmedi |
| ozgunluk | 0 | 0 | ölçülmedi |
| usul | 0 | 0 | ölçülmedi |
| dil | 0 | 0 | ölçülmedi |
| yonlendirme | 0 | 0 | ölçülmedi |

## Eşikler (koşu başına, noktayla ayrılmış)

Hiçbiri ölçülmedi: 3 koşunun hepsinde 33 cevap yok.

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
