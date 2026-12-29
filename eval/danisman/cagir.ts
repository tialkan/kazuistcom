/**
 * Canlı koşu: setteki taslakları seçilen modele üç kez okutur, ham cevapları yanitlar/ altına yazar. Para harcar.
 *
 *   node eval/danisman/cagir.ts --model anthropic/claude-haiku-5.5                       # planı yazar, istek yapmaz
 *   node eval/danisman/cagir.ts --model anthropic/claude-haiku-5.5 --anahtar <dosya> --calistir
 *
 * Seçenekler: --effort none|minimal|low (yoksa ürünün gönderdiği değer), --kosu 3, --set ayri-1 (bu klasördeki ayrı
 * küme), --en-cok 4 (bu komutta en çok bu kadar istek; pahalı modelin tutarını önce birkaç taslakta görmek için).
 * Yarıda kesilen koşu aynı komutla kaldığı yerden sürer; cevabı olan örnek yeniden sorulmaz.
 * Ne zaman: istem.ts, CIKTI_TOKEN, önerilen model ya da effort değişince.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import type { FetchLike, ReasoningEffort } from '../../packages/ai-gateway/src/browser.ts';
import { anahtarOku, cagri } from './canli.ts';
import {
  esikler,
  gecit,
  hazir,
  istemOzeti,
  kazu,
  oku,
  ozet,
  secenek,
  SET_YOLU,
  setHatalari,
  type OrnekSeti,
  type Yanitlar,
} from './ortak.ts';

/** Runs what is still missing and calls `kaydet` after every answer, so a broken run loses nothing that was paid. */
export async function kos(
  p: {
    anahtar: string;
    model: string;
    effort: ReasoningEffort;
    kosu: number;
    tarih: string;
    set?: OrnekSeti;
    /** Requests of this call; the next call goes on from there. */
    enCok?: number;
  },
  onceki: Yanitlar | null,
  kaydet: (y: Yanitlar) => void,
  fetchFn?: FetchLike,
): Promise<Yanitlar> {
  const set = p.set ?? oku<OrnekSeti>(SET_YOLU);
  let kalan = p.enCok ?? Infinity;
  const y: Yanitlar = onceki ?? {
    model: p.model,
    tarih: p.tarih,
    setSurumu: set.surum,
    istemOzeti: istemOzeti(),
    cevaplar: [],
  };
  if (y.setSurumu !== set.surum || y.istemOzeti !== istemOzeti())
    throw new Error('Kayıtlı koşu başka bir set ya da istemle yapılmış; yeni bir dosyayla baştan başlayın.');
  // A failed connection is asked again; a cut answer is a result and stays.
  y.cevaplar = y.cevaplar.filter((c) => !c.hata);
  for (let kosu = 1; kosu <= p.kosu; kosu++)
    for (const o of set.ornekler) {
      if (y.cevaplar.some((c) => c.ornek === o.id && c.kosu === kosu)) continue;
      if (kalan-- <= 0) return y;
      const h = await hazir(o);
      const c = await cagri(
        {
          anahtar: p.anahtar,
          model: p.model,
          system: kazu.sistemi(h),
          prompt: h.istem,
          tokens: kazu.CIKTI_TOKEN,
          ms: kazu.SURE_MS,
          effort: p.effort,
        },
        fetchFn,
      );
      y.cevaplar.push({ ornek: o.id, kosu, istem: ozet(h.istem), ...c });
      kaydet(y);
      // A refused key or an empty account fails every time; the other 89 requests are not worth sending.
      if (c.hata && /^saglayici_40[123]$/.test(c.hata)) return y;
    }
  return y;
}

if (import.meta.main) {
  const dur = (m: string): never => {
    console.error(m);
    process.exit(2);
  };
  const model = secenek('model') ?? '';
  if (!gecit.isValidModelId(model)) dur('Modeli yazın: --model yazar/model-adi');
  const effort = (secenek('effort') ?? gecit.reasoningEffortFor(model)) as ReasoningEffort;
  if (!/^(?:none|minimal|low)$/.test(effort)) dur('Geçersiz --effort değeri.');
  const kosu = Number(secenek('kosu') ?? esikler.kosuSayisi);
  if (!Number.isInteger(kosu) || kosu < 1 || kosu > 5) dur('--kosu 1 ile 5 arasında bir sayı olmalı.');
  const enCok = Number(secenek('en-cok') ?? Infinity);
  if (!(enCok >= 1)) dur('--en-cok 1 ya da daha büyük bir sayı olmalı.');
  // By name and from this folder only: nothing but a draft of the repository can be sent.
  const setAdi = process.argv.includes('--set') ? (secenek('set') ?? '') : null;
  const setYolu = setAdi === null ? SET_YOLU : new URL(`./${setAdi}.json`, import.meta.url);
  if (setAdi !== null && (!/^ayri-\d+$/.test(setAdi) || !existsSync(setYolu)))
    dur('--set yalnız bu klasördeki ayrı bir kümenin adını alır: --set ayri-1');
  const set = oku<OrnekSeti>(setYolu);
  if (setHatalari(set).length) dur('Set hatalı; önce node eval/danisman/olc.ts çalıştırın.');
  console.log(
    `${model}, effort ${effort}: ${set.ornekler.length} örnek x ${kosu} koşu = ${set.ornekler.length * kosu} istek.`,
  );
  if (!process.argv.includes('--calistir')) {
    console.log('İstek yapılmadı. Göndermek için: --anahtar <dosya> --calistir');
    process.exit(0);
  }
  const a = anahtarOku(secenek('anahtar'));
  if ('hata' in a) dur(a.hata);
  const tarih = secenek('tarih') ?? new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih)) dur('--tarih YYYY-AA-GG biçiminde olmalı.');
  const ad = `${model.replace(/[^a-z0-9.-]+/gi, '_')}-${effort}-set${set.surum}-${istemOzeti()}-${tarih}`;
  const yol = new URL(`./yanitlar/${ad}.json`, import.meta.url);
  mkdirSync(new URL('./', yol), { recursive: true });
  const y = await kos(
    { anahtar: 'anahtar' in a ? a.anahtar : '', model, effort, kosu, tarih, set, enCok },
    existsSync(yol) ? oku<Yanitlar>(yol) : null,
    (x) => writeFileSync(yol, `${JSON.stringify(x, null, 2)}\n`),
  );
  const hatali = y.cevaplar.filter((c) => c.hata);
  console.log(`${y.cevaplar.length} cevap kaydedildi: eval/danisman/yanitlar/${ad}.json`);
  if (hatali.length) {
    console.error(
      `${hatali.length} istek başarısız (${[...new Set(hatali.map((c) => c.hata))].join(', ')}). Nedeni giderip aynı komutu yeniden çalıştırın; gece yarısını geçtiyse --tarih ${tarih} ekleyin.`,
    );
    process.exit(1);
  }
  console.log(
    `Sıradaki: node eval/danisman/olc.ts --yanit eval/danisman/yanitlar/${ad}.json${setAdi === null ? '' : ` --set eval/danisman/${setAdi}.json`} --yaz`,
  );
}
