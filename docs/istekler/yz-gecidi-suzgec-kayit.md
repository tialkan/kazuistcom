# İstek: süzgeç ve kullanım kaydı değişince eskiyen cümleler

Durum: hukuk-uyum bölümü **işlendi** (26 Aralık 2026, H8).

1. İsteyen: yz-gecidi, dal `yz-gecidi/suzgec`, 26 Aralık 2026.
2. Gerekçe: Kazu'nun süzgeci ve kullanım kaydı değişti. Aşağıdaki cümleler bu dalla birlikte eksik ya da yanlış kalıyor.
   Dal bu dosyalara dokunmadı.
3. Sözleşme: `packages/contracts` ve `packages/db` değişmez.
4. Geriye uyumluluk: eski kullanım kayıtları açılır; yeni alan (`durum`) isteğe bağlıdır.
5. Aciliyet: dal bunlar olmadan birleşebilir. Hukuki metinler yayımlanmadan önce düzelmelidir.

## hukuk-uyum (`content/hukuki/tr`)

| Yer | Bugünkü söz | Neden yanlış | Öneri |
|---|---|---|---|
| `yapay-zeka.md`, "Kazu" listesi | "Metni sizin yerinize yazmaz, hazır cümle vermez, kaynak önermez." | Süzgeç hazır cümlelerin hepsini yakalamaz | "Metni sizin yerinize yazmak, hazır cümle vermek ya da kaynak önermek için yapılmadı. Böyle görünen yorumlar elenir, ama eleme hepsini yakalamaz." |
| Aynı liste, eleme maddesi | "... ondan büyük sayı içeren yorumlar da elenir." | Yeni eleme nedenleri var | Sonuna: "Teze yapıştırılacak cümle, soru ya da başlık veren ve çalışmanızı yeterli ya da özgün ilan eden yorumlar da elenir." |
| `yapay-zeka.md`, "Kaynaklı özet" 2 ve "Kazu'ya sor" 4; `aydinlatma.md`, tarayıcı denetimi maddesi | "... bir tanımlayıcı kalmışsa istek gönderilmez" | Denetim yalnız tanıdığı biçimleri görür | "... tanıdığı biçimde bir kimlik numarası, telefon, e-posta ya da IBAN kalmışsa istek gönderilmez." |
| `yapay-zeka.md`, "Kazu'ya sor" 2 | "İlk kullanımda gidecek metin gösterilir" | Uzun sayı varsa yeniden gösterilir | Ek: "Metinde öğrenci numarası olabilecek uzun bir sayı varsa metin yeniden gösterilir ve sorulur. Bu sayı gizlenmez." |
| `yapay-zeka.md`, "Kullanım kaydınız" | "Kazu'dan her yorum aldığınızda tarayıcınıza bir satır yazılır: tarih, adım, model adı ve rastgele bir numara." | Satır metin çıkarken yazılır | "Kazu'ya her metin gönderdiğinizde tarayıcınıza bir satır yazılır: tarih, adım, model adı, cevabın gelip gelmediği ve rastgele bir numara." |
| Aynı bölüm | "kayıt sunucumuza gönderilmez" | Çalışma hesapta saklanırsa kayıt da onunla gider (ADR-0041 md. 7; bu dalın değişikliği değil) | "Çalışmanızı hesabınızda saklamazsanız bu kayıt sunucumuza gönderilmez." |
| `cerezler.md`, `kazu.yz.kayit.v1` satırı | "Kazu'dan yorum aldığınız tarih, adım, model adı ve rastgele bir numara" | Aynı neden | "Kazu'ya metin gönderdiğiniz tarih, adım, model adı, cevabın gelip gelmediği ve rastgele bir numara" |

## mimar

- ADR-0041 md. 4: süzgecin elediği şeylere "teze yapıştırılacak cümle, soru, başlık ve yeterlik ya da özgünlük hükmü" eklenir;
  "bilinen açık" cümlesi yalnız soyadını sayıyor, tırnaksız hazır cümlenin de geçebildiği yazılır.
- ADR-0041 md. 7: "hangi adımda ve hangi modelle yorum alındığı" yerine "metnin hangi adımda ve hangi modele gönderildiği, cevap
  gelip gelmediği".
- `docs/sahiplik.md`: `apps/web/src/app/kazu/_cekirdek/suzgec.ts` ve testi `tez-danismani` satırına eklenir.
