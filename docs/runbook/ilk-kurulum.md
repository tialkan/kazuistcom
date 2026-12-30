# İlk kurulum: boş Ubuntu 24.04 sunucusundan kapalı provaya ve yayına

Kaynak: ADR-0030, ADR-0033 (tek sunucu, staging yok, kapalı prova), ADR-0004 (Cloudflare DNS only), plan 5.6, 14.3,
14.4, 14.9; siteyarat.md 6-9, 12-13, 15-20. Coolify belgesi 15 Kasım 2026'da okundu:
https://coolify.io/docs/get-started/installation, https://coolify.io/docs/knowledge-base/server/firewall,
https://coolify.io/docs/knowledge-base/docker/compose, https://coolify.io/docs/knowledge-base/docker/registry.
Ara katman ve dinamik yapılandırma sayfaları 30 Aralık 2026'da okundu:
https://coolify.io/docs/knowledge-base/proxy/traefik/custom-middlewares,
https://coolify.io/docs/knowledge-base/proxy/traefik/dynamic-config.
Kurulum günü bu sayfalar yeniden okunur; eski blog komutları kullanılmaz.

İlk yayın hesapsızdır ve "Hesapsız kurulum" bölümünden kurulur. Belgenin geri kalanı hesaplı düzenindir.

Sunucu 30 Aralık 2026'da henüz alınmadı. İlk yayının sunucu tipi ve fiyatı "Tarık'tan gerekenler" bölümündedir. Hesaplı düzen
daha büyük sunucu ister: 4 vCPU, 8 GB RAM, 160 GB disk (`infra/docker-compose.launch.yml`; `docs/uzmanlik/altyapi.md`, "Sunucu").

## Hesapsız kurulum (ilk yayın, ADR-0049)

İlk yayın bu yoldan kurulur. Aşağıdaki "Ne çalışır" ile 3, 4, 5 ve 6. bölümler hesaplı yığını (`docker-compose.launch.yml`)
anlatır ve hesap açılınca geçerlidir; hesapsız kurulumda yalnız burada adı geçen parçaları kullanılır.

Yığın: `infra/docker-compose.hesapsiz.yml`. İki kap: `web` (1 GB) ve `maintenance` (64 MB). Veri tabanı, Valkey, işçi, e-posta,
veri birimi, yedek ve gizli değer yoktur. Hesap bu dosyada panelden açılamaz (`KAZUIST_HESAP: '0'` sabittir).

### Kim, hangi sırayla

"Tarık" satırları yalnız onun yapabileceği işlerdir; tam adresleri ve menüleri belgenin sonundaki "Tarık'tan gerekenler" sayfasındadır.
Öbürlerini orkestra yapar. Bir satır doğrulanmadan sonrakine geçilmez.

| Sıra | Kim | İş |
|---|---|---|
| 1 | Orkestra | Yayımlanacak imaj hazır (adım 1) |
| 2 | Tarık | Sunucu ve güvenlik duvarı (Tarık 2) |
| 3 | Orkestra | Temel güvenlik ve Coolify (adım 2) |
| 4 | Tarık | Coolify yönetici hesabı ve API anahtarı (Tarık 3) |
| 5 | Tarık | DNS yedeği ve `prova` kaydı (Tarık 4) |
| 6 | Orkestra | Kaynak, bakım sayfası, Deploy, denetim (adım 3 ile 7) |
| 7 | Orkestra, Tarık | Kapalı prova (bölüm 7); metin onayı (Tarık 5) |
| 8 | Orkestra | İkinci sürüm ve geri dönüş denemesi ("Geri dönüş") |
| 9 | Tarık, orkestra | Yayın günü (bölüm 8), her onay ayrı (Tarık 7) |

### Adımlar

1. **İmaj.** Provaya çıkacak commit main'dedir, CI'daki `publish` işi yeşildir ve üniversite kurallarını sayfaya bağlayan değişikliği
   (PR #218) içerir; 30 Aralık 2026'da main'in son imajı (b6eb46c9) içermiyordu. İki imaj da girişsiz okunabilmelidir, sunucuya token
   konmaz:

   ```bash
   git fetch origin && sha=$(git rev-parse origin/main)
   git cat-file -e "${sha}:apps/web/scripts/kurum-paketi.ts" && git show "${sha}:apps/web/next.config.ts" | grep -c lansman   # 1 ya da üstü
   gh run list --branch main --workflow ci --limit 3          # bu commit: completed, success
   for i in web maintenance; do
     t=$(curl -fsS "https://ghcr.io/token?scope=repository:tialkan/kazuist-${i}:pull" | jq -r .token)
     curl -fsS -H "Authorization: Bearer $t" -H 'Accept: application/vnd.oci.image.index.v1+json' \
       "https://ghcr.io/v2/tialkan/kazuist-$i/manifests/$sha" | jq -c "[\"$i\", .manifests[].platform.architecture]"
   done                                                       # ikisinde de amd64 ve arm64 ("unknown" kaynak kaydıdır)
   ```

   Arm sunucuda (CAX21) geri dönülecek önceki sürüm de arm64 taşımalıdır; CI'a `arm64` işi eklenmeden önceki imajlar yalnız amd64'tür.

2. **Temel güvenlik ve Coolify:** bölüm 1 ve 2 aynen. "Erişim günlüğü: kapalı" denetimi `kapalı` yazmalı; bu denetim her Coolify
   güncellemesinden sonra yinelenir.
3. **DNS görünüyor mu:** sunucu dışından `dig +short prova.kazuist.com @1.1.1.1` yalnız sunucunun IP'sini yazmadan devam edilmez:
   sertifika bu kayıtla alınır.
4. **Kaynak** (henüz Deploy yok): Projects > New: `kazuist`, ortam `production`. Add Resource > Public Repository:

   | Alan | Değer |
   |---|---|
   | Repository URL | `https://github.com/tialkan/kazuistcom` |
   | Branch | `main` |
   | Build Pack | Docker Compose |
   | Base Directory | `/` |
   | Docker Compose Location | `/infra/docker-compose.hesapsiz.yml` |
   | Domains > web | provada `https://prova.kazuist.com:3000`; yayın günü bölüm 8 |

   Environment Variables; hiçbiri gizli değildir:

   | Değişken | Provada | Yayında |
   |---|---|---|
   | `KAZUIST_IMAGE_TAG` | 1. adımdaki tam sha; boş bırakılmaz (boşken `main` etiketi iner) | provadan geçen sha |
   | `KAZUIST_ENV` | `staging` | `production` |
   | `APP_URL` | `https://prova.kazuist.com` | `https://kazuist.com` (sonunda eğik çizgi yok) |
   | `KAZUIST_DIZIN` | boş | boş: arama motorlarına kapalı; `1` ayrı bir onayla (bölüm 8) |
   | `KAZUIST_KAZU_YORUM` | boş | boş: yorum "deneme" etiketiyle açık; `0` kapatır |

   `KAZUIST_HESAP` ve `KAZUIST_MODULLER` girilmez: ikisi de dosyada sabittir, paneldeki değer onları değiştirmez.
5. **Bakım sayfası, Deploy'dan önce:** bölüm 4, "Bakım sayfası"; `HOST` yerine `prova.kazuist.com`. Dosya eksikken Deploy yapılırsa
   site açılmaz: web'in etiketi bu dosyadaki ara katmanı ister ve Traefik, ara katmanı olmayan yönlendiriciyi kurmaz (404).
6. **Deploy**, sonra sunucuda:

   ```bash
   docker ps --format '{{.Names}}\t{{.Status}}' | grep -E 'web|maintenance'      # ikisi healthy; başka Kazuist kabı yok
   docker volume ls                                                            # Kazuist'e ait birim yok
   web=$(docker ps -q --filter label=kazuist.service=web)
   docker logs "$web" 2>&1 | tail                                              # yalnız Next.js açılış satırları
   docker exec "$web" sh -c 'grep -rlF anadolu-yonetmelik apps/web/.next/static/chunks | wc -l'   # 0 değilse geçer: üniversite kuralları
   docker inspect -f '{{json .Config.Labels}}' "$web" | grep -o 'routers[^"]*middlewares":"[^"]*kazuist-maintenance@file'   # en az bir satır
   docker exec coolify-proxy wget -qO- http://maintenance:8080/healthz         # ok
   ```

   Kurallar için 0 çıkarsa durulur: öğrenci üniversitesini seçince kuralları göremez. Dosyalar derlemede üretilir
   (`apps/web/scripts/kurum-paketi.ts`) ve depoda durmaz.

   Bir kez daha Deploy yapılır ve son iki komut yinelenir: kap adları her dağıtımda değişir, `maintenance` adı değişmemelidir.
   Bu ad çözümü Coolify 4.7.13 kaynağından okundu, gerçek sunucuda henüz denenmedi.
7. **Dışarıdan doğrulama: provada ilk koşulacak komut.** İzinli IP'den, deponun `KAZUIST_IMAGE_TAG` commit'indeki kopyasında. Çerez,
   dış istek, başlıklar, kapalı uçlar, sürüm, arama motorlarına kapalılık, TLS, hukuki sayfalar ve taslağın geri gelmesi denenir; hesap
   açmaz, sitede iz bırakmaz:

   ```bash
   # bir kez: betiğin tarayıcısı ve compose satırı için PyYAML (Docker olan makinede gerekmez)
   pnpm --dir tests/e2e install --ignore-workspace && pnpm --dir tests/e2e exec playwright install chromium
   python3 -c 'import yaml'
   git fetch origin
   node infra/scripts/yayin-denetimi.mjs https://prova.kazuist.com --surum <KAZUIST_IMAGE_TAG>
   curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://prova.kazuist.com/lansman    # 307 ve ana sayfa
   ```

   Her satır geçti, geçmedi ya da ölçülemedi yazar; yalnız hepsi geçince çıkış kodu 0'dır. **İlk koşuda beklenen:** 11 satır geçti,
   `metin` geçmedi, çıkış kodu 1. `metin`, künyedeki açık yer tutucuları sayar ve Tarık metinleri tamamlayana kadar kalır; kurulumu
   durdurmaz, yayını durdurur. Başka bir satır kalırsa kurulumda sorun vardır.
8. Bölüm 7: kapalı prova ve yayın kontrol listesi. 1. satır bakım sayfasını da dener.

### Paneli orkestra kullanırken

4 ile 6. adımlar panelden ya da API ile yapılır. Anahtar `~/Desktop/kazuist-coolify.txt` dosyasından okunur, komut satırına ve çıktıya
yazılmaz; adres, tünel açıkken `http://localhost:8000/api/v1`. Uçlar 4.7.13'ün `openapi.json` dosyasından okundu (30 Aralık 2026),
gerçek kurulumda denenmedi. API çalışmazsa 4 ile 6. adımlardaki panel girişlerini Tarık yapar, çünkü paneldeki tek hesap onundur; orkestra
alan alan söyler.

| İş | Uç |
|---|---|
| Sunucu ve proje kimliği | `GET /servers`; `POST /projects` (`name`) |
| Kaynak | `POST /applications/public`: `build_pack=dockercompose`, `docker_compose_location`, `docker_compose_domains: [{ "name": "web", "domain": ... }]`, `instant_deploy=false` |
| Değişkenler | `PATCH /applications/{uuid}/envs/bulk` |
| Deploy ve sonucu | `POST /deploy?uuid=...`; `GET /deployments/{uuid}` |

Bakım sayfasının dosyası API ile gitmez; SSH ile `/data/coolify/proxy/dynamic/kazuist-maintenance.yaml` olarak yazılır ve panelde
Dynamic Configurations listesinde göründüğüne bakılır.

### Kazu yorumunu kapatma

Kazu yorumu "deneme" etiketiyle açıktır. ADR-0049'un değişiklik notundaki koşul gerçekleşirse aynı gün kapatılır: Coolify'da
`KAZUIST_KAZU_YORUM=0`, Deploy; yeni imaj gerekmez. Yorum bölümü, saklı eski yorumlar ve `/hesap/yz-anahtari` görünmez; yerlerinde
Kazuist'in sabit soruları kalır. Öğrencinin saklı yorumları silinmez, çalışmasında ve yedeğinde durur. Anahtar yalnız eklendiği sekmede
durduğu için sekme kapanınca silinir. Boş değer ya da `1` açar; yanlış yazılmış değer kapatır.

Doğrulama: yukarıdaki komut `--yorum-kapali` ile. `.github/workflows/canli-deneme.yml` içindeki komuta da aynı seçenek eklenir, yoksa günlük
deneme kapalı anahtar sayfası yüzünden kırmızı olur. Yorumu anlatan sabit cümleler kendiliğinden gitmez; listesi ve sahipleri
`docs/istekler/yz-gecidi-yorum-kapali.md`'dedir. O istekler kapatma gününden önce işlenir.

### Geri dönüş

- **Hedef önceki hesapsız imajdır, durağan site değildir.** Yeni sürüm `/kazu` taslağını tarayıcıda yeni yere taşır; eski durağan
  sayfa onu göremez ve öğrenci boş masa görür.
- Yol: Environment Variables > `KAZUIST_IMAGE_TAG`: önceki sha > Save > Deploy. `/api/version` eski commit'i göstermeli. Migration
  ve veri yoktur.
- Yayından önce provada art arda iki hesapsız sürüm dağıtılır: ilki gerçek geri dönüş hedefi olur. İkisi arasında gidip gelinir ve süre
  ölçülür; yeni sürümde yazılmış taslak önceki imajda açılmalıdır. İki sürüm de PR #218'i içerir, yoksa geri dönüş üniversite
  kurallarını götürür. İkinci sürüm, onaylı metinleri taşıyan commit olabilir.
- Durağan sitede yazılmış taslak `prova` adresinde denenemez: tarayıcı kaydı adrese bağlıdır. 30 Aralık 2026'da yerelde, aynı adreste
  önce durağan site sonra yeni sürüm açılarak denendi: ilk ekran "Kaldığınız yerden devam edin" dedi ve metin geri geldi (Chromium).
  Yayın günü bir kez de kazuist.com'da denenir (bölüm 8, adım 5).
- İkisi de bozuksa bakım sayfası ve ileri düzeltme. DNS'i durağan siteye çevirmek son çaredir; o site bunun için 7 gün tutulur.
- Sunucu giderse: yeni sunucu ve bu bölüm baştan. Sunucuda geri yüklenecek bir şey yoktur; öğrencinin çalışması kendi
  tarayıcısında ve indirdiği yedektedir. Boş sunucudan yayına süre provada ölçülür (hedef 1 saat; henüz ölçülmedi).

### İzleme

Aracın yeri ve seçimi `izleme.md`'dedir. Hesapsız yayında yedek, silme listesi, e-posta ve başvuru monitörleri yoktur;
`infra/backup/disk-check.sh` kurulmaz, çünkü yedek yaşını da sorar.

| Kontrol | Nerede | Eşik |
|---|---|---|
| `https://kazuist.com/api/health`, anahtar kelime `"ok"` | Dış servis, 60 sn | 2 ardışık başarısızlık |
| `https://kazuist.com/kazu`, anahtar kelime `Yazmaya başla` | Dış servis, 60 sn | 2 ardışık başarısızlık |
| TLS süresi | Dış servis | 14 gün |
| Disk | Bildirim kanalı yokken haftada bir elle: `df -h /`. Kanal açılınca Coolify > Servers > localhost > Advanced > Notification threshold | %80 |
| Dağıtım | Dağıtımı yapan bakar: Coolify kaynağı > Deployments ve `/api/version`. Coolify e-postası SMTP ister (bölüm 2) | her başarısızlık |
| Tarayıcıda yaz, yenile, geri gelsin; çerez ve dış istek 0 | GitHub Actions `canli-deneme`, saatte bir | her başarısızlık |

Son satır önemlidir: ürün tarayıcıda çalışır, `/kazu` bozulsa da sağlık ucu yeşil kalır. Zamanlanmış iş, depo değişkeni
`CANLI_ADRES` doluysa çalışır; değişken 443 herkese açıldıktan sonra girilir ve site kapanırsa silinir. Elle: Actions > canli-deneme >
Run workflow. GitHub, 60 gün commit almayan depoda zamanlanmış işleri durdurur.

## Ne çalışır, ne kapalı (hesaplı yığın)

| Hizmet | Bellek sınırı | İlk yayında |
|---|---|---|
| postgres | 2 GB | Açık |
| web | 1 GB (Node yığını 512 MB) | Açık |
| worker-node | 512 MB | Açık: e-posta bildirimi, hesap silme |
| valkey | 384 MB | Açık: istek sınırları |
| maintenance | 64 MB | Açık: bakım sayfası |
| migrate | 512 MB | Yalnız dağıtımda, saniyeler sürer |

Sürekli çalışanların toplamı 3.968 MB, migrate ile 4.544 MB'dir. Kalanı işletim sistemi, Docker, Coolify ve Traefik
içindir. Bunlar sınırdır, ölçüm değildir; ölçüm adım 6'dadır.

### Kapalı olanlar

| Kapalı | Neden | Kapalıyken ne olur | Açmak için |
|---|---|---|---|
| worker-py (3 GB) | Sunucuda hukuk derlemi ve model yok | `/yazma` belge denetimi "Denetim hizmeti şu an kullanılamıyor" der; `/ara` sonuç bulmaz; derlem kaydını yeniden maskeleme işi (`anon.run`) kuyrukta bekler | 16 GB sunucu; `/srv/kazuist` klasörleri (adım 3); `KAZUIST_INTERNAL_TOKEN`; Coolify'da Docker Compose Location `/infra/docker-compose.prod.yml`; `backup.env`'de `KAZUIST_BACKUP_RAW_STORE=1`. Birim adları aynı olduğundan veritabanının kalması beklenir, Coolify üzerinde denenmedi; geçişten önce elle yedek alınır |
| Platform yapay zekâsı | İlk yayın yalnız BYOK | Özet ve Kazu, kullanıcının anahtarını ister | `OPENROUTER_API_KEY` ve `AI_DAILY_BUDGET_TRY`; önce hukuki metinler |
| Ödeme | ADR-0029 | Satış ekranı kapalı | `IYZICO_*`; Tarık onayı ve hukuki metinler |
| Hesapta taslak saklama | Hukuki metin onayı bekliyor (ADR-0042) | `/kazu` taslağı tarayıcıda kalır | `KAZUIST_KAZU_HESAP=1` |
| Kampanya iletisi izni (PR #156) | İYS bağlantısı yok | İzin sorulmaz, verilemez; geri çekme çalışır | Panelden açılmaz: iki compose dosyasında sabit `KAZUIST_KAMPANYA_IZNI: '0'`; önce İYS bağlantısı |
| Web Push, iOS bildirimi, Google ve Apple girişi | İlk yayında yok | Seçenek görünmez | `VAPID_*`, `APNS_*`, `GOOGLE_*`, `APPLE_*` |
| Ara, Yazma, `/tespit`, Kaydettiklerim | ADR-0047 | Sayfalar ve uçları 404; hesabın kendi kaydını okuma, indirme ve silme uçları açık | `KAZUIST_MODULLER`: dosyadaki değer `-ara,-yazma,-tespit,-kaydettiklerim`. Biri açılacaksa listeden çıkarılmış hâli girilir; dördü açılacaksa `ara` yazılır (boş bırakmak kapalı tutar) |
| Pratik, Kalemcik, Atıf ağı | ADR-0038 | Sayfalar ve uçları 404 | `KAZUIST_MODULLER`'e adı eklenir |
| GlitchTip, Uptime Kuma, Umami | Bellek; ayrıca izlenen sunucu kendini izleyemez | İzleme dışarıdadır | Bu sunucuda açılmaz (`izleme.md`) |

Kurallar: her adımdan önce mevcut değer okunur ve not edilir. DNS, silme, disk ve erişim değişikliği Tarık'ın açık
onayıyla yapılır. Parola, token ve anahtar sohbete, depoya ve loga yazılmaz; sunucu erişim bilgisi yalnız
`~/Desktop/kazuist-uretim.txt` dosyasındadır. "İstek gönderildi" başarı sayılmaz; her adımın sonunda doğrulama
komutu çalıştırılır.

## 0. Ön koşullar (Tarık)

İlk yayında "Tarık'tan gerekenler" sayfası izlenir; oradan yalnız 3. maddedeki kural tablosu için buraya bakılır. 4. maddedeki ölçüler
hesaplı düzenindir.

1. Sağlayıcı panelinde yeni proje `kazuist` (mevcut `kulular-uretim-01` sunucusuna dokunulmaz, ADR-0030). Hetzner:
   https://console.hetzner.com, yeni proje.
2. SSH anahtarı: yönetici makinesinin ed25519 açık anahtarı. Hetzner'de sunucu formunun "SSH key" bölümünde eklenir; sunucu
   kurulduktan sonra panelden eklenemez.
3. Sağlayıcı güvenlik duvarı, ad `kazuist-uretim`. Hetzner: Firewalls > Create Firewall. Gelen kuralları (Inbound):

   | Port | Kaynak | Not |
   |---|---|---|
   | 22/tcp | yalnız yönetici IP'leri | SSH |
   | 80/tcp | herkes | Let's Encrypt HTTP doğrulaması ve HTTPS yönlendirmesi |
   | 443/tcp | kapalı prova boyunca yalnız yönetici IP'leri; yayın günü herkes | ADR-0033 madde 1, "yalnız izinli IP" |
   | ICMP | herkes | ping |

   8000, 6001, 6002 (Coolify paneli) açılmaz; panele SSH tüneliyle girilir (adım 2). Docker'ın yayımladığı portlar
   ufw'yi atlayabilir (Coolify güvenlik duvarı belgesi); bu yüzden asıl koruma sunucunun dışındaki
   sağlayıcı duvarıdır. Böyle bir duvarı olmayan sağlayıcı seçilmez.
4. Sunucu siparişi: Ubuntu 24.04, 4 vCPU, 8 GB RAM, 160 GB disk; SSH anahtarı ve güvenlik duvarı yukarıdakiler; ad
   `kazuist-uretim-01`; otomatik sunucu yedeği (Backups) kapalı, çünkü kendi saklama süresi vardır (`yedek.md`,
   "Saklama"). Hetzner: Servers > Add Server, Location Nuremberg, Type CPX32. Satın alma ve ödeme Tarık'ındır.
5. IPv4 adresini ve SSH kullanıcısını (`root`) `~/Desktop/kazuist-uretim.txt` dosyasına yazın (`SUNUCU_IP=...`,
   `SSH_USER=root`), `chmod 600`. Dosyaya parola yazılmaz; giriş yalnız anahtarla.

## 1. SSH ve temel güvenlik

Komutlar yönetici makinesinden; IP dosyadan okunur ve ekrana basılmaz.

```bash
set -a; . ~/Desktop/kazuist-uretim.txt; set +a
ssh "$SSH_USER@$SUNUCU_IP" 'cat /etc/os-release | head -2; uname -m; df -h /; df -ih /; free -h; timedatectl'
```

Beklenen: Ubuntu 24.04; CX33 ve CPX22'de `x86_64`, CAX21'de `aarch64` (Coolify ikisini de destekler: kurulum belgesi, "amd64 or arm64");
disk ve RAM sipariş edilenle aynı. Çıktı not edilir (geri dönüş noktası).

Sunucuda (ilk SSH oturumu açık kalır; ikinci bir oturumla denenmeden kapatılmaz):

```bash
apt-get update && apt-get -y upgrade
apt-get -y install ufw unattended-upgrades curl git jq
systemctl is-enabled unattended-upgrades        # enabled beklenir (güvenlik güncellemeleri)

# SSH: yalnız anahtar. Coolify localhost sunucusuna root ve kendi anahtarıyla bağlandığı için root girişi
# "prohibit-password" kalır (parola kapalı, anahtar açık).
cp /etc/ssh/sshd_config /root/sshd_config.yedek
cat >/etc/ssh/sshd_config.d/10-kazuist.conf <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
EOF
sshd -t && systemctl reload ssh
```

İkinci terminalden `ssh root@<IP> true` ile girişin çalıştığını doğrulayın; sonra devam edin.

ufw (sunucu içi ikinci katman; Docker'ın yayımladığı portları kapatmaz, asıl filtre sağlayıcının duvarıdır):

```bash
ufw status verbose                               # önce mevcut durum
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp                                 # kaynağı sağlayıcının duvarı daraltır; Coolify kendi SSH'ını da kullanır
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status verbose
```

Takas alanı (konteynerlerin bellek sınırları takası kapsar; bu yalnız işletim sistemi ve Coolify için tampon):

```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
echo 'vm.swappiness=10' > /etc/sysctl.d/90-kazuist.conf && sysctl --system >/dev/null
free -h
```

## 2. Coolify

```bash
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
docker version --format '{{.Server.Version}}'    # 24 ya da üstü
docker ps --format '{{.Names}}\t{{.Status}}'      # coolify, coolify-db, coolify-redis, coolify-realtime, coolify-proxy
docker inspect -f '{{.Config.Image}}' coolify     # etiket 4.7.13 ya da üstü; altındaysa önce panelden güncelleyin
```

Panel SSH tüneliyle açılır (8000, 6001, 6002 internete açılmaz):

```bash
ssh -N -L 8000:127.0.0.1:8000 -L 6001:127.0.0.1:6001 -L 6002:127.0.0.1:6002 root@<IP>
```

Tarayıcıda `http://localhost:8000`: ilk yönetici hesabını Tarık oluşturur, Profile > Two-factor authentication ile iki adımlı
doğrulamayı açar. Sonra (menü adları 4.7.13 kaynağından, 30 Aralık 2026):

1. Servers > localhost: "Reachable" ve "Validated"; Proxy: Traefik çalışıyor.
2. Notifications > Email: dağıtım başarısızlığı bildirimleri Tarık'ın adresine. Bu kanal kendi SMTP ya da Resend bilgisini ister;
   hesapsız ilk yayında e-posta sağlayıcısı yoktur, kanal boş kalır ("İzleme").
3. Yeni kullanıcı kaydı (Settings > Advanced > Registration) kapalı; kullanıcı sayısı 1 kalır, davet gönderilmez (nedeni
   `docs/uzmanlik/altyapi.md`, "Coolify").
4. Coolify alan adı (`coolify.kazuist.com`) DNS kaydı ister; Tarık onayına kadar panel yalnız tünelle kullanılır.

### Erişim günlüğü: kapalı

Karar (25 Aralık 2026, altyapi): Traefik erişim günlüğü tutulmaz; saklama süresi 0 gündür. Gerekçe:

- Günlükteki her satır IP adresi ve açılan sayfadır. `/kazu/yol` ya da bir rehber adresi, kişinin tez aşamasını ele verir.
- Bugünkü hiçbir iş ona dayanmaz: istek sınırları Valkey'de kısa süreli sayaçla, giriş kayıtları `sessions` ve `audit_log`
  tablolarında, hatalar uygulama günlüğünde durur.
- Öntanım zaten kapalıdır: Traefik'te `accesslog` öntanımı `false`, Coolify 4.7.13 onu yalnız "Traffic analytics" açılınca
  ekler (`bootstrap/helpers/proxy.php`, `traefikAccessLogCommands`; 25 Aralık 2026'da okundu). O seçenek IP başlıklarını
  da tuttuğu için açılmaz.

Denetim (kurulumda ve her Coolify güncellemesinden sonra); çıktı `kapalı` olmalı, `ölçülemedi` geçmedi sayılır:

```bash
if v=$(docker inspect -f '{{json .Config.Cmd}} {{json .Config.Env}}' coolify-proxy); then
  if grep -qi accesslog <<<"$v"; then echo AÇIK; else echo kapalı; fi
else echo ölçülemedi; fi
```

Panelde: Servers > localhost > Analytics > "Traffic analytics is disabled".

Saldırı incelenirken geçici olarak açılabilir: en çok 7 gün, IP ve sorgu alanları düşürülerek. Servers > localhost >
Proxy > Configuration, `command` listesine:

```yaml
- '--accesslog=true'
- '--accesslog.format=json'
- '--accesslog.fields.names.ClientAddr=drop'
- '--accesslog.fields.names.ClientHost=drop'
- '--accesslog.fields.names.ClientPort=drop'
- '--accesslog.fields.names.ClientUsername=drop'
- '--accesslog.fields.headers.defaultmode=drop'
- '--accesslog.fields.queryparameters.defaultmode=drop'
```

Satırlar konteyner günlüğüne düşer. İş bitince eklenenler silinir ve proxy yeniden başlatılır; konteyner yeniden
oluşunca günlüğü de gider. Bu geçici ayar bir sunucuda denenmedi; açılınca ilk satırda IP olmadığına bakın. IP adresi
gerekirse bu ayrı bir karardır: önce envantere ve aydınlatma metnine satır eklenir (hukuk-uyum). 5651 sayılı Kanun'un
Kazuist'e günlük tutma yükümlülüğü getirip getirmediği hukuk-uyum'a soruldu
(`docs/istekler/altyapi-yedek-ve-gunluk-hukuk-uyum.md`); cevap yükümlülük yönündeyse karar değişir.

## 3. Sunucu klasörleri, kayıt girişi ve depo kopyası

```bash
# Yedek ve sağlık betikleri için deponun salt okunur kopyası (depo herkese açık, Apache-2.0)
git clone --depth 1 https://github.com/tialkan/kazuistcom.git /opt/kazuist
git -C /opt/kazuist log -1 --format='%H %cI'
```

Yalnız tam yığında (worker-py) ayrıca; küçük yığın klasör istemez:

```bash
# worker-py ham arşivi (uid 10001 imajdaki "app" kullanıcısı) ve yalnız okunur model klasörleri
install -d -o 10001 -g 10001 -m 750 /srv/kazuist/raw-store
install -d -o root -g root -m 755 /srv/kazuist/models/ner /srv/kazuist/models/embed
ls -ld /srv/kazuist/raw-store /srv/kazuist/models/*
```

GHCR girişi (imajlar özel paket olarak kalırsa): Tarık GitHub'da token üretir (aşağıda "Tarık'tan gerekenler"),
Coolify > Servers > localhost > Registries > Log in > GHCR ile girer; Coolify sunucu kullanıcısı için `docker login`
çalıştırır ve token'ı veritabanında tutmaz. SSH ile yapılacaksa: `docker login ghcr.io -u <github kullanıcı adı>
--password-stdin` (token terminale yapıştırılır, komut satırına ve geçmişe yazılmaz). Doğrulama:
`docker pull ghcr.io/tialkan/kazuist-web:main`.

## 4. Coolify kaynağı (Docker Compose, GHCR imajları)

Projects > New: `kazuist`, ortam `production`. Add Resource > Public Repository:

| Alan | Değer |
|---|---|
| Repository URL | `https://github.com/tialkan/kazuistcom` |
| Branch | `main` |
| Build Pack | Docker Compose |
| Base Directory | `/` |
| Docker Compose Location | `/infra/docker-compose.launch.yml` (küçük yığın; tam yığın `/infra/docker-compose.prod.yml`) |

Bu dosyadaki her hizmet `image:` kullanır; sunucuda derleme yapılmaz. Domains bölümünde yalnız `web` hizmetine alan
verilir: kapalı provada Tarık'ın onayladığı geçici alt alan (örnek `https://prova.kazuist.com:3000`), yayında
`https://kazuist.com:3000` (`:3000` konteyner portudur, dışarıdan 443 kullanılır). Diğer hizmetlere alan verilmez;
hiçbir hizmette `ports:` yoktur, PostgreSQL ve Valkey yalnız yığının iç ağındadır. "Connect to predefined network"
açılmaz (hizmet adları önek alabilir ve `postgres`, `valkey`, `worker-py` adları bozulur).

### Ortam değişkenleri

Değerler Coolify > kaynak > Environment Variables'a "Is Secret" işaretli girilir; yer tutucu yapıştırılmaz. `:?`
işaretli değişken boşken Coolify dağıtmaz. Rastgele değerler sunucuda üretilip doğrudan panele yapıştırılır; hiçbir
yere kaydedilmez, Kulular parola yöneticisine yazılır.

Küçük yığında on iki değer girilir: `KAZUIST_HESAP` (`1`), `KAZUIST_IMAGE_TAG`, `KAZUIST_ENV`, `APP_URL`, `POSTGRES_PASSWORD`, `VALKEY_PASSWORD`,
`BETTER_AUTH_SECRET`, `BYOK_SIGNING_SECRET`, `PII_ENCRYPTION_KEY`, `MAIL_SMTP_URL`, `MAIL_FROM`,
`STAFF_NOTICE_EMAIL`. Öbürleri boş kalır.
"Kullanan" sütununda yalnız worker-py yazan satırlar küçük yığında yoktur.

| Değişken | Zorunlu | Kaynak ya da üretim | Kullanan |
|---|---|---|---|
| `KAZUIST_IMAGE_TAG` | hayır (öntanım `main`) | main'de yeşil commit'in tam sha'sı; üretimde her zaman sha | hepsi |
| `KAZUIST_IMAGE_PREFIX` | hayır (öntanım `ghcr.io/tialkan/kazuist`) | değiştirilmez | hepsi |
| `KAZUIST_ENV` | evet | kapalı provada `staging`, yayın günü `production`. Tek değişken üç hizmete de gider; worker-py imajının öntanımı `production` olduğu için provada `staging` açıkça girilmelidir (dosyada `:?`, boşken dağıtım olmaz) | web, worker-node, worker-py |
| `KAZUIST_MODULLER` | hayır | ADR-0047. Küçük yığında öntanım `-ara,-yazma,-tespit,-kaydettiklerim` (dosyada yazılı; panelde boş bırakmak da bunu verir), tam yığında boş. Yazım yanlışı sessizce yok sayılır; dağıtımdan sonra `for p in ara yazma tespit kaydettiklerim; do curl -s -o /dev/null -w "$p %{http_code}\n" "$APP_URL/$p"; done` dört kez 404 vermelidir | web |
| `KAZUIST_HESAP` | hesaplı yayında evet | yalnız `1` hesapları açar; boş ya da başka değerde hesap ve ödeme sayfaları ile `health` ve `version` dışındaki bütün uçlar 404 döner, veri tabanı kullanılmaz (ADR-0049). Önce o ADR'nin 5 ve 7. maddesi. Üretimde kayıt ayrıca hesaplı metinlerin tarihini ister: `apps/web/src/server/auth/sign-up-gate.ts`, `accountTextsSince` | web |
| `KAZUIST_KAZU_HESAP` | hayır (öntanım boş) | orkestra, ADR-0042 madde 9; aydınlatma metni ve envanter güncellenmeden `1` yapılmaz (`/kazu` taslağının hesapta saklanması) | web |
| `KAZUIST_KAZU_YORUM` | hayır (öntanım boş: açık) | `0` Kazu yorumunu kapatır; hesap kapalıyken anahtar sayfası da kapanır ("Kazu yorumunu kapatma") | web |
| `APP_URL` | evet | `https://prova.kazuist.com` ya da `https://kazuist.com` (BETTER_AUTH_URL da bundan) | web, worker-node |
| `POSTGRES_PASSWORD` | evet | `openssl rand -hex 32` (yalnız onaltılık; URL'ye kaçışsız girer) | postgres ve hepsinin DATABASE_URL'si |
| `VALKEY_PASSWORD` | evet | `openssl rand -hex 32` | valkey, web |
| `BETTER_AUTH_SECRET` | evet | `openssl rand -base64 32` | web, worker-node |
| `BYOK_SIGNING_SECRET` | evet | `openssl rand -hex 32` | web |
| `PII_ENCRYPTION_KEY` | evet | `openssl rand -base64 32`; kaybı şifreli alanları okunamaz yapar | web |
| `KAZUIST_INTERNAL_TOKEN` | yalnız tam yığında evet | `openssl rand -hex 32`; küçük yığında girilmez | web, worker-py |
| `MAIL_SMTP_URL` | evet | e-posta sağlayıcısının SMTP adresi (plan 14.6). 465 ya da `smtps://` doğrudan TLS'tir; öbür portlarda STARTTLS ve geçerli sertifika zorunludur, yoksa hiçbir ileti gitmez. Sorgu parametreleri (`?requireTLS=...`) yok sayılır. Dosyada `:?`: boşken dağıtım olmaz; web'de eksikse `/api/health` 503 döner, sağlayıcıya ulaşılamıyorsa 200 `degraded` (`izleme.md`) | web, worker-node |
| `MAIL_FROM` | hayır | gönderen `"Kazuist" <bildirim@kazuist.com>` (boşken bu öntanım) | web, worker-node |
| `STAFF_NOTICE_EMAIL` | yayında evet | KVKK başvurusu ve kaldırma talebi açılınca, süreleri dolmadan ve kod iletisi tavanı yaklaşınca haber verilen kurumsal kutu (`basvurular.md`). Boş ya da hatalıysa dağıtım olur ama `/api/health` `degraded` kalır ve kimseye haber gitmez | web, worker-node |
| `MAIL_CODE_DAILY_LIMIT` | hayır | boş = 100: bütün sitede 24 saatte gönderilebilecek kod iletisi. Sağlayıcının aylık kotasına göre ayarlanır (yeni hesap başına 1 ya da 2 ileti); yayın günü yükseltilir. Dolunca kodla giriş, adres doğrulama ve parola sıfırlama durur, parola ve passkey çalışır; %80'de ve dolunca `STAFF_NOTICE_EMAIL` haber alır | web |
| `MAIL_CODE_RECIPIENT_HOURLY`, `MAIL_CODE_RECIPIENT_DAILY` | hayır | boş = 5 ve 10: tek adrese saatte ve günde | web |
| `AUTH_TRUSTED_ORIGINS` | hayır | ek kökenler, virgülle | web |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | hayır | Google Cloud Console | web |
| `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, `APPLE_APP_BUNDLE_IDENTIFIER` | hayır | Apple Developer | web |
| `ACCOUNT_PURGE_GRACE_DAYS` | hayır | boş = 14 | web |
| `OPENROUTER_API_KEY`, `ANTHROPIC_API_KEY`, `AI_DAILY_BUDGET_TRY` | hayır | platform YZ modu (ADR-0025) yalnız bir anahtar ve günlük TL tavanı birlikte doluyken açılır; biri boşsa yalnız BYOK (sayfalar BYOK'u gösterir, günlük ücretsiz hak vaat edilmez) | web (Anthropic worker-py de) |
| `AI_USD_TRY_RATE` | hayır | boş = 50 (plan 4.4); 1 ile 1000 arası noktalı ondalık, ör. `49.37`; geçersiz değer uyarıyla yok sayılır | web |
| `KAZUIST_ARAMA_AGIRLIK`, `KAZUIST_EMBED_URL`, `KAZUIST_EMBED_MODEL`, `KAZUIST_EMBED_DIM`, `KAZUIST_EMBED_ESIK` | hayır | casuist; sorgu gömme servisi gelince | web |
| `YAZMA_YZ`, `PRATIK_ONIZLEME` | hayır | `PRATIK_ONIZLEME` yalnız kapalı provada, yayında boş | web |
| `IYZICO_API_KEY`, `IYZICO_SECRET_KEY`, `IYZICO_MERCHANT_ID`, `IYZICO_BASE_URL` | hayır | yayında boş (ödemesiz kip); canlı anahtar yalnız Tarık onayıyla | web, worker-node |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | hayır | Web Push | worker-node |
| `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_PRIVATE_KEY`, `APNS_BUNDLE_ID` | hayır | iOS bildirimleri | worker-node |
| `KAZUIST_NER_BACKEND`, `KAZUIST_NER_THREADS`, `KAZUIST_NER_QUANTIZED` | hayır | model klasörü kurulunca (`dagitim.md`, "worker-py model birimleri") | worker-py |
| `KAZUIST_EMBED_BACKEND`, `KAZUIST_EMBED_THREADS`, `KAZUIST_EMBED_QUANTIZED` | hayır | ADR-0037 koşullarıyla; 16 GB x86'da `THREADS=4` | worker-py |
| `KAZUIST_SOURCE_*` (10): `AYM`, `CROSSREF`, `DANISTAY`, `EURLEX`, `KVKK`, `MEVZUAT`, `OPENALEX`, `REKABET`, `RESMI_GAZETE`, `YARGITAY` | hayır (öntanım kapalı) | `docs/kaynaklar/<kaynak>.md` başına bir anahtar, `on` açar; üretimde dosyada `tarik_onayi: onaylandi` da gerekir. CI listenin kaynak dosyalarıyla aynı olduğunu denetler (`infra/scripts/compose-env-check.py`) | worker-py |
| `KAZUIST_SCHEDULER`, `KAZUIST_SCHEDULER_DRY_RUN` | hayır (öntanım kapalı) | toplama zamanlayıcısı (`services/worker-py/core/scheduler.py`); önce `DRY_RUN=on` ile planı loglayın, sonra `SCHEDULER=on` | worker-py |
| `KAZUIST_SCHEDULE_TICK_SECONDS` | hayır (dosyada öntanım 600) | zamanlayıcı turu, en az 60 sn | worker-py |
| `KAZUIST_POLL_SECONDS` | hayır (dosyada öntanım 5) | iş kuyruğu yoklama aralığı | worker-py |
| `OPENALEX_API_KEY`, `KAZUIST_CITATIONS_SCOPE` | hayır | veri-toplama ve atıf ağı | worker-py |

Dosyada sabit olan ve panele girilmeyenler: `DATABASE_URL`, `VALKEY_URL`, `BETTER_AUTH_URL` (APP_URL),
`TRUSTED_PROXY_COUNT=1`, `WORKER_PY_URL=http://worker-py:8001`, `KAZUIST_RAW_DIR=/data/raw-store`, model dizinleri,
`HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`. `S3_*` gerekmez (hiçbir kod okumuyor; `/api/health` artık istemiyor).
`KAZUIST_POLL_SECONDS` ve `KAZUIST_SCHEDULE_TICK_SECONDS` dosyada boş olmayan öntanımla geçer (worker-py ikisini `float()` ile okur). Yerelde ve testte kullanılan `KAZUIST_ARAMA_KAYNAGI`, `KAZUIST_FIKSTUR_URETIMDE`, `KAZUIST_LIVE_SMOKE` sunucuya hiç
girilmez.

### Bakım sayfası (FR-105)

`maintenance` hizmeti aynı dosyadadır. **İlk Deploy'dan önce** Servers > localhost > Proxy > Dynamic Configurations > Add: ad
`kazuist-maintenance.yaml`, içerik `infra/maintenance/traefik-dynamic.yml`; `HOST` yerine `web`'in alan adı yazılır. `entryPoints`
ve `certResolver` adları Proxy > Configuration'dan doğrulanır. Sayfa yenilenince dosya listede görünmelidir. Alan adı değişirse
`HOST` da değişir.

web'i bu ara katmana bağlayan etiket (`coolify.traefik.middlewares`) compose dosyasındadır; elle etiket eklenmez. Dosyadaki
`http://maintenance:8080` hizmet adıdır ve değiştirilmez: Coolify kap adını her dağıtımda yeniler. Deploy'dan sonra denetim:

```bash
docker exec coolify-proxy wget -qO- http://maintenance:8080/healthz    # ok
```

Bu kap erişim ve hata günlüğü yazmaz (`infra/maintenance/nginx.conf`); CI ve yayın listesinin 1. satırı bunu ölçer.

## 5. İlk dağıtım

1. `gh run list --branch main --workflow ci --limit 3`: son commit'te `publish` işi yeşil. Sha not edilir;
   `KAZUIST_IMAGE_TAG` olarak girilir.
2. Coolify > kaynak > Deploy. Sıra dosyadan gelir: postgres ve valkey sağlıklı, `migrate` çıkış 0, sonra web,
   worker-node, maintenance (tam yığında worker-py de). `migrate` başarısızsa dağıtım durur, çalışan sürüm değişmez.
3. Sunucuda doğrulama:

   ```bash
   docker ps --format '{{.Names}}\t{{.Status}}' | grep -E 'web|worker|postgres|valkey|maintenance'   # hepsi healthy
   docker logs $(docker ps -aq --filter label=kazuist.service=migrate | head -1) 2>&1 | tail -3    # "msg":"done"
   docker stats --no-stream --format '{{.Name}}\t{{.MemUsage}}'                                  # sınırlar görünür
   docker exec $(docker ps -q --filter label=kazuist.service=web) node -e \
     "fetch('http://127.0.0.1:3000/api/health').then(async r=>console.log(r.status, await r.text()))"   # 200 {"status":"ok"}
   ```

   `degraded` görünürse e-posta sağlayıcısına ulaşılamıyordur (`izleme.md`); worker-py'nin olmaması sağlığı etkilemez.
   Tam yığında ayrıca ham arşive yazma denenir:

   ```bash
   docker exec $(docker ps -q --filter label=kazuist.service=worker-py) \
     python -c "open('/data/raw-store/.yazma-denetimi','w').write('ok')" && ls -l /srv/kazuist/raw-store
   ```

4. Yedek kurulumu ve ilk geri yükleme testi: `yedek.md`, "Kurulum" ve "Geri yükleme testi". Test geçmeden kapalı
   prova kişisel veri olmadan bile tamamlanmış sayılmaz (ADR-0033 ön koşul 4).
5. Dış izleme: `izleme.md`.

## 6. Bellek provası (24 saat)

8 GB'ın yettiği ancak burada anlaşılır. 25 Aralık 2026'da yalnız CI koşucusunda dakikalar süren bir ölçüm vardır; onun
yerine geçmez. Prova, ilk Deploy ve zamanlayıcılar kurulduktan sonra başlar. Bu 24 saatte site kullanılır; en az bir
dağıtım, bir yedek ve bir geri yükleme testi yapılır.

```bash
systemd-run --unit kazuist-memory /opt/kazuist/infra/scripts/memory-log.sh
# 24 saat sonra:
/opt/kazuist/infra/scripts/memory-log.sh report && echo GEÇTİ || echo KALDI
```

Geçer: Coolify ve Traefik dahil bütün konteynerlerin toplamı en çok 5 GB, takas en çok 200 MB, bellek yetersizliğinden
kapanan konteyner 0, en az 1.300 dakikalık kayıt. Kalırsa sunucu 16 GB plana büyütülür (Hetzner'de CPX42; diski
büyütmeden, yoksa sonra küçülmez) ve prova yinelenir. Sonuç satırı teslim raporuna yazılır.

## 7. Kapalı prova (KAZUIST_ENV=staging)

İlk yayın hesapsızdır (ADR-0049). Prova, hesapsız imajı gerçek sunucuda dener ve hukuki metinlerdeki sözleri ölçer. Bu
sırada site herkese açık değildir.

- **Hesap açılmaz.** `KAZUIST_HESAP` dosyada `'0'` olarak sabittir. Veri tabanı, Valkey, işçi ve e-posta ayarı yoktur; sentetik hesap da
  gerekmez.
- **Gerçek öğrenci bu provaya alınmaz.** Metinler henüz taslaktır ve sunucu ziyaretçinin IP adresini işler. Gönüllü
  öğrencilerle 14 günlük deneme, aşağıdaki listenin tamamı geçtikten, metinler onaylandıktan ve Tarık herkese açmaya ayrıca
  onay verdikten sonra, arama motorlarına kapalı sitede başlar.
- Erişim: sağlayıcı güvenlik duvarında 443 yalnız yönetici IP'leri. Adres Tarık'ın onayladığı geçici alt alandır
  (`dns-yedek.md`, "Kapalı prova kaydı"); DNS değişikliği onayla ve önceki kayıtlar yedeklendikten sonra. Cloudflare vekili
  kapalıdır.
- Arama motorları: `KAZUIST_DIZIN` boşken her sayfa `noindex` verir ve site haritası boştur. `robots.txt` taramayı engellemez, yoksa
  `noindex` okunamaz.
- Art arda iki hesapsız sürüm dağıtılır ve öncekine dönülür; yeni sürümde yazılan taslak önceki sürümde açılmalıdır ("Geri dönüş").
- Üniversite kuralları tarayıcıda denenir: `/kazu/yol`'da kuralları okunmuş bir üniversite seçilir, kural kartı ve "Metnin kendi sözü" açılır.
- Kabul testleri: plan 14.9 ve siteyarat.md 20 (`dagitim.md`, "Dış kabul testleri"), yönetici IP'sinden.
- Provadan sonra `bagimsiz-denetci` raporu alınır; yayın günü ondan sonradır.

### Yayın kontrol listesi

Her satırın sonucu, tarihi ve ölçen kişi yazılır. Alınamayan ölçüm geçmedi sayılır. Bir satır kalırsa metinler `yayinda`
yapılmaz.

2, 3, 4, 6, 7 ve 9. satırları `infra/scripts/yayin-denetimi.mjs` ölçer (komut: "Hesapsız kurulum" adım 7). Elle kalan kısım tabloda yazılıdır.

| # | Ne | Elle ne yapılır | Geçer |
|---|---|---|---|
| 1 | "IP adresinizi kaydetmeyiz, erişim kaydı tutmayız" | Aşağıdaki ölçüm; ayrıca "Erişim günlüğü" bölümündeki komut | Hiçbir kapta ve vekil günlüğünde yönetici IP'si ve açılan sayfa yok, web durdurulmuşken de; o sırada bakım sayfası geldi; erişim günlüğü kapalı |
| 2 | "Çerez kullanmaz" | Betik (`cerez`, `gezinti`) | Çerez 0 |
| 3 | Yalnız düğmeyle dış istek | Betik (`gezinti`). "Anahtarı dene" ve "Kazu'ya sor" elle basılır, geliştirici araçlarında Network'e bakılır | Düğmeden önce 0; sonra yalnız `openrouter.ai` |
| 4 | "Sitede hesap ve form yoktur" | Betik (`kapali`) | Hepsi 404 |
| 5 | Sunucuda veri yok | `docker ps --format '{{.Names}}'` ve `docker volume ls` | Kazuist'e ait veri tabanı, Valkey, işçi ve veri birimi yok |
| 6 | Ülke ve sağlayıcı | Betik Cloudflare başlığına bakar (`baslik`). Hetzner panelinde sunucunun konumu | Nürnberg; Cloudflare başlığı yok |
| 7 | Metinler | Betik (`metin`; metni `--surum` commit'inden okur, önce `git fetch origin`) | Açık yer tutucu yok. Vergi ve KEP bilgisi yoksa satırları silinmiş |
| 8 | Konu bulma yedeği | `/kazu/konu`'ya yazılır, yedek indirilir, başka tarayıcıda açılır | Yanıtlar geri gelir |
| 9 | Dokuz metin görünür, beş metin görünmez | Betik (`hukuki`) | Dokuz sayfa 200, beş sayfa 404. Dokuz adres site haritasına arama motorlarına açılınca girer |
| 10 | Kazu yorumu | Karar 30 Aralık 2026'da verildi: açık, "deneme" etiketiyle (ADR-0049, değişiklik notu). Yorumun yanında etiket ve uyarı görülür | Etiket var. Kapatılacaksa `KAZUIST_KAZU_YORUM=0`, betik `--yorum-kapali` ile; yapay-zeka, aydinlatma 4, gizlilik 1 ve 3, kosullar 3 ve 5 yeniden yazılmış |
| 11 | Posta kutusu | Deneme iletisi gönderilir; kaydın yeri ve okuyan kişi bellidir (`basvurular.md`) | İleti aynı gün görülür; süreler tutulabilir |

```bash
# 1. satır. Önce yönetici IP'sinden tarayıcıda: birkaç sayfa ve olmayan bir sayfa, /iz-denemesi. Sonra SUNUCUDA:
read -r -p "Yönetici IP'si: " ip
web=$(docker ps -q --filter label=kazuist.service=web)
docker stop "$web"
read -r -p "Tarayıcıda /iz-denemesi'ni yenileyin; bakım sayfası geldiyse Enter: " _
docker start "$web"
for c in $(docker ps -aq); do
  ad=$(docker inspect -f '{{.Name}}' "$c")
  if g=$(docker logs "$c" 2>&1); then echo "$(grep -cF -e "$ip" -e iz-denemesi <<<"$g") $ad"; else echo "ölçülemedi $ad"; fi
done   # hepsi 0
```

Açılan sayfanın adı da aranır, çünkü Docker bazı bağlantılarda ziyaretçinin değil kendi ağının IP'sini gösterir. Durdurma birkaç
saniyelik kesintidir; yayından sonra yinelenirse gece yapılır.

SSH ve güvenlik duvarının kendi günlükleri yönetici girişlerini yazar; site ziyaretçisini yazmadığı ayrıca görülür
(`journalctl --since today | grep -c "$ip"` yalnız SSH satırları göstermeli). Güvenlik duvarı ziyaretçi IP'si yazıyorsa 1. satır
geçmez.

### Sentetik hesapları silme

Yalnız hesap açılınca gerekir (`KAZUIST_HESAP=1` ile yapılan prova). O provada hesaplar uydurma adla ve ekibin okuyabildiği,
`prova-` ile başlayan adreslerle açılır (örnek `prova-1@<ekibin alan adı>`); her adres provanın listesine yazılır.

Silme geri alınamaz ve Tarık'ın onayını ister. Komut worker-node kabında çalışır
(`apps/worker-node/src/account/rehearsal-accounts.ts`), yalnız verilen listedeki adreslere bakar ve adres yazdırmaz; satır
numarası yazar.

1. Provanın adres listesi sunucuda bir dosyaya konur, her satıra bir adres (`/root/prova-hesaplari.txt`, `chmod 600`).
2. Önce listeleyin; bu adım hiçbir şeyi değiştirmez:

   ```bash
   prova() { docker exec -i "$(docker ps -q --filter label=kazuist.service=worker-node)" node dist/rehearsal-accounts.js "$@"; }
   prova < /root/prova-hesaplari.txt
   ```

3. Onaydan sonra, çıktıdaki "silinebilecek hesap" sayısıyla silin (örnek: 5):

   ```bash
   prova --delete=5 < /root/prova-hesaplari.txt
   ```

4. Bir dakika sonra yeniden listeleyin: her satır "hesap yok ya da silinmiş" olmalı. Sonra liste dosyasını silin.

Komut hesapları kapatır ve silme işini (`account.purge`) hemen sıraya koyar; 14 gün beklenmez, giriş koduyla geri açma
yolu da kalmaz. Listede tek bir reddedilen satır ya da yanlış bir sayı varsa hiçbir hesaba dokunulmaz. Reddedilenler:
`example.invalid` alan adında olmayan ve `prova-` ile başlamayan adres, yönetici rolü olan hesap (önce rol alınır:
`basvurular.md`, "İlk yönetici"), aboneliği olan hesap. Bunlar `/hesap/verilerim` sayfasından kapatılır ve 14 gün sonra
silinir. Veri tabanından elle satır silinmez: denetim kaydı ve onay kayıtları yalnız silme işinin yolundan geçer.

## 8. Yayın günü (production)

Ön koşullar: ADR-0049 "Yayın kapısı" ve 7. bölümdeki kontrol listesinin tamamı. Biri eksikse aşağıdakiler yapılmaz. DNS geçişi ve
sitenin herkese açılması için Tarık'tan ayrı ayrı onay alınır.

1. Kod ve metin, sunucuya dokunmadan önce (her biri yayımlanacak imajda olmalı):
   - Dokuz hukuki metin `yayinda`. Taslak kalan metnin sayfasında üretimde "hazırlanıyor" yazar.
   - Site arama motorlarına kapalı açılır (ADR-0049): `KAZUIST_DIZIN` boştur.
   - Art arda iki hesapsız sürüm provada dağıtılmış ve geri dönüş denenmiştir.
   - Bir tarayıcıda, DNS değişmeden, bugünkü https://kazuist.com/kazu sayfasına bir cümle yazılır; tarayıcı verisi silinmez (adım 5).
2. DNS (Tarık 7): `dns-yedek.md`, "Yayın günü kaydı". Bugün `kazuist.com` ve `www` Cloudflare vekilinin arkasındaki durağan sitededir ve
   ikisi de IPv6 cevabı verir. Kayıtlar sunucunun IP'sine çevrilirken vekil aynı anda kapatılır. Devam koşulu, sunucu dışından:

   ```bash
   for h in kazuist.com www.kazuist.com; do for t in A AAAA; do echo "$h $t: $(dig +short $t $h @1.1.1.1 | tr '\n' ' ')"; done; done
   # A: yalnız sunucunun IP'si. AAAA: boş; doluysa sertifika doğrulaması ve ziyaretçi eski yere gider
   ```

   **Kesinti buradan başlar:** eski site artık açılmaz, yenisi 4. adıma kadar yalnız yönetici IP'lerine açıktır. Sıra değişmez, çünkü
   sertifika doğrulaması alan adının yeni sunucuyu göstermesini ister (80 portu açık olmalı). Sertifika gelene kadar tarayıcı
   uyarı gösterir ve HSTS yüzünden uyarı geçilemez. 3. ve 4. adım hazır bekletilir, araya başka iş girmez; süre ölçülmedi.
3. Coolify, bu sırayla: `kazuist-maintenance.yaml` içinde `HOST` `kazuist.com` olur (Servers > localhost > Proxy > Dynamic
   Configurations; yoksa bakım sayfası eski adreste kalır); `web` alanı `https://kazuist.com:3000,https://www.kazuist.com:3000`;
   `APP_URL=https://kazuist.com`; `KAZUIST_ENV=production`; `KAZUIST_IMAGE_TAG` provadan geçen sha; Deploy.
   `docker exec coolify-proxy wget -qO- http://maintenance:8080/healthz` yine `ok` yazar.
4. Yönetici IP'sinden, sonra 443 sağlayıcı güvenlik duvarında herkese açılınca başka bir ağdan bir kez daha:

   ```bash
   node infra/scripts/yayin-denetimi.mjs https://kazuist.com --surum <sha> --yayin
   ```

   İlk koşuda her satır geçmeden 443 açılmaz.
5. Eski siteden geçiş, herkese açılınca:

   ```bash
   curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://kazuist.com/lansman          # 307 https://kazuist.com/
   curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' 'https://www.kazuist.com/kazu?a=1'    # 308 https://kazuist.com/kazu?a=1
   ```

   DNS'ten önce eski sitede bir cümle yazılmış tarayıcıda `/kazu` açılır: "Kaldığınız yerden devam edin" ile metin geri gelmeli.
6. Zamanlanmış deneme açılır: https://github.com/tialkan/kazuistcom/settings/variables/actions > New repository variable, Name
   `CANLI_ADRES`, Value `https://kazuist.com`. Sonra Actions > canli-deneme > Run workflow bir kez elle.
7. Dış monitörler açılır ("İzleme"); dış kabul testleri (`dagitim.md`) ve teslim raporu (siteyarat.md 23).
8. `prova` kaydı Tarık'ın onayıyla silinir (`dns-yedek.md`); `dig +short prova.kazuist.com @1.1.1.1` boş döner.
9. Durağan site 7 gün son çare olarak durur, sonra Tarık'ın onayıyla kapatılır: `kulular-uretim-01`'deki Coolify'da yalnız kazuist.com
   uygulaması durdurulur ve silinir, sunucudaki başka hiçbir şeye dokunulmaz. Kabın günlüğü de
   onunla silinir. `infra/karsilama/` ancak bundan sonra depodan çıkarılabilir.
10. Arama motorlarına açma 14 günlük denemeden sonra, Tarık'ın ayrı onayıyla: Coolify'da `KAZUIST_DIZIN=1`, Deploy. `/kazu`, `/kazu/yol`
   ve `/kazu/konu` da açılır ve site haritasına girer; `/hesap/yz-anahtari` kapalı kalır. Doğrulama: aynı komut `--dizin-acik` ile.
   Geri almak: değeri silin, Deploy.

### Hesap açılınca

Bu ayrı bir yayındır: `KAZUIST_HESAP=1` tek başına yetmez. Sıra: ADR-0049 madde 5 ve 7 (barındırma yeri, m.9 dayanağı); hesaplı
metinler geri eklenir, `yayinda` yapılır ve tarihleri `sign-up-gate.ts` `accountTextsSince` içine yazılır (yazılmadan üretimde kayıt
açılmaz); `/infra/docker-compose.launch.yml` ile 3, 4, 5 ve 6. bölümler; e-posta sağlayıcısı ve yedek (`yedek.md`);
`MAIL_CODE_DAILY_LIMIT` sağlayıcının kotasına göre; sentetik hesaplar silinir (bölüm 7); ilk yönetici ve deneme KVKK başvurusu
(`basvurular.md`); `/kayit`'ta gerçek bir adresle hesap açılabildiği görülür.

## Tarık'tan gerekenler

Hesapsız ilk yayın için, sırayla. Kalan her şeyi orkestra yapar. Parola, token ve IP adresi sohbete yazılmaz.

1. **Alan adı.** https://www.turkticaret.net, alan adı yönetimi: kazuist.com 24.02.2027'de biter. Otomatik yenileme ve transfer kilidi
   açık olsun; yalnız "açık" ya da "yenilendi" yazın.
2. **Sunucu.** https://console.hetzner.com, yeni proje `kazuist`:
   - Sol menü Firewalls > Create Firewall. Name `kazuist-uretim`. Inbound rules: 22/tcp yalnız sizin IP'niz; 80/tcp herkes; 443/tcp
     yalnız sizin IP'niz; ICMP herkes. Sizin IP'niz bu Mac'in internete çıktığı adrestir; değişirse iki kural güncellenir.
   - Sol menü Servers > Add server. Location Nuremberg; Image Ubuntu 24.04; Type aşağıdaki üç tipten biri; Networking'de Public IPv4 açık, IPv6 kapalı; SSH key: `~/.ssh/id_ed25519.pub` dosyasının içeriği; Firewalls `kazuist-uretim`;
     Backups kapalı; Name `kazuist-uretim-01`; CREATE & BUY NOW.
   - Type: üçü de yeter. Sipariş ekranında açık olan ilkini seçin; tutar ve stok orada kesinleşir.

     | Tip | İşlemci, bellek, disk | Nürnberg, ay, KDV hariç | 30 Aralık 2026'da Hetzner sayfasında |
     |---|---|---|---|
     | CX33 | 4 vCPU x86, 8 GB, 80 GB | 8,99 EUR | "not available" (https://www.hetzner.com/cloud/cost-optimized/) |
     | CAX21 | 4 vCPU Arm64, 8 GB, 80 GB | 10,99 EUR | "not available" (aynı sayfa) |
     | CPX22 | 2 vCPU x86, 4 GB, 80 GB | 19,99 EUR | İşaret yok (https://www.hetzner.com/cloud/regular-performance/) |

     Sonradan büyütme yalnız aynı işlemci türünde olur: Arm sunucu x86'ya çevrilemez, yenisi kurulur. Hesapsız yayında bu kolaydır, sunucuda
     veri yoktur.
   - `~/Desktop/kazuist-uretim.txt` dosyasına iki satır: `SUNUCU_IP=...` ve `SSH_USER=root`. Sohbete "sunucu hazır" yazın.
3. **Coolify.** Orkestra "tünel açık" deyince http://localhost:8000 adresinde ilk hesabı açın. Profile > Two-factor authentication ile iki
   adımlı doğrulamayı kurun. Settings > Advanced > API access'i açın. Keys & Tokens > API Tokens > Create token: izinler `read`,
   `write`, `deploy`. Anahtarı `~/Desktop/kazuist-coolify.txt` dosyasına `COOLIFY_TOKEN=...` olarak kaydedin.
   Orkestranın API denemesi başarısız olursa kaynağı aynı panelde siz açarsınız; alanları orkestra tek tek yazar.
4. **Prova adresi.** https://dash.cloudflare.com > kazuist.com > DNS > Records. Önce Import and Export > Export; inen dosyayı ve sayfanın
   ekran görüntüsünü `~/Desktop/kazuist-dns-yedek/` klasörüne koyun (sohbete değil, içinde sunucu adresi vardır). Sonra Add record: Type `A`, Name `prova`, IPv4 address sunucunun IP'si, Proxy status kapalı ("DNS only"),
   Save.
5. **Hukuki metinler ve künye.** `docs/yol-haritasi.md` bölüm 6, iş 4, 6 ve 7.
6. **Dış izleme servisi.** `izleme.md`'deki koşullara uyan bir servis seçin; bildirimin gideceği adresi oraya siz girin.
7. **Onaylar,** her biri ayrı ve o gün istenir:
   - Yayın günü DNS: 4. maddedeki ekranda `kazuist.com` ve `www` kayıtları sunucunun IP'sine, Proxy status kapalı; e-posta kayıtlarına
     dokunulmaz.
   - Herkese açma: Hetzner > Firewalls > `kazuist-uretim`, 443/tcp kaynağı herkes.
   - Yayından sonra `prova` kaydının silinmesi; 7 gün sonra eski durağan sitenin kapatılması.
   - 14 günlük denemeden sonra arama motorlarına açma.

Hesap açılırsa ayrıca: e-posta sağlayıcısı, `STAFF_NOTICE_EMAIL` için her gün okunan bir kutu, yedek hedefi ve yedek parolası
(`yedek.md`), barındırıcıyla KVKK standart sözleşmesi (`docs/yol-haritasi.md` bölüm 6, B).
