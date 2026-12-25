# ADR-0047: Dar yayın

- Tarih: 2026-12-26
- Karar kodu: yok
- Kaynak: `docs/yol-haritasi.md` "Son sıra", H5; uzman heyeti bulguları (öğrenci B5, B8, B9; denetçi B8, B15)
- Durum: Kabul edildi (orkestra kararı, 26 Aralık 2026)
- İlgili kararlar: ADR-0038 madde 8 (ilk yayın için değişir), ADR-0033 madde 5, ADR-0041 (merkez `/kazu`)

## Bağlam

ADR-0038 ilk yayının çekirdeğine Ara, Kaydettiklerim, Yazma, Rehberler ve `/tespit`'i koymuştu. O günden sonra ürünün
merkezi `/kazu` oldu (ADR-0041) ve ilk yayının küçük yığını hukuk derlemi ile worker-py olmadan kuruldu. Bu yığında Ara
hiçbir sonuç bulmaz, belge denetimi çalışmaz, Kaydettiklerim'e konacak bir şey olmaz. İlk gelen öğrenci boş bir arama
kutusu görür ve ürünü bir hukuk arama motoru sanır.

## Karar

1. İlk yayında açık olan modüller `/kazu`, `/kazu/yol` ve Rehberler'dir. Ara, Yazma, `/tespit` ve Kaydettiklerim kapalıdır.
   Pratik, Kalemcik ve Atıf ağı ADR-0038'deki gibi kapalı kalır.
2. Değer `infra/docker-compose.launch.yml` içinde yazılıdır: `KAZUIST_MODULLER=-ara,-yazma,-tespit,-kaydettiklerim`.
   Panelde boş bırakmak da bu değeri verir. Kodun öntanımı değişmez (dördü açık), çünkü tam yığın onlarla kurulur.
3. Kapalı modül hem sayfada hem API ucunda 404 verir; bayrak aynıdır ve istek anında okunur
   (`apps/web/src/app/(kabuk)/_kabuk/yayin.ts` ve `modul-ucu.ts`). ADR-0038'in "uçlar açık kalır" cümlesi bununla biter,
   ertelenen üç modül için de.
4. Hesabın o modülde önceden sakladığını okuması, indirmesi ve silmesi kapanmaz: `library` ve `writing-projects`
   okuma ve silme, `library/export`, `templates/rules/{id}` okuma ve silme. Kaldırma talebi, KVKK başvurusu ve hesap uçları
   hiçbir modüle bağlı değildir.
5. Kapalı bir sayfaya bağlantı verilmez: gezinme, alt bilgi, rehberler, site haritası, `llms.txt`, hesap sayfaları ve
   hatırlatma e-postaları. Bağlantısı kapanan cümle de gösterilmez.

## Sonuçlar

- Yeni bir `/v1` ucu ya bir modüle bağlanır ya da açık listesine yazılır; yoksa `uclar.test.ts` kırmızı olur.
- `tests/e2e/specs/dar-yayin.spec.ts` bütün açık sayfaları dolaşır; CI onu compose dosyasındaki değerle açılan ikinci bir
  sunucuda koşar.
- `/v1/me/export` dosyasında Kaydettiklerim ve yazım projeleri bugün yoktur; sayfaları kapalıyken hesap sahibi onları yalnız
  uçtan alabilir. İstek: `docs/istekler/on-yuz-hesap-verisi-indirme.md`.
- Ortak amaç cümlesi (alt bilgi, paylaşım kartı, manifest) hukuk kaynağı aramayı söylüyordu; artık açık olan ürünü
  anlatır. plan.md 12, madde 1'deki cümle orkestranındır ve bu ADR ile çelişir; güncellenmesi gerekir.
- Geri dönüş: değişkeni değiştirip yeniden dağıtmak; imaj değişmez. Açılan modülün `llms.txt` satırı elle eklenir.
