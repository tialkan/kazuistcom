# Anonimleştirme: uzmanlık dosyası

Yazım: 25.12.2026, orkestra. Depodan çıkarıldı. Alan bugün beklemededir: üretimde derlem yoktur ve yüklenmesi yol haritasında
ilk yayından sonradır. Derinleştirme, derlem kararı verilince yapılır.

- Hat: `services/worker-py/anonymizer`. `structural.py` (numaralar), `ner.py` (ad ve yer), `roles.py` (taraf etiketi),
  `sensitive.py` (özel nitelikli veri), `policy.yaml` (kurallar), `store.py` (sürümlü kayıt). Motor sürümü `anon-0.5.0`.
- Seçilen yapılandırma kural katmanı ve `akdeniz27` NER modelidir (MIT). Elle yazılmış 35 zor belgede kişi adı yakalama 68/69;
  yalnız kurallarla 9/69 (`eval/anon/raporlar/dalga-1-ner.md`, `anon-0.2.0`). NER'siz yayın bu yüzden yasaktır.
- Bu ölçümler yayın kapısının kanıtı **değildir**: kümeleri kuralı yazan taraf üretti. `anon-0.3.0` ve `0.4.0` raporları NER
  kapalı alındı, `anon-0.5.0` raporu yoktur.
- Derlem yüklenmeden önce kapanması zorunlu: review E1 (sürüm değişince yeniden maskeleme), 200 gerçek kararlık ve yüzde 20'si çift
  etiketli küme (plan 6.7), NER'li ölçüm.
- E6'daki kaçaklar (yalnız ilk ad, tireli soyadı, tümü büyük harf adres, boşluklu TCKN) kural eklenerek değil, NER'le birlikte
  ölçülerek karara bağlanır.
- **Karıştırmayın:** öğrencinin metnini maskeleyen kod bu değildir; `packages/ai-gateway/src/pii.ts`'tir ve `yz-gecidi`
  ajanınındır. Oradaki açık sorunlar [yz-gecidi.md](yz-gecidi.md) dosyasındadır.
- Kabul: plan 15.3/2 eşikleri gerçek kümeyle kanıtlandı; yayımlanan kayıtta editör kuyruğu boş.
