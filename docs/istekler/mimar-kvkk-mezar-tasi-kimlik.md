# İstek: silinen hesabın numarası KVKK başvurusunda kalıyor

Kimden: mimar (dal `mimar/denetim-kaydi-silme`, ADR-0046, 25 Aralık 2026). Kime: kimlik.

`apps/worker-node/src/account/purge.ts` hesabın KVKK başvurusunda `contact_email` alanına
`silindi-<numara>@kazuist.invalid` yazıyor. `users` satırı tamamen silinse bile ham numara `kvkk_requests` içinde
kalıyor; `audit_log`'daki `kvkk.request` satırı da başvuru numarasıyla oraya bağlanıyor. Silmeden sonra bütün tablolarda
numara aranarak görüldü (PGlite); mali kaydı olmayan hesapta numaranın kaldığı tek tablo buydu.

Öneri: bu alana sabit `silindi@kazuist.invalid` yazılsın. `users.email` değişmesin: `infra/backup/sql/` onu numarasıyla
karşılaştırır ve sütun tekildir. Yedek SQL'i `kvkk_requests`'i okumaz.

Ölçüt: `purge-integration.test.ts` içinde, mali kaydı olmayan hesap silinince numara hiçbir tabloda yok (biten
`account.purge` işi 14 gün hariç).

Durum: yapıldı (25 Aralık 2026, orkestra). Sabit adres yazılıyor; test numarayı bütün tablolarda arıyor.
