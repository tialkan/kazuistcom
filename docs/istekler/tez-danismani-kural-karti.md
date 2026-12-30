# İstek: iki parçalı kural paketi ve ilişik kesme açıklaması (hukuk-uyum)

Durum: açık.

## `content/hukuki/tr/cerezler.md`, `kazu.kurum.v1` satırı

Paket iki dosyaya ayrıldı. İkisi de bütün üniversiteler için aynıdır. "Kural metinleri bütün üniversiteler için tek parça yüklenir, bu
yüzden seçiminiz sunucuya bildirilmez." yerine öneri:

> Kural metinleri bütün üniversiteler için aynı dosyalardan yüklenir, bu yüzden hangi üniversiteyi seçtiğiniz sunucuya bildirilmez.
> Bir kuralın alıntısını açarsanız, kuralını okuduğumuz üniversitelerden birini seçtiğiniz anlaşılabilir

`docs/kvkk/envanter.md` satır 32'de "tek parça" sözü geçiyorsa aynı düzeltme.

## Gözden geçirilecek yeni cümleler (`packages/i18n/tr/kazu.json`)

- `yol.kurum.ilisikNe`: "İlişik kesilmesi, öğrenciliğinizin sona ermesi demektir."
- `yol.asama.yeterlik.ne`, `yol.sonuc.oneri.3`, `yol.sonuc.izleme.2`, `yol.sonuc.sonrasi.1`: ilişik kesilir sözünden sonra "yani
  öğrenciliğiniz sona erer" (yeterlikte "yani öğrencilik sona erer") eklendi. Başvuru ve dava uyarıları değişmedi.
