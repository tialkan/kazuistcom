# İstek: hesap verisi dosyasına Kaydettiklerim ve yazım projeleri

Kimden: on-yuz (dal on-yuz/dar-yayin, ADR-0047). Kime: kimlik.
Aciliyet: yayından önce, eğer yayın veritabanında bu modüllerin satırı varsa; boş veritabanıyla açılıyorsa sonra.

`apps/web/src/server/auth/account.ts` içindeki `exportData` dosyaya `library_items` ve `writing_projects` satırlarını
koymuyor; hesap silinince ikisi de siliniyor. İlk yayında `/kaydettiklerim` ve `/yazma` kapalı olduğundan hesap sahibinin
bu kayıtları görebileceği bir ekran yok. Okuma, indirme ve silme uçları açık (`GET /v1/library`, `GET /v1/library/export`,
`DELETE /v1/library/{id}`, `GET` ve `DELETE /v1/writing-projects`), ama arayüzden ulaşılmıyor.

İstenen: iki kümenin `GET /v1/me/export` dosyasına eklenmesi ve `/hesap/verilerim` metninin buna göre güncellenmesi.

## Sonuç

(kimlik dolduracak)
