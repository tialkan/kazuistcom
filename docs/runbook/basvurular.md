# KVKK başvuruları ve kaldırma talepleri runbook'u

Süreler kanundan ve kendi taahhüdümüzden gelir: KVKK başvurusu en geç 30 gün içinde cevaplanır (6698 sayılı Kanun m.13/2);
kaldırma talebinde gizleme kararı 72 saat içinde verilir (FR-108), kişisel veri içeren kaldırma talebi 30 günde
sonuçlanır.

## Haber nasıl gelir

worker-node dakikada bir açık başvurulara bakar ve `STAFF_NOTICE_EMAIL` adresine ileti gönderir
(`apps/worker-node/src/notify/staff-notices.ts`). İletide yalnız tür, kayıt numarası ve son gün yazar.

| İleti | Ne zaman |
|---|---|
| Yeni | Başvuru açılınca. İki ileti arasında en az 10 dakika vardır; o arada gelenler tek iletide toplanır |
| Süre doluyor (30 günlük süre) | Son günden 10 gün önce, bir kez |
| Süre doluyor (72 saatlik gizleme kararı) | Son andan 24 saat önce, karar hâlâ verilmediyse, bir kez |

Adres boş ya da hatalıysa hiçbir ileti gitmez. Bu durumda `/api/health` gövdesi `degraded` olur, web ve worker-node
logunda `STAFF_NOTICE_EMAIL` adı geçer (`izleme.md`). İleti gönderilemezse kayıt bekler ve beş dakika sonra yeniden denenir.

İletiye güvenip tabloya bakmayı bırakmayın: haftada bir "Açık kayıtlar" sorgusunu çalıştırın. Adresini kodla doğrulamamış
hesapsız başvuru için ileti gitmez, ama süresi başvuru anından işler; sorgu onları da gösterir.

## E-postayla ya da postayla gelen başvuru

`teknoloji@kulular.com` kutusuna, KEP'e ya da posta adresine gelen başvuru ve kaldırma talebi veri tabanına girmez: elle
kayıt ekranı yoktur, "Açık kayıtlar" sorgusu onları göstermez ve hatırlatma iletisi gitmez. Süreler yine aynıdır ve
başvurunun bize ulaştığı günden işler.

1. Kutu her gün okunur. Gelen talebe alındığı yazılır.
2. Geliş günü, talep türü, 72 saatlik ve 30 günlük son gün, karar, gerekçe ve cevap günü şirketin erişimi sınırlı kaydına
   yazılır; depoya, sohbete ve bu runbook'a yazılmaz. Kaydın yerini Tarık belirler.
3. İlk yayında gizlenecek içerik rehber ya da sabit bir sayfadır; ekranı yoktur, metin kodda değiştirilip dağıtılır
   (`dagitim.md`). 72 saatlik söz buna göre planlanır.

## İlk yönetici

Yönetim uçları passkey ile açılmış oturum ve o oturumda onaylanmış doğrulama uygulaması kodu ister. Sıra önemlidir: rol
verildikten sonra güvenlik ayarları yalnız bu iki etkenle değişir, bu yüzden önce etkenler kurulur.

1. Yayın alan adında `/kayit` ile hesap açın, e-posta adresini doğrulayın. Passkey alan adına bağlıdır: prova alan adında
   kurulan passkey yayında çalışmaz.
2. `/hesap/guvenlik`: passkey ekleyin (bir de yedek cihazda), iki adımlı doğrulamayı açın, yedek kodları parola yöneticisine
   koyun.
3. Sunucuda rolü verin. Önce hesabın iki etkeni de olduğunu görün, sonra ekleyin:

   ```bash
   db() { docker exec -i "$(docker ps -q --filter label=kazuist.service=postgres)" psql -X -U kazuist -d kazuist -v ON_ERROR_STOP=1 "$@"; }
   read -r -p "Hesabın e-postası: " eposta
   db -v eposta="$eposta" <<'SQL'
   select u.id, u.email_verified, u.two_factor_enabled, count(p.id) as passkey
   from users u left join passkeys p on p.user_id = u.id
   where u.email = lower(:'eposta') and u.deleted_at is null group by u.id;
   SQL
   ```

   Satır tek, `email_verified` ve `two_factor_enabled` `t`, `passkey` en az 1 ise:

   ```bash
   db -v eposta="$eposta" <<'SQL'
   begin;
   insert into user_roles (user_id, role_id)
     select id, 'yonetici' from users where email = lower(:'eposta') and deleted_at is null
     on conflict do nothing;
   insert into audit_log (action, subject_type, subject_id, reason)
     select 'user.role_granted', 'user', id::text, 'ilk yonetici, sunucudan'
     from users where email = lower(:'eposta') and deleted_at is null;
   commit;
   SQL
   ```

4. Çıkış yapın, passkey ile girin, `/hesap/guvenlik` sayfasındaki "Yönetici onayı" kutusuna uygulamadaki kodu yazın. Onay
   bir saat geçerlidir.
5. Deneme: `/hesap/yonetim/kaldirma` açılmalı.

Rolü almak: aynı adresle `delete from user_roles where role_id = 'yonetici' and user_id = (...)`.

## Açık kayıtlar

```bash
db <<'SQL'
select k.id as basvuru, k.kind as tur, k.status as durum, k.reply_channel as kanal, k.due_at::date as son_gun, q.id as kuyruk
from kvkk_requests k
left join review_queue q on q.subject_type = 'kvkk_request' and q.subject_id = k.id and q.decision is null
where k.status in ('dogrulama_bekliyor', 'alindi', 'inceleniyor') order by k.due_at;
select id as talep, kind as tur, status as durum, hide_due_at as gizleme_son_an, due_at::date as son_gun
from takedown_requests where status <> 'sonuclandi' order by hide_due_at;
SQL
```

`dogrulama_bekliyor`: başvuran adresine gelen kodu girmemiştir. Kimliği doğrulanmamış kişiye kişisel veri verilmez;
kayıttaki adrese başvurunun alındığı ve doğrulamanın eksik olduğu yazılır, karar Tarık'ındır.

## KVKK başvurusunu okuma

KVKK başvuruları için ekran yoktur; kayıt sunucudan okunur. Çıktı kişisel veridir: ekran görüntüsü alınmaz, dosyaya ya da
sohbete yapıştırılmaz, depoya yazılmaz.

```bash
read -r -p "Başvuru numarası: " no
db -x -v no="$no" <<'SQL'
select kind, relation, detail, reply_channel, contact_email, requester_name, nationality, address, phone, received_at, due_at
from kvkk_requests where id = :'no';
SQL
```

Hesapsız başvuruda kimlik numarası şifrelidir. Yalnız kişiyi doğrulamak gerekiyorsa açılır; anahtar web kabından çıkmaz:

```bash
db -At -v no="$no" <<'SQL' | docker exec -i "$(docker ps -q --filter label=kazuist.service=web)" node -e '
  const [v, iv, tag, ct] = require("fs").readFileSync(0, "utf8").trim().split(".").map((x, i) => (i ? Buffer.from(x, "base64url") : x));
  if (v !== "v1") { console.error("kimlik numarasi yok"); process.exit(1); }
  const d = require("crypto").createDecipheriv("aes-256-gcm", Buffer.from(process.env.PII_ENCRYPTION_KEY, "base64"), iv);
  d.setAuthTag(tag); console.log(Buffer.concat([d.update(ct), d.final()]).toString("utf8"));'
select identity_enc from kvkk_requests where id = :'no';
SQL
```

## KVKK başvurusunu cevaplama

1. Talebi karşılayın. Hesap sahibinin bilgi ve indirme isteği için `/hesap/verilerim`; silme isteği için kişi hesabını
   kendisi silebilir. Silme sunucudan elle yapılmaz, geri dönüşü yoktur ve Tarık'ın onayını ister.
2. Cevabı başvuranın seçtiği kanaldan yazın (`reply_channel`): `eposta` ise `contact_email` adresine kurumsal kutudan,
   `posta` ise `address` adresine. Başka bir adrese kişisel veri gitmez. Ret gerekçeli olur ve Kurul'a şikâyet hakkını
   söyler (m.13/3, m.14).
3. Kaydı kapatın. Yönetici oturumu açık ve "Yönetici onayı" verilmişken, yayın alan adındaki bir sayfada tarayıcı konsoluna
   yazın (`<kuyruk>` "Açık kayıtlar" çıktısındaki `kuyruk` değeridir):

   ```js
   await fetch('/api/v1/admin/queues/kvkk-requests/<kuyruk>/decision', {
     method: 'POST',
     headers: { 'content-type': 'application/json' },
     body: JSON.stringify({ decision: 'onay', note: 'Cevap e-postayla gönderildi.' }),
   }).then((r) => r.status);
   ```

   200 kapandı demektir. `onay` kabul, `ret` ret, `duzelt` "inceleniyor" yapar ve kaydı açık bırakır. `note` cevabın
   özetidir; içine kişisel veri yazılmaz, denetim kaydına da geçer. Yanıt 403 ise passkey girişi ya da yönetici onayı
   eksiktir.
4. "Açık kayıtlar" sorgusunda satırın gittiğini görün.

## Kaldırma talebi

`/hesap/yonetim/kaldirma` ekranından yürür: önce geçici gizleme (72 saat içinde), sonra kesin karar. Talep edene cevap
ekrandan gitmez; adres kayıttan okunur ve kurumsal kutudan yazılır:

```bash
read -r -p "Talep numarası: " no
db -x -v no="$no" <<'SQL'
select kind, status, target_type, target_id, requester_name, reason, rights_info, contact_email, hide_due_at, due_at
from takedown_requests where id = :'no';
SQL
```

## Tarık'tan gerekenler

- `STAFF_NOTICE_EMAIL`: Coolify > kaynak > Environment Variables. Her gün okunan bir kurumsal kutu olmalı.
- İlk yönetici hesabı: yukarıdaki adım 1 ile 5.
- E-postayla gelen başvuruların kaydının nerede tutulacağı ve kimin okuyacağı.
