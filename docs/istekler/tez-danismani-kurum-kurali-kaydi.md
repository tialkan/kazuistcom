# İstek: `kazu.yz.kural.v1` cihaz kaydının çerez metnine ve envantere eklenmesi

Kimden: tez-danismani (dal tez-danismani/riskten-koruma). Kime: hukuk-uyum. Hukuki metinler bu dalda değiştirilmedi.

Durum: **yapıldı** (25 Aralık 2026, `cerezler.md` ve envanter; metinler taslak).

## Ne değişiyor

`/kazu` ve `/kazu/yol`, Kazu'ya ilk gönderimden önce üniversitenin yapay zekâ kuralını sorar. Cevap tarayıcıda yeni bir
kayıtta durur:

- Anahtar: `kazu.yz.kural.v1` (localStorage). İçerik: dört cevaptan biri (`izin`, `beyan`, `yok`, `bilinmiyor`) ve cevabın
  günü. Üniversite adı sorulmaz ve yazılmaz.
- Amaç: üniversitesi izin vermeyen öğrencinin metninin yanlışlıkla gönderilmesini önlemek.
- Yer ve süre: yalnız bu tarayıcı; kullanıcı cevabı değiştirene ya da tarayıcı verilerini silene kadar. "Hesabımda sakla"
  bu kaydı göndermez; başka cihazda soru yeniden sorulur.

Var olan `kazu.yol.v1` ve `kazu.taslak.v1` kayıtlarının içine giren yeni bilgiler (hesapta saklanırsa onlarla gider):
bitirilen aşamalar, veri kaynağının türü, etik kurul ya da kurum başvurusunun yeri, tarihi ve sayısı, beyan taslağı için
doğrulama yolu, bölüm adları, kullanılan öbür araçlar.

## İstenen

1. `content/hukuki/tr/cerezler.md` anahtar tablosu: `kazu.yz.kural.v1` satırı.
2. `docs/kvkk/envanter.md` satır 32: aynı anahtar.
3. Değerlendirme: `kazu.yol.v1` satırındaki "işaretledikleriniz, girdiğiniz tarihler, yazdığınız yanıtlar" sözü yukarıdaki
   yeni bilgileri karşılıyor mu?

## Aciliyet

Çerez metni henüz taslaktır. `/kazu` yayına çıkmadan önce tablo tamamlanmalıdır.
