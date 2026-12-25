# Ödeme ve defter: uzmanlık dosyası

Yazım: 25.12.2026, orkestra. Depodan çıkarıldı. İlk yayın ödemesizdir; bu alan beklemededir.

- `IYZICO_*` boştur, abonelik satışı yoktur, platform YZ kapalıdır (ADR-0029, 17 Kasım 2026 kararı). Öğrenci kendi OpenRouter
  anahtarıyla çalışır ve parayı OpenRouter'a öder.
- Defter `packages/ledger` içindedir; değişmezleri özellik testleri korur. Bu testler gevşetilmez.
- Satış kararı verilirse önce review D1 ile D5 kapanır: D1 bekleyen ödemeye "ücret alınmadı" denmesi, D2 kimseye gitmeyen
  mutabakat uyarısı, D3 ve D4 süreç ölünce kaybolan ödeme ve çift iade, D5 beş eksik dizin.
- Abonelik mevzuatı atıfları ADR-0024'te düzeltildi: Kazuist'e uygulanan maddeler 5, 6, 7, 8, 13, 22, 23, 24 ve 25'tir;
  gerisi gönüllü taahhüttür.
- Satış açılmadan önce ayrıca okunacak güncel kaynaklar: iyzico belgeleri, Mesafeli Sözleşmeler Yönetmeliği, e-Arşiv
  kuralları. Bunlar bu dosyada yoktur; o gün birincil kaynaktan okunur.
- Kabul: plan 9.5 senaryoları otomatik testte geçti; bağımsız denetçi kritik bulgu bulmadı; canlı anahtar Tarık'ın onayıyla girildi.
