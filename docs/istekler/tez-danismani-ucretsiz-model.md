# İstek: ücretsiz model tez metnine kapandı, hukuki metinler eskidi

Durum: **yapıldı** (25 Aralık 2026, orkestra; hukuki metinler taslak).

Kimden: tez-danismani (dal tez-danismani/danismanlik-olcumu). Kime: hukuk-uyum; 5. madde yz-gecidi, 6. madde mimar.
Hukuki metinler, `byok.json` ve ADR bu dalda değiştirilmedi.

## Yeni davranış

Yol haritası bölüm 7, karar 2 uygulandı (`apps/web/src/app/kazu/_cekirdek/kural.ts`, `modelAcik`):

- Ücretsiz model: adı `:free` ile biten model ya da `openrouter/free`.
- Tez metni ücretsiz modele gitmez: yazım masasındaki bütün adımlar (iddia kartı, başlıklar, vaka, dört düzeltme turu), tez
  önerisi ve izleme raporu. Onay kutusu gösterilmez; daha önce verilmiş onay da bunu açmaz.
- Konu, yeterlik ve savunma hazırlığı açık kalır. Bu üç adımda ücretsiz model için ayrı onay kutusu bugünkü gibi sorulur ve
  hatırlanır.

Dipnotlar: dipnotun metni gönderilmez. Metinde dipnot varsa yalnız yeri, numarası ve durumu gider (`[dipnot 3]`,
`[dipnot 3: boş]`, `[dipnot 3: kaynak aranacak]`); önizleme bunu söyler. Yazım masası bugün panele dipnotsuz belge verdiği
için işaretler de henüz gitmiyor.

## İstenen (`origin/main` 7518351, metin sürümü 2026-12-25.1 ile denetlendi)

1. `content/hukuki/tr/yapay-zeka.md`, "Ücretsiz model uyarısı", ikinci paragraf: "ayrı bir onay ister" artık yalnız konu,
   yeterlik ve savunma adımları için doğru. Tez metninin ücretsiz modele hiç gitmediği yazılmalı.
2. Aynı dosya, "\"Kazu'ya sor\" nasıl çalışır", madde 3: dipnot metninin gitmediği, yalnız yerinin ve durumunun gittiği
   eklenebilir. Masa dipnotlu belge vermeye başlayınca gerekir.
3. `content/hukuki/tr/cerezler.md`, `kazu.yz.izin.v1` satırı: "ücretsiz model onayınız" bu üç adımla sınırlı.
4. `docs/kvkk/envanter.md` satır 32 (aynı anahtar) ve satır 33 (dipnot metni gönderilmez; ücretsiz modelde tez metni için
   istek kurulmaz).
5. yz-gecidi: `packages/i18n/tr/byok.json`, `ucretsiz.metin`: "Kazu, yayımlanmamış metniniz için ayrıca onay ister" cümlesi
   yanlış kaldı.
6. mimar: `docs/adr/0041-sanal-danisman.md` madde 6: "kullanıcı açıkça onaylarsa açılır" tez metni için artık doğru değil.

Bilinen sınır, metinlerde zaten yazılı: ana metindeki yazar ve görüşmeci soyadları maskelenmeyebilir. `olc.ts` setteki
gizlenmesi gereken 5 uydurma bilgiden 3 tanesinin açık gittiğini ölçüyor; hepsi ana metindedir.

## Aciliyet

`/kazu` yayına çıkmadan önce.
