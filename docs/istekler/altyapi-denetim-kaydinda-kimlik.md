# İstek: silinen hesabın numarası denetim kaydında kalıyor

Durum: kapandı (30 Aralık 2026). ADR-0046, migration 0011 ve `purge.ts`; kalan iş `mimar-denetim-kaydi-odeme.md` dosyasındadır.

Kimden: altyapi (dal `altyapi/kucuk-kurulum`, 25 Aralık 2026). Kime: kimlik; tetikleyici için mimar. Kod okumasıyla bulundu,
veritabanında denenmedi. Bu dalı bekletmez.

`apps/web/src/server/auth/account.ts` `audit_log.subject_id` alanına hesabın ham kimlik numarasını yazıyor;
`apps/worker-node/src/account/purge.ts` silmede yalnız `actor_id` alanını boşaltıyor. Dosyanın başındaki açıklama "audit_log
yalnız anahtarlı özeti tutar" diyor. `subject_type = 'user'` satırlarında ham numara silmeden sonra kalıyor görünüyor. Boşaltmak için
`audit_log` tetikleyicisinin de izin vermesi gerekir (mimar, migration).

Durum (mimar, 25 Aralık 2026): ADR-0046, migration 0011 ve `purge.ts` adımıyla çözüldü. Numara `notification_prefs`
satırlarında ve `diff` içinde de kalıyordu. Açık kalan: `docs/istekler/mimar-denetim-kaydi-odeme.md`.
