# Yedekleme ve geri yükleme

Kaynak: plan.md 14.7, siteyarat.md 18, ADR-0033 ön koşul 4 ("yedek sunucu dışındadır ve geri yükleme yayından önce
bir kez denenmiştir; aynı sunucudaki yedek yedek sayılmaz"), yol haritası 2.1. Yedek alınmamış sistem tamamlanmış
sayılmaz; başarılı yedek kaydı geri yüklenebilirlik kanıtı değildir.

Yedek sağlayıcısı 25 Aralık 2026'da seçilmiş değil. Bu belge sağlayıcıdan bağımsızdır: SFTP veren bir depo ya da S3 uyumlu
bir kova yeterlidir. Seçim ölçütleri en altta, "Tarık'tan gerekenler" bölümündedir.

## Düzen

| Ne | Nasıl | Sıklık | Etiket |
|---|---|---|---|
| PostgreSQL ve roller | `pg_dump --format=custom --compress=0`, `pg_restore --list` ile denetim, `pg_dumpall --globals-only --no-role-passwords`; sonra restic | 6 saatte bir (03, 09, 15, 21, Europe/Istanbul) | `postgres` |
| Silme listesi | Silinmesi istenen hesapların kimlik numarası ve iki tarih; ad ve e-posta yok | 15 dakikada bir, değiştiyse; ayrıca her yedekte | `deletions` |
| Coolify yapılandırması | `/data/coolify/source/.env` (APP_KEY) ve `/data/coolify/backups` | her yedekte | `coolify` |
| Ham arşiv | `/srv/kazuist/raw-store`; ilk yayında kapalı (`KAZUIST_BACKUP_RAW_STORE=0`), worker-py açılınca `1`. Kapalıyken klasörde dosya varsa yedek hata verir | her yedekte | `raw-store` |
| Valkey | Yedeklenmez: her anahtarın süresi en çok bir gün. Yeniden başlatmada AOF (`valkeydata`) korur; sunucu kaybında sayaçlar sıfırdan başlar | yok | yok |
| Model klasörleri | Yedeklenmez; `eval/anon/export_ner.py` ve `eval/embed/hazirla.py` ile yeniden üretilir | yok | yok |

| Betik (`infra/backup/`) | İş |
|---|---|
| `backup.sh` | Yedek, saklama, günlük temizlik. Alt komutlar: `init`, `deletions`, `reopened`, `expire`, `snapshots` |
| `restore-test.sh` | Geri yükleme testi; canlıya dokunmaz |
| `restore.sh` | Canlı veritabanının yerine geri yükler ve silinen hesapları yeniden siler. Yıkıcıdır, Tarık onayı ister |
| `retention-test.sh` | Saklama süresinin testi; geçici depoda haftaları benzetir. CI her PR'da koşar |
| `disk-check.sh` | Disk, inode, yedek yaşı, silme listesinin yaşı ve en eski yedeğin yaşı |

restic resmî imajından çalışır (`restic/restic:0.19.1`, BSD-2-Clause, özet `lib.sh` içinde sabit); sunucuya Docker dışında
bir şey kurulmaz. Kurtarma noktası (RPO) veritabanı için en çok 6 saat, silme istekleri için 15 dakikadır. Kurtarma süresi
(RTO) hedefi yeni bir sunucuda 4 saattir; ölçülmedi. Daha kısa RPO için WAL arşivi ayrı bir iştir; eşik
`docs/uzmanlik/altyapi.md`, "Yedek" bölümündedir.

## Saklama: hiçbir yedek 30 günü geçmez

`gizlilik.md` silinen verinin yedekte en çok 30 gün kalacağını söyler. Süre dört parçadan oluşur ve toplamı betikte
denetlenir:

| Parça | Gün | Nereden gelir |
|---|---|---|
| Bir yedeğin en uzun ömrü | 21 | `KAZUIST_BACKUP_KEEP_DAYS`; son 4 yedek, 7 günlük, 3 haftalık. 21 günü dolan her yedek etiketi ne olursa olsun silinir |
| Bekleme payı | 2 | Sonraki yedeğe kadar 6 saat ve günde bir çalışan `prune` |
| Sağlayıcının kendi kopyaları | en çok 7 | `KAZUIST_BACKUP_PROVIDER_DAYS`: depo anlık görüntüsü, kova sürümleme, çöp kutusu. Öntanımı yoktur, sağlayıcının belgesinden okunup yazılır |
| Toplam | en çok 30 | Aşarsa `backup.sh` yedek almadan hata verir |

- `forget` yalnız kaydı siler, veri `prune` ile gider. Bu yüzden `prune` haftada bir değil günde birdir ve `--max-unused 0`
  ile çalışır; restic'in öntanımı kullanılmayan verinin %5'ini depoda bırakır.
- restic'in `--keep-*` kuralları etiketin en yeni yedeğine göre sayar. Artık alınmayan bir etiketin son kopyası bu kurallarla
  sonsuza kadar kalırdı; 21 gün sınırı bu yüzden saatle ölçülür.
- Temizlik yedekten ayrı da çalışır: `kazuist-expire.timer` her gün `backup.sh expire` koşar. Yedek arızalıyken de süresi
  dolan yedekler gider.
- Son veritabanı yedeği hiçbir zaman kendiliğinden silinmez. Yedek haftalarca alınamazsa betik onu tutar ve hata verir;
  `disk-check.sh` en eski yedek 22 günü geçince uyarır. Silme listesi de o yedek durdukça kayıtlarını tutar.
- Başka yere alınan her kopya aynı süreye bağlıdır: sunucu sağlayıcısının otomatik sunucu yedeği, elle alınan sunucu
  anlık görüntüsü, aylık dış kopya. Otomatik sunucu yedeği açılmaz; anlık görüntü iş bitince, en geç 7 günde silinir.

## Silinen hesaplar

Hesap silme isteği hesabı hemen kapatır, oturumları bitirir ve 14 gün sonrasına `account.purge` işi koyar
(`ACCOUNT_PURGE_GRACE_DAYS`). Yedek geri yüklenince:

| İstek ne zaman geldi | Geri yüklemeden sonra |
|---|---|
| Yedekten önce | Bir şey gerekmez: kapalı hesap ve silme işi veritabanıyla geri gelir, worker-node zamanı gelince siler |
| Yedekten sonra (silinmiş ya da bekliyor) | Hesap yedekte açık görünür. `restore.sh` silme listesindeki hesapları uygulama açılmadan yeniden kapatır, oturumlarını siler ve silme işini ilk tarihiyle yeniden kuyruğa koyar |

Liste veritabanının dışında, `/var/lib/kazuist-backup/deletions.tsv` dosyasında ve restic deposunda durur. Bir kayıt silme
tamamlandıktan 23 gün sonra listeden düşer; o günden sonra hesabı geri getirebilecek yedek kalmamıştır (daha eski bir son
yedek duruyorsa kayıt da onunla birlikte kalır). Her yüklemeden önce
depodaki son listeyle birleştirilir; eski bir sunucu listesi yenisinin yerine geçemez.

Listedeki bir hesap veritabanında açık görünürse `disk-check.sh` `deleted-account-active` uyarısı verir. İki nedeni olur:

- Sunucu eski bir sağlayıcı anlık görüntüsüne döndürülmüştür. Uygulamalar durdurulur ve `restore.sh` çalıştırılır; betik son
  veritabanı yedeğini ve depodaki listeyi uygular.
- Hesap veritabanında elle yeniden açılmıştır. Listeden çıkarılır, yoksa sonraki geri yüklemede silinir:
  `/opt/kazuist/infra/backup/backup.sh reopened <hesap numarası>`.

Kullanıcının giriş sayfasında kendi açtığı hesap (silme isteğinden sonraki 14 gün) listeden kendiliğinden düşer: sunucu
denetim kaydına `user.deletion_cancelled` yazar, sonraki `backup.sh deletions` (15 dakikada bir) hesabı listeden çıkarır.
Bu iki adım arasında geri yükleme yapılırsa hesap yeniden kapanır; sahibi aynı yolla yine açar.

Bu düzenin kapsamadıkları, geri yüklemeden sonra elle bakılır ve olay kaydına yazılır:

- Sunucu birdenbire kaybolursa son 15 dakikadaki silme istekleri listede olmayabilir.
- Yedekten sonra tek tek silinen `/kazu` belgeleri, geri çekilen kampanya izni ve elle karşılanan KVKK başvuruları geri
  gelir ya da kaybolur. KVKK başvuruları için kutudaki yazışma, öbürleri için kullanıcıya duyuru gerekir.
- Yedek anında kuyrukta bekleyen bir bildirim ikinci kez gidebilir.

## Şifreleme ve konum

- restic istemci tarafında şifreler (AES-256 ve Poly1305, restic tasarım belgesi). Sağlayıcı düz veri görmez; aktarım SFTP
  (SSH) ya da HTTPS üzerindedir.
- Parola `/etc/kazuist/restic-password` (root, 600) ve Kulular parola yöneticisinde durur. Parola kaybolursa bütün yedekler
  okunamaz.
- Hedef AB'de ya da Türkiye'de olur (ADR-0030 madde 2; aktarım dayanağı `docs/kvkk/aktarim.md`). Sunucuyla aynı hesapta
  olması hesabın kapanmasına karşı korumaz; ayrı sağlayıcı tercih edilir.
- Ele geçirilen sunucu depoyu silebilir. Sağlayıcının anlık görüntüsü ya da sürümlemesi buna karşı korur ve süresi yukarıdaki
  bütçeye yazılır: 3 ile 7 gün arası önerilir.

## Kurulum (sunucuda, root)

Ön koşul: `ilk-kurulum.md` adım 3 (`/opt/kazuist` kopyası), çalışan yığın ve yedek hedefi.

1. Klasörler ve depo parolası. Parola sunucuda üretilir, ekrana basılmaz.

   ```bash
   install -d -m 700 /etc/kazuist /etc/kazuist/ssh
   openssl rand -base64 48 > /etc/kazuist/restic-password && chmod 600 /etc/kazuist/restic-password
   ```

2. Yalnız SFTP hedefinde: SSH anahtarı ve yapılandırma. `<...>` değerleri sağlayıcının panelinden okunur.

   ```bash
   ssh-keygen -t ed25519 -N '' -C kazuist-backup -f /etc/kazuist/ssh/id_ed25519
   cat >/etc/kazuist/ssh/config <<'SSH'
   Host yedek
     HostName <sunucu adı>
     User <kullanıcı>
     Port <port>
     IdentityFile ~/.ssh/id_ed25519
     UserKnownHostsFile ~/.ssh/known_hosts
     StrictHostKeyChecking yes
     ServerAliveInterval 60
     ServerAliveCountMax 240
   SSH
   chmod 600 /etc/kazuist/ssh/config
   ssh-keyscan -p <port> <sunucu adı> > /etc/kazuist/ssh/known_hosts
   ssh-keygen -lf /etc/kazuist/ssh/known_hosts      # parmak izi sağlayıcının belgesindekiyle aynı olmalı
   cat /etc/kazuist/ssh/id_ed25519.pub              # açık anahtar; sağlayıcının paneline eklenir
   ```

3. Ortam dosyası:

   ```bash
   cp /opt/kazuist/infra/backup/backup.env.example /etc/kazuist/backup.env && chmod 600 /etc/kazuist/backup.env
   nano /etc/kazuist/backup.env
   ```

   `RESTIC_REPOSITORY` (SFTP: `sftp:yedek:kazuist-restic`; S3: `s3:https://<uç>/<kova>/kazuist-restic` ve AWS adlı üç
   değer), `KAZUIST_BACKUP_PROVIDER_DAYS` ve izleme adresleri doldurulur. `KAZUIST_BACKUP_RAW_STORE=0` kalır.

4. Depo ve ilk yedek; son satır `"msg":"done"` olmalı:

   ```bash
   /opt/kazuist/infra/backup/backup.sh init
   /opt/kazuist/infra/backup/backup.sh
   /opt/kazuist/infra/backup/backup.sh snapshots
   ```

5. Zamanlayıcılar:

   ```bash
   ln -sf /opt/kazuist/infra/backup/systemd/kazuist-* /etc/systemd/system/
   systemctl daemon-reload
   systemctl enable --now kazuist-backup.timer kazuist-expire.timer kazuist-deletions.timer kazuist-disk-check.timer
   systemctl list-timers 'kazuist-*'                 # dört satır
   ```

6. Geri yükleme testi (aşağıda). Geçmeden kurulum bitmiş sayılmaz.

`/opt/kazuist` betikleri depodan günceller: `git -C /opt/kazuist pull --ff-only` (betik değiştiğinde ve ayda bir).

## Elle yedek (migration ya da büyük değişiklik öncesi)

```bash
systemctl start kazuist-backup.service
journalctl -u kazuist-backup.service -n 20 --no-pager     # son satır "msg":"done"
/opt/kazuist/infra/backup/backup.sh snapshots | tail -5
```

## Geri yükleme testi

Yayından önce bir kez, sonra üç ayda bir ve her büyük şema değişikliğinden sonra. Sonuç
`docs/runbook/geri-yukleme-<YYYY-AA-GG>.md` dosyasına yazılır (yalnız sayılar ve süreler; kişisel veri yok).

```bash
KAZUIST_RESTORE_SMOKE_SQL=/opt/kazuist/infra/scripts/db-smoke.sql /opt/kazuist/infra/backup/restore-test.sh 2>&1 | tee /root/geri-yukleme.log
```

Betik şunları yapar ve biri geçmezse sıfırdan farklı kodla çıkar:

1. Son `postgres` yedeğini `--verify` ile geçici klasöre indirir, yedek anında yazılan `SHA256SUMS` ile karşılaştırır.
2. Aynı imajdan ağsız ve bellek sınırlı (`KAZUIST_RESTORE_MEM`, 8 GB sunucuda 1 GB) geçici bir konteyner açar;
   `pg_restore --exit-on-error --single-transaction` ile yükler ve `ANALYZE` çalıştırır.
3. Migration ve tablo sayısını, uzantıları, defter dengesini, ana tabloların satır sayılarını (canlıyla yan yana) ve
   `db-smoke.sql`'i denetler; silme listesini uygular ve listedeki hiçbir hesabın açık kalmadığını doğrular.
4. Ham arşiv açıksa son `raw-store` yedeğini indirir, en çok 50 dosyayı canlı klasörle karşılaştırır.
5. Süreleri ve yedeğin yaşını (`snapshot_age_seconds`) yazar; konteyneri ve indirilen her dosyayı siler.

Başarısız geri yükleme testi yayın kapısını kapatır.

CI her PR'da aynı betikleri gerçek PostgreSQL ve yerel restic deposuyla koşar: yedek ve test, saklama benzetimi
(`retention-test.sh`) ve boş birimlere felaket kurtarma (`infra/scripts/launch-rehearsal.sh`). Bu, betiklerin kanıtıdır;
sunucudaki ilk test ayrıca yapılır.

## Felaket kurtarma (sunucu kaybı)

Tarık onayıyla. Sıra değiştirilmez: `restore.sh` bitmeden uygulama açılırsa silinmiş bir hesap giriş yapabilir.

1. `ilk-kurulum.md` adım 0 ile 5 arası: yeni sunucu, Coolify ve ilk Deploy (`KAZUIST_IMAGE_TAG` son sağlıklı sha). Alan
   adı bu aşamada yeni sunucuya çevrilmez.
2. Parola yöneticisinden `/etc/kazuist/restic-password` ve `backup.env` yazılır. SFTP'de yeni SSH anahtarı üretilip
   sağlayıcıya eklenir. Zamanlayıcılar henüz açılmaz.
3. Geri yükleme:

   ```bash
   /opt/kazuist/infra/backup/backup.sh snapshots
   KAZUIST_RESTORE_CONFIRM=kazuist /opt/kazuist/infra/backup/restore.sh        # ya da sonuna bir postgres yedeğinin kimliği
   ```

   Betik uygulamaları durdurur, silme listesini depodan alır, yedeği indirip doğrular, veritabanını değiştirir ve listeyi
   uygular. Son iki satır `"msg":"deletions applied again"` ve `"msg":"done"` olmalı. Yarıda kalırsa uygulamalar kapalı
   kalır ve yedek işleri `restore-pending` işaretiyle durur; betik yeniden çalıştırılır.
4. Ham arşiv açıksa (yalnız tam yığın):

   ```bash
   bash -c '
   . /opt/kazuist/infra/backup/lib.sh
   RESTIC_MOUNTS=(-v /srv/kazuist:/restore)
   restic_run restore latest --tag raw-store --host kazuist --target /restore --verify
   cp -a /srv/kazuist/backup/raw-store/. /srv/kazuist/raw-store/ && chown -R 10001:10001 /srv/kazuist/raw-store
   rm -rf /srv/kazuist/backup
   '
   ```

5. Coolify > Redeploy. Sonra `dagitim.md` doğrulamaları, elle yedek, zamanlayıcılar (Kurulum adım 5) ve DNS (onayla).
6. Süre, kayıp aralığı, yeniden kapatılan hesap sayısı ve yukarıdaki "kapsamadıkları" maddeleri olay kaydına yazılır.

## İzleme

`disk-check.sh` 5 dakikada bir son başarılı yedeğin yaşını (8 saat), silme listesinin yaşını (2 saat), en eski yedeğin
yaşını (22 gün) ve diski denetler; `backup.sh` her başarıda ve hatada ayrı ping gönderir. Dış izleme servisi ping
gelmeyince de uyarır (`izleme.md`).

## Tarık'tan gerekenler

1. Yedek hedefini seçin. Aranan: SFTP (SSH anahtarıyla) ya da S3 uyumlu kova; AB ya da Türkiye konumu; veri işleme
   sözleşmesi; silinen dosyayı kaç gün tuttuğu yazılı ve en çok 7 gün; başlangıçta 50 GB (tahmin). Aday ve fiyatlar
   `docs/uzmanlik/altyapi.md`, "Storage Box ve restic" bölümünde. Ödeme sizindir.
2. Seçince bana sağlayıcının adını, konumunu, kullanıcı adını ve silinen dosyayı tutma süresini yazın (gizli değildir).
   Parola ve anahtarı yazmayın; onları sunucu terminaline kendiniz girin.
3. `/etc/kazuist/restic-password` içeriğini sunucuda `cat` ile görüp Kulular parola yöneticisine kaydedin.
4. İlk geri yükleme testinin raporunu onaylayın.
