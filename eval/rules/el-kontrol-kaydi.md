# Word ve Google Docs elle kontrol kaydı (plan 10.5/8, 15.3/3)

Durum: **bekliyor**. Bu kayıt doldurulmadan Word ve Google Docs kabulü geçmiş sayılmaz.

Denenen ve yapılamayan: 7 Kasım 2026'da Microsoft Word'ün (Mac) AppleScript ile açılıp PDF'e aktarılması denendi; otomasyon izni penceresi beklendiği için tamamlanmadı, doğrulanmış hiçbir şey yazılmadı. LibreOffice 26.x ile kontrol ise yapıldı (services/worker-py/docxcheck/tests): PDF'te ön kısım Roma rakamlarıyla (kapaklar ve onay sayfası numarasız), ana metin "1, 2, ..." olarak basılıyor.

## Hazırlık

`eval/rules/uret-fikstur.ts` ile `services/worker-py/docxcheck/tests/fixtures/` altındaki `tez.docx`, `makale.docx` ve `tez-ust-sag.docx` üretilir.

Yazım masası dosyası: `/kazu` sayfasında "Tez" türüyle bir çalışma açın, Giriş ve bölüm başlıklarının altına birkaç sayfa uydurma metin ve en az iki dipnot yazın, "Word olarak indir" düğmesiyle indirin. Aşağıdaki ilk, ikinci, üçüncü ve son satır bu dosyada da işaretlenir.

## Kontrol listesi (her dosya için)

| Madde | Word | Google Dokümanlar |
|---|---|---|
| Dosya hatasız açılıyor (onarım uyarısı yok) | | |
| Açılışta "alanlar güncellensin mi?" sorusu çıkmıyor; içindekiler başlıklar ve sayfa numaralarıyla dolu | | |
| Dış kapak, iç kapak ve onay sayfasında numara yok; ön kısım Roma rakamıyla sürüyor, ana metin 1, 2, ... | | |
| Kenar boşlukları ve A4 | | |
| Normal stili: Times New Roman 12, 1,5 satır aralığı, iki yana yaslı, girinti 1,25 cm | | |
| Başlık 1-3 stilleri, outline düzeyleri, Başlık 1 büyük harf | | |
| Dipnot ekleyince Dipnot Metni stili, 10 punto | | |
| Zotero eklentisi dipnot ekliyor | | |
| İçindekiler sağ tıkla güncellenince satır sayısı değişmiyor; değişen sayfa numarası varsa kaç tanesi not ediliyor | | |

Kaydeden, tarih, sürüm: (doldurulacak)
