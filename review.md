# Tam depo denetimi (22 Aralık 2026)

Bu belge denetimin yönetim dosyasıdır: iş bölümü, ajan kuralları, bulgular ve Tarık'ın kararını bekleyenler
burada tutulur. Taban: `main` 2c1b290, dal `denetim/tam-tarama`. Önceki denetim (12 Kasım, T1 ile T11 ve P1 ile
P11 numaraları) `docs/denetim/2026-11-12-yayin-oncesi-denetim.md` dosyasındadır; başka belgelerdeki
"review.md T.." ve "review.md P.." atıfları o dosyayı gösterir.

## 1. Taban ölçümü (düzeltmelerden önce)

| Denetim | Sonuç |
|---|---|
| typecheck, eslint, prettier, check:text, contracts lint, üretilmiş istemci, i18n | temiz |
| Web testleri | 849 geçti, 2 atlandı |
| Diğer paketler | 850 geçti, 4 atlandı |
| İstem enjeksiyonu | 60 geçti |
| Python | 567 geçti, 17 atlandı |
| `pnpm audit` | 16 açık: 2 kritik, 4 yüksek, 10 orta. CI taraması yüksek ve üstünde kırılır |
| `pip-audit` | `filelock` 4.2.4 ve `transformers` 5.16.1 için bilinen açıklar |

## 2. Ajan kuralları

1. Bütün ajanlar bu çalışma ağacında çalışır; yalnız kendi paketinin yollarını değiştirir. Commit, dal değiştirme,
   `git stash`, bağımlılık kurma ve kilit dosyası değişikliği yoktur; bunları orkestra yapar.
2. Paketteki dosyaların hepsi okunur. Okunmayan yer rapora yazılır.
3. Düzeltme ölçütü: hata koddan ya da testle kanıtlı, doğru davranış plan.md, ADR ya da testten belli, değişiklik
   küçük ve geri alınabilir. Davranış hatasına, düzeltmeden önce kırılan bir test eklenir.
4. Karar isteyen her şey düzeltilmez, listelenir: ürün davranışı, hukuki metin, sözleşme (`packages/contracts`),
   şema (`packages/db`), yeni bağımlılık, dosya silme (izlenen kanıt, belge, veri), canlı ortam.
5. "Kullanılmıyor" demek için bütün depoda arama yapılır (test, eval, betik, CI, Dockerfile ve dinamik kullanım
   dahil).
6. Bulgu biçimi: önem (kritik, yüksek, orta, düşük), `dosya:satır`, ne oluyor, nasıl tetiklenir, öneri. Üslup
   tercihleri bulgu değildir. Emin olunmayan bulgu "olası" diye işaretlenir.
7. CLAUDE.md kuralları geçerlidir: uzun çizgi yok, metinler i18n'de, gizli değer okunmaz ve yazılmaz.

## 3. İş paketleri

| Paket | Kapsam | Durum |
|---|---|---|
| A. Kimlik | `apps/web/src/server/auth`, `(hesap)`, `api/auth`, `api/v1/{me,kvkk-requests,professions,notifications,push,takedown-requests,admin}`, `apps/web/src/server/*.ts`, worker-node `notify`, `account` | bekliyor |
| B. Arama ve YZ | `packages/{casuist,ai-gateway}`, web `ara`, `kaydettiklerim`, `atif-agi`, ilgili `api/v1`, `eval/{rag,embed,citations}` | bekliyor |
| C. Yazma ve öğrenme | web `yazma`, `kalemcik`, `kazu`, `tespit`, `pratik`, ilgili `api/v1`, worker-node `kalemcik`, `eval/rules`, `content/desteler` | bekliyor |
| D. Ödeme ve temel | `packages/{ledger,contracts,db,log}`, `server/billing`, `(odeme)`, ilgili `api/v1`, worker-node kökü ve `billing` | bekliyor |
| E. Python | `services/worker-py`, `eval/anon` | bekliyor |
| F. Kabuk ve görünürlük | `packages/{ui,i18n}`, web `(kabuk)`, `(casuist)`, `(seo)`, `_karsilama`, `lansman`, `rehberler`, kök uygulama dosyaları, `public` | bekliyor |
| G. Altyapı ve testler | `infra`, `.github`, `scripts`, `tests`, kök yapılandırma, `.env.example`, Dockerfile'lar | bekliyor |
| H. Belgeler | `plan.md`, `docs`, `content/hukuki`, `CLAUDE.md`, `.claude/agents` ile kodun karşılaştırılması | bekliyor |
| O. Orkestra | Bağımlılık açıkları, birleştirme, doğrulama | sürüyor |

## 4. Düzeltilenler

Denetim sonunda doldurulur.

## 5. Tarık'ın kararını bekleyenler

Denetim sonunda doldurulur.

## 6. Denetimin sınırları

Denetim sonunda doldurulur.
