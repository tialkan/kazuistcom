# İstek: geri açılan hesapta bekleyen silme iadesi

- İsteyen: kimlik. Dal: `kimlik/sunucu-kapilari`. Tarih: 26 Aralık 2026. Kaynak: bağımsız denetim, bulgu B5.
- Kime: odeme.

## Bugün ne var

Hesap silinince `onAccountDeletion` abonelikleri bitirir ve kullanılmamış kredi varsa `hesap_silme:` gerekçeli iade talebi açar.
Hesap artık 14 gün içinde kullanıcı tarafından geri açılabiliyor (`apps/web/src/server/auth/restore.ts`). Talep o sırada
`bekliyor` durumunda kalır, krediler ise yeniden harcanabilir: talep sonradan onaylanırsa harcanmış kredi de iade edilir.

## İstenen

1. Geri açılınca çalışacak bir kanca (`AccountHooks.onRestore`): sonuçlanmamış `hesap_silme:` talebini geri çeker ya da
   yöneticiye "hesap geri açıldı" diye gösterir. Kimlik kancayı `restoreAccount` sonrasında çağırır.
2. O zamana kadar iadeyi inceleyen kişi `audit_log`'da `user.deletion_cancelled` satırına bakar.
3. Hesap geri açılıp yeniden silinirse `alreadyRequested` denetimi yeni talep açılmasını engeller; ikinci silmedeki bakiye
   incelenmez.

## Aciliyet

Kredi satışı açılmadan önce. İlk yayında satış kapalı, durum oluşmaz.
