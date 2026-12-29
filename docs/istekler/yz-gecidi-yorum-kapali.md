# İstek: Kazu yorumu kapatılınca kalan yerler

Durum: açık.

1. İsteyen: yz-gecidi, dal `yz-gecidi/ilk-olcum`, 30 Aralık 2026.
2. Gerekçe: `KAZUIST_KAZU_YORUM=0` (ADR-0049, değişiklik notu) yorum bölümünü, saklı yorumları ve hesapsız yayında
   `/hesap/yz-anahtari` sayfasını kapatır. Aşağıdaki yerler başka ajanlarındır ve bu dalda değişmedi; ayar `0` iken yanlış kalırlar.
3. Sözleşme: `packages/contracts` ve `packages/db` değişmez.
4. Geriye uyumluluk: ayar boşken hiçbir şey değişmez.
5. Aciliyet: ayar bugün boş (açık). İstekler, yorumun kapatılabileceği günden (site arama motorlarına açılmadan önce) önce işlenmeli.

## tez-danismani

| Yer | Ayar `0` iken bugün | İstenen |
|---|---|---|
| `_bilesen/YolSorusu.tsx`, `AsamaKazu`'yu saran `Kapali` | Kapalı kutunun adı "Kazu'ya sor (isteğe bağlı)" ya da "Kazu'nun yorumu" kalır; açılınca sabit sorular çıkar | `useYorumAcik()` (`./yorum-acik.tsx`) `false` ise başlık `tr.kural.sorularBaslik` ("Kendinize sorun") olsun |
| `packages/i18n/tr/kazu.json`, `tanitim.nerede.metin` | "Kazu'nun yorumunu almak için kendi OpenRouter anahtarınızı kullanırsınız ..." yazar | Yorum cümlesi yalnız ayar açıkken basılsın |
| `packages/i18n/tr/kazu.json`, `sor.sinir` | Kullanılmıyor: sözünü "deneme" etiketi söylüyor (`byok.json`, `deneme`) | Silinsin |

## orkestra (sahibi yazılı olmayan yollar)

| Yer | Ayar `0` iken bugün | İstenen |
|---|---|---|
| `kazu/_bilesen/Kural.tsx`, `KuralIsi` | "Bilmiyorum" demiş öğrencide bekleyen iş kalır; içindeki form Kazu'nun metni modele okuttuğunu söyler | `useYorumAcik()` `false` ise görünmesin |
| `apps/web/src/app/page.tsx`, `ortak.anahtarsiz` | "Yapay zekâ yorumu isteğe bağlıdır; kendi OpenRouter anahtarınızla çalışır" yazar | İkinci cümle yalnız ayar açıkken basılsın |

`docs/sahiplik.md`'ye `kazu/layout.tsx` ve `kazu/_bilesen/yorum-acik.tsx` için satır (öneri: tez-danismani).

## on-yuz, seo, hukuk-uyum

| Yer | Söz | İstenen |
|---|---|---|
| `packages/i18n/tr/ortak.json`, `fiyatlar.kapali.aciklama` (sayfa açıklaması) | "Yapay zekâ yorumu isteğe bağlıdır ve kendi OpenRouter anahtarınızla çalışır." | Ayar kapalıyken basılmasın. Sayfadaki bölüm ve düğme bu dalda kalktı |
| `apps/web/public/llms.txt`, "Fiyatlar" satırı ve "Kazu adlı yardımcı" maddesi | Yorumun var olduğunu söyler | Kapatma günü iki satır çıkar |
| `content/hukuki/tr/gizlilik.md` ve `yapay-zeka.md`, anahtarı silme cümleleri | "Kendi YZ anahtarınız" sayfasını (`/hesap/yz-anahtari`) gösterir | Kapatma günü sayfa 404 verir; "sekmeyi kapatın" yeterlidir. Metin elle güncellenir |

## altyapi

Bu dalda değişen altyapi dosyaları gözden geçirilsin: üç compose dosyası, `compose-env-check.py`, `yayin-denetimi.mjs` (`--yorum-kapali`),
`ci.yml` (hesapsız adımının sonunda aynı imaj bir kez ayar `0` ile), `docs/runbook/ilk-kurulum.md`. Kapatma günü `canli-deneme.yml`
komutuna `--yorum-kapali` eklenir.
