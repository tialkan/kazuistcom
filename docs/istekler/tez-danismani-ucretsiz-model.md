# İstek: ücretsiz model tez metnine kapandı, hukuki metinler eskidi

Kimden: tez-danismani (dal tez-danismani/danismanlik-olcumu). Kime: hukuk-uyum; 4. madde yz-gecidi, 5. madde mimar.
Hukuki metinler, `byok.json` ve ADR bu dalda değiştirilmedi.

## Yeni davranış

Yol haritası bölüm 7, karar 2 uygulandı (`apps/web/src/app/kazu/_cekirdek/kural.ts`, `modelAcik`):

- Ücretsiz model: adı `:free` ile biten model ya da `openrouter/free`.
- Tez metni ücretsiz modele gitmez: yazım masasındaki bütün adımlar (iddia kartı, başlıklar, vaka, dört düzeltme turu), tez
  önerisi ve izleme raporu. Onay kutusu gösterilmez; daha önce verilmiş onay da bunu açmaz.
- Konu, yeterlik ve savunma hazırlığı açık kalır. Bu üç adımda ücretsiz model için ayrı onay kutusu bugünkü gibi sorulur ve
  hatırlanır.

Dipnot kararı da gönderilen metni etkiler: yazım masası belgenin tamamını panele verdiğinde "Kazu'ya sor" seçilen bölümün
dipnotlarını da gönderir. Dipnotlar aynı maskelemeden geçer ve önizlemede görünür. Masa bugün hâlâ dipnotsuz belge verir.

Bu maskeleme atıf yapılan yazar adlarını yakalamıyor. `node eval/danisman/olc.ts` ölçümü: setteki gizlenmesi gereken 5
uydurma bilgiden 4'ü açık gidiyor (soyadı ve "SOYAD, Ad" biçimleri ile ipucusuz görüşmeci soyadı); telefon gizleniyor.
Dipnotta yazar adı çok olduğu için dipnotlar gönderilince açık giden ad artar. CLAUDE.md "yalnız anonim veya maskeli metin
gider" der: masa dipnotları göndermeden önce ya casuist `packages/casuist/src/answer/names.ts` dosyasını genişletmeli
(`docs/uzmanlik/yz-gecidi.md` bölüm 8) ya da yayımlanmış yazar adının açık gitmesi hukuk-uyum kararına bağlanmalı.

## İstenen

1. `content/hukuki/tr/yapay-zeka.md`, "Ücretsiz model uyarısı", ikinci paragraf: "ayrı bir onay ister" artık yalnız konu,
   yeterlik ve savunma adımları için doğru. Tez metninin ücretsiz modele hiç gitmediği yazılmalı.
2. `content/hukuki/tr/cerezler.md`, `kazu.yz.izin.v1` satırı: "ücretsiz model onayınız" sözünün kapsamı bu üç adımla sınırlı.
3. `docs/kvkk/envanter.md` satır 32 (aynı anahtar) ve satır 33 (gönderilen metne dipnotların eklenmesi).
4. yz-gecidi: `packages/i18n/tr/byok.json`, `ucretsiz.metin`: "Kazu, yayımlanmamış metniniz için ayrıca onay ister" cümlesi
   yanlış kaldı.
5. mimar: `docs/adr/0041-sanal-danisman.md` madde 6'daki ücretsiz katman cümlesi yeni karara göre okunmalı.

## Aciliyet

`/kazu` yayına çıkmadan önce. Metinler bugün olduğundan daha geniş bir gönderim anlatıyor.
