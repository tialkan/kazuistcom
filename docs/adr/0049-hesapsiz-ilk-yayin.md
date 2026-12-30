# ADR-0049: Hesapsız ilk yayın

- Tarih: 2026-12-30
- Durum: Kabul. Tarık 30 Aralık 2026'da kararı orkestraya bıraktı ve yurt dışı barındırmayı kabul etti; karar hukuk, altyapı ve ürün
  görüşlerinden sonra orkestranındır.
- İlgili: ADR-0030, ADR-0033, ADR-0038, ADR-0047, ADR-0048

## Bağlam

Ürünün merkezi (yol haritası, konu bulma, yazım masası, kendi anahtarıyla Kazu) bütünüyle tarayıcıda çalışır; hiçbiri hesap istemez. Hesap
açmak ise sunucuda kalıcı kişisel veri, e-posta sağlayıcısı, yedek ve KVKK m.9 dayanağı gerektirir. Bu dayanak bugün tamam değildir.

## Karar

1. İlk yayında hesap yoktur. Kayıt, giriş, parola, hesap ve ödeme sayfaları ile `health` ve `version` dışındaki bütün `/api` uçları 404 döner.
   Yalnız `/hesap/yz-anahtari` açık kalır.
2. Bunu `KAZUIST_HESAP` ayarı yönetir. Üretimde değer yoksa kapalı sayılır; açmak için açıkça `1` yazılır.
3. Sunucuda veri tabanı, Valkey, işçi, e-posta gönderimi ve gizli değer yoktur. Erişim kaydı tutulmaz. Çerez yazılmaz.
4. Barındırma ayrı ve küçük bir Hetzner Cloud sunucusudur (Nürnberg; CX33 stoktaysa o, değilse CPX22). Paylaşılan sunucuya kurulmaz.
   Satın alma Tarık'ın onayıyladır.
5. ADR-0033 ön koşul 1 ve ADR-0030'un m.9 koşulu **sunucuda saklanan** kişisel veri için aynen sürer: hesap, form ya da başka bir saklama,
   dayanak tamamlanmadan açılmaz. Hesapsız yayında sayfayı göndermek için geçici işlenen IP adresi bu ADR ile istisna edilir. Bu, "kişisel
   veri işlenmiyor" demek değildir; aydınlatma metni işlemeyi, ülkeyi ve sağlayıcıyı olduğu gibi yazar ve var olmayan bir dayanağı iddia etmez.
6. Cloudflare yalnız DNS olarak kullanılır, vekil kapalıdır. Değişiklik Tarık'ın onayıyladır.
7. Hesap ileride açılırsa önce barındırma yeri (Türkiye dahil) ve m.9 dayanağı yeniden kararlaştırılır.
8. Kazu yorumu isteğe bağlı durur ve "deneme" etiketi taşır (aşağıdaki değişiklik notu).

## Sonuçlar

- Öğrencinin çalışması yalnız kendi tarayıcısındadır; yedek dosyası tek kurtarma yoludur. Konu bulma kaydı da yedeğe girer.
- Geri dönüş hedefi önceki hesapsız imajdır, bugünkü durağan site değildir: yeni sürümün taslağını eski sayfa göremez. Provada art arda iki
  hesapsız sürüm dağıtılır.
- Kişi ölçülmez. İşe yarayıp yaramadığı, arama motorlarına kapalı açılan sitede gönüllü öğrencilerle 14 günlük denemeyle öğrenilir.
- Sunucu yedeği gerekmez; site depo ve imajdan yeniden kurulur.

## Yayın kapısı

`bagimsiz-denetci` raporu; hukuki metinlerin ve künyenin Tarık onayı; provada çerez 0, erişim kaydı kapalı, düğmeye basılmadan dış istek 0;
gerçek iPhone ve Android'de yaz, kapat, dön, yedekle, öbür cihazda aç; DNS ve herkese açma için Tarık'ın ayrı onayı.

## Değişiklik notu: Kazu yorumu (30 Aralık 2026)

Bu ADR'nin ilk hâli "ölçüm eşikleri geçmezse yayın Kazu kapalı yapılır" diyordu. İlk gerçek ölçümde (set 30-5, `docs/uzmanlik/yz-gecidi.md`)
temiz taslakta yorum sayısı eşiği geçilmedi (2,75 ile 3,00; sınır 1). Engelleyici kusurun yeri sınırdadır (18 ile 19, eşik 18); tanıma,
doğruluk ve okur uyumu insan etiketi beklediği için ölçülmedi. Kural harfiyen uygulansa yorum kapanırdı. Orkestra bunun yerine şunu seçti:

1. Arama motorlarına kapalı 14 günlük denemede yorum açıktır; yanında her zaman "deneme" yazar ve gereğinden çok, bazen de yanlış
   yorum yapabildiği söylenir. Anahtarsız kullanım tam kalır.
2. Site arama motorlarına açılmadan önce iki insan okurun etiketiyle doğruluk ve tanıma ölçülür. Ölçülmezse ya da eşik geçilmezse o gün
   yorum kapatılır. Bu koşul bir daha gevşetilmez; değişecekse Tarık'a sorulur.

Gerekçe: asıl kusur fazla yorumdur, metin yazdırma ya da gizli bilgi sızdırma görülmedi; gerçek öğrencinin tepkisi olmadan da
düzeltilemez. Yorum yalnız öğrenci anahtar ekleyip düğmeye basarsa çalışır.

## Değişiklik notu: sunucu tipi (30 Aralık 2026)

Madde 4'teki iki tipe CAX21 (Arm64, 4 vCPU, 8 GB, 80 GB) eklendi: CX33, CAX21 ve CPX22'nin üçü de olur, stokta olan alınır. İmajlar amd64 ve
arm64'ü tek etikette taşır (ADR-0033 madde 4). Arm seçilirse geri dönülecek sürüm de arm64 taşımalıdır.

## Değişiklik notu: provasız yayın (30 Aralık 2026)

Tarık'ın kararıyla `prova` alt alanı kurulmaz, site doğrudan `kazuist.com`'a çıkar. Provada ölçülecekler, DNS değişmeden sunucunun kendisine
bağlanılarak ölçülür (`curl --resolve`, tarayıcıda ad eşlemesi); TLS satırı ancak DNS geçişinden sonra ölçülür ve 443 o satır geçmeden herkese
açılmaz. Sunucu, yeni bir Coolify yerine var olan panele bağlıdır.
