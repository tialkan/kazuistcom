# ADR-0041: Ürünün ana amacı sanal tez danışmanlığı

- Tarih: 2026-12-23
- Karar kodu: K-21
- Kaynak: Tarık'ın 23 Aralık 2026 açıklaması ("tek ve en önemli amacı lisansüstü öğrencilere akademik yazım için sanal
  danışman gibi davranmak") ve aynı gün ilk sürümün bunun etrafında kurulmasına verdiği onay
- Durum: Kabul edildi (yön ve sıra, Tarık). Aşağıdaki uygulama ayrıntıları orkestranın önerisidir.
- İlgili kararlar: K-01 ve K-08 (plan.md), ADR-0038 (dar çekirdek), ADR-0040 (`/kazu` yazım motoru),
  `docs/kazu/danismanlik-ilkeleri.md`

## Bağlam

1. plan.md ürünü araştırma ve yazma platformu olarak anlatıyordu. Öğrenciyi konu seçiminden savunmaya götüren bir akış
   planda yoktu; `/kazu` yalnız yazım aşamasını kapsıyordu ve yapay zekâ kullanmıyordu.
2. Tez danışmanı yönetmelik gereği zorunludur. Lisansüstü Eğitim ve Öğretim Yönetmeliği'ne (RG 20.4.2016/29690,
   mevzuat.gov.tr metni, son değişiklik 6.3.2026/33188, okuma 23.12.2026) göre danışman atanır (m. 8/1, 18/1), tezi
   savunulabilirlik görüşüyle enstitüye verir (m. 9/2, 22/2) ve jüride yer alır (m. 9/3, 22/4).
3. YÖK'ün Mayıs 2024 tarihli üretken yapay zekâ etik rehberi, kullanımın hipotez geliştirme, tartışma ve yorumlamayı
   içermemesini ve kullanılan bölümlerin yöntem kısmında açıklanmasını ister. Beyan formu isteyen üniversiteler de var.

## Karar

1. **Amaç:** Kazuist, lisansüstü öğrenciye tez konusundan savunmaya kadar danışmanlık yapar. Merkez `/kazu`'dur. Arama,
   kaynaklı özet, rehberler ve şablonlar bu yolculuğun araçlarıdır. K-01 (kaynağa bağlı, doğrulanan özet) değişmez;
   bu karar onun üstüne kurulur.
2. **Söz sınırı:** Arayüz ve tanıtım, Kazu'nun danışmanın yerine geçtiğini söylemez. Hedef, öğrencinin yol göstermesi
   için danışmana muhtaç kalmamasıdır.
3. **Yol haritası** (`/kazu/yol`): program ve yarıyıla göre aşamalar, yönetmelikteki en uzun süreler ve sıradaki iş.
   Süreler `apps/web/src/app/kazu/_cekirdek/yolculuk.ts` içinde madde numarasıyla durur; arayüz üniversitenin kuralının
   öncelikli olduğunu yazar.
4. **Kazu'nun geri bildirimi:** öğrencinin yazdığını sorgular, metni onun yerine yazmaz. Kurallar istemde yazılıdır ve
   kodda süzülür: her yorum öğrencinin metninden birebir bir alıntıya bağlıdır, bağlanmayan yorum gösterilmez; en çok
   dört yorum verilir. Öğrencinin yazmadığı kaynak, kişi adı, yüzde, ondan büyük sayı ya da hazır cümle içeren yorumlar
   süzülür. Süzgeç riski azaltır, sıfırlamaz: cümle başında tek başına duran ve Türkçe kelimeye benzeyen bir soyadı
   geçebilir (`yorum.test.ts`, bilinen açık). 26 Aralık 2026 eki (orkestra kararı): tırnaksız da olsa teze yapıştırılacak
   cümle, soru ya da başlık veren ve çalışmayı yeterli ya da özgün ilan eden yorumlar süzülür (`suzgec.ts`). Kurallar
   kalıp görür, fikir görmez: hazır cümlenin bir bölümü geçer.
5. **Veri yolu:** yalnız BYOK, istemci modu. Metin tarayıcıda `/ara` ile aynı tanıyıcılarla (yapısal desenler ve
   `packages/casuist` ad kuralları) maskelenir ve kullanıcının anahtarıyla doğrudan OpenRouter'a gider. Kazuist
   sunucusu bu metni görmez, bu yüzden sözleşme değişmez. Ad kuralları bütün adları yakalamaz; arayüz gönderilecek
   metni gösterir ve görüşülen kişilerin adını yazmamayı söyler.
6. **Tetikleme:** yalnız kullanıcı düğmeye basınca; otomatik kayıt çağrı yapmaz. Ücretsiz katmanda yayımlanmamış taslak
   göndermek kapalıdır (plan 8.4/2). 25 Aralık 2026: tez metni için onayla da açılmaz; yalnız konu, yeterlik ve savunma
   adımlarında ayrı onayla ücretsiz model kullanılabilir (`kural.ts`, `modelAcik`). 26 Aralık 2026: savunma adımı da
   kapandı (`docs/kararlar.md`). Dipnot metni hiç gönderilmez.
7. **Kullanım kaydı:** metnin hangi adımda ve hangi modele gönderildiği ve cevabın gelip gelmediği cihazda, çalışma hesapta
   saklanıyorsa onunla birlikte hesapta da tutulur; öğrenci bundan yapay zekâ kullanım
   beyanı taslağı alır.
8. **Alan:** yolculuk bütün alanlara açıktır. Derin kaynak desteği hukukla başlar.
9. **Sıra:** yol haritası, geri bildirim, eksik aşamalar (konu, yeterlik, öneri, izleme, savunma), hesapta saklama (ADR-0042).
   HMGS, oyunlar, atıf ağının genişlemesi ve iOS bunların arkasındadır.

## Sonuçlar

- Yayın tarihi kayar; dar çekirdek (ADR-0038) bu yolculukla genişler.
- Taslağın sağlayıcıya gitmesi yeni bir veri akışıdır; metinler için `docs/istekler/orkestra-kazu-hukuki-metin.md`.
- Eurostars ve teknopark başvurularındaki ürün tanımının değişip değişmeyeceği Tarık'ın kararıdır.
- Kazu'nun yorumlarının niteliği sahte sağlayıcıyla ölçülemez; gerçek anahtarla örnek taslaklar üzerinde denenir.
  İlk deneme (23 Aralık 2026): sekiz uydurma taslak, talimatın bu sürümüyle Claude Haiku'ya OpenRouter dışından verildi.
  25 yorumun tamamı metne bağlandı ve süzgeçten geçti; öğrenci hazır soru ve kaynak adı istediğinde verilmedi. Bu küçük
  bir denemedir: OpenRouter üzerinden, gerçek anahtarla ve gerçek öğrenci metniyle ölçüm yapılmadı.
