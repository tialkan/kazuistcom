# Atıf ağı: uzmanlık dosyası

Yazım: 25.12.2026, orkestra. Depodan çıkarıldı. Modül ilk yayında gizlidir (ADR-0038) ve beklemededir; hukuk derlemi
yüklenmeden derinleştirilmez.

- Hat: `services/worker-py/citations` (`decisions.py`, `doctrine.py`, `scoring.py`, `store.py`) ve `apps/web` içindeki
  `/atif-agi`. `llm.py` kuyruğa bağlı değildir (review E4).
- Ölçüm: 7 gerçek karar ve 4 sentetik metin. 100 kararlık küme yoktur; plan 15.3/4 ölçülmedi, yani geçmedi sayılır.
- Danışmanlık yolculuğuna katkısı ileride şudur: öğrenciye "bu kararı en çok hangi kararlar ve eserler anıyor" sorusunun
  cevabını vermek. Literatür aşamasının aracıdır, ayrı bir ürün değildir.
- Beklerken yalnız hata düzeltmesi yapılır. Etiketleme çıkarıcının çıktısına bakılarak yapılmaz; iki kişi, uyum katsayısıyla.
- Kabul: 100 kararlık kümede yayımlanan kenar kesinliği yüzde 95 ve üstü; ağın eşdeğer tablo görünümü klavyeyle kullanılır.
