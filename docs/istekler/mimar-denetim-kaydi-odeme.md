# İstek: ödeme uyarıları silinmiş hesabın numarasını yazmasın

Kimden: mimar (dal `mimar/denetim-kaydi-silme`, ADR-0046, 25 Aralık 2026). Kime: odeme. Koddan okundu, çalıştırılmadı.

Hesap silinince numarası `audit_log`'dan çıkıyor. Mali kaydı olan hesabın `users` satırı adsız kaldığı için şu üç uyarı
silmeden sonra da yazılabilir ve ham numarayı `diff.userId` ile geri koyar:

| Uyarı | Yer | Öneri |
|---|---|---|
| `fatura_bekliyor` | `packages/ledger/src/billing/service.ts` | `userId` çıkar. `orderId` doluysa yeter; abonelik satışında ve iadesinde `orderId` boştur, `invoice` çağrısına `subscriptionId` eklenir |
| `silme_iade_fatura_gerekli` | `packages/ledger/src/billing/deletion-review.ts` | `userId` çıkar; `requestId`, `itemId` ve `orderId` yeter |
| `silme_kancasi_hatasi` | `service.ts`, `reconcileDeletedAccounts` | Başka numara taşımıyor. Uyarı kalır; hesap `listDeletedUsersNeedingBillingRecovery` ile bulunur |

Ölçüt: silinmiş hesapta iade tamamlanınca ve kanca hatası olunca `audit_log` içinde numara yok.

Çıkarılamayan bir satır olursa `select audit_log_forget_user(<numara>)` adsız kalan hesapta yeniden çağrılabilir.
Aciliyet: ödeme açılmadan önce.
