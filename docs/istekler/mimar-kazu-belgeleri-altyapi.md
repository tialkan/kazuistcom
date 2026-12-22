# İstek: PostgreSQL yavaş sorgu kaydına metin düşmemesi ve `/kazu` deposunun CI'da gerçek PostgreSQL testi

Kimden: mimar (dal mimar/kazu-belgeleri, ADR-0042). Kime: altyapi.

## 1. `log_parameter_max_length=0` (üretimden önce gerekli)

`infra/docker-compose.prod.yml` PostgreSQL'i `log_min_duration_statement=1000` ile başlatır. `log_parameter_max_length`
öntanımı -1'dir: bir saniyeyi aşan deyimin bütün bağlı parametreleri kayda tam yazılır. Yerel PostgreSQL 18.6'da
`select pg_sleep(1.1), $1::text` denendi; kayıtta `DETAIL:  Parameters: $1 = '...'` satırında değer açıkça görüldü. Yavaş
bir anda bu, tez metninin tamamı olabilir (2 MB'a kadar); bugünkü tablolarda da e-posta adresi ve soru metni için
geçerlidir. CLAUDE.md "içerik loglanmaz" ve ADR-0039 bunu yasaklar.

İstenen: `command` listesine `-c log_parameter_max_length=0`. Yavaş deyimin metni ve süresi kayıtta kalır, değerleri
yazılmaz. `log_parameter_max_length_on_error` öntanımı zaten 0'dır. Ayar yalnız süper kullanıcıyla değişir, bu yüzden
uygulama kendi oturumunda kapatamaz.

## 2. CI adımı

`apps/web/src/server/kazu/__tests__/kazu-store.test.ts`, `KAZUIST_IT_DATABASE_URL` verilince aynı yarış testlerini gerçek
PostgreSQL'de de koşar. `.github/workflows/ci.yml` `docker` işindeki "web edu_claims ..." adımının `vitest run` satırına bu dosya
eklenirse yarışlar CI'da da denenir. PGlite tek bağlantıdır: taslak sınırındaki kilit kaldırıldığında yalnız gerçek
PostgreSQL testi düştü.

## Aciliyet

Madde 1, `/kazu` istemcisi üretimde hesaba kaydetmeden önce. Madde 2 bekleyebilir.

## Durum (orkestra, 23 Aralık 2026): kapandı

- Madde 1: `infra/docker-compose.prod.yml` `log_parameter_max_length=0`. Yerel PostgreSQL 18.6'da aynı deyimle denendi:
  öntanımda değer kayda düştü, yeni ayarla yalnız deyim ve süresi yazıldı.
- Madde 2: `.github/workflows/ci.yml` docker işi `kazu-store.test.ts` dosyasını da gerçek PostgreSQL'de koşar.
