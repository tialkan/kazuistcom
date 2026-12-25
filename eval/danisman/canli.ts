/**
 * The one place of the measurement that reaches a provider; used by cagir.ts and yargic.ts. The key is read from a
 * file, goes into the request header and nowhere else: no message, file or error of these scripts carries it.
 */
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FetchLike, ReasoningEffort } from '../../packages/ai-gateway/src/browser.ts';
import { gecit } from './ortak.ts';

const DEPO = fileURLToPath(new URL('../../', import.meta.url));
const NE_YAPMALI = `Anahtar dosyası gerekiyor: --anahtar <dosya yolu>
1. https://openrouter.ai/settings/keys adresinde yalnız bu ölçüm için, harcama sınırı olan bir anahtar oluşturun.
2. Anahtarı depo dışında bir dosyaya tek satır olarak kaydedin (örnek: ~/Desktop/kazuist-openrouter.txt).
3. Anahtarı sohbete, komuta ya da depoya yazmayın; komuta yalnız dosyanın yolunu verin.`;

/** The key in the file, or a message that says what to do; the message never repeats what the file holds. */
export function anahtarOku(yol: string | undefined): { anahtar: string } | { hata: string } {
  if (!yol) return { hata: NE_YAPMALI };
  const tam = resolve(yol.replace(/^~(?=\/)/, homedir()));
  if (!relative(DEPO, tam).startsWith('..'))
    return { hata: `Anahtar dosyası deponun içinde olamaz.\n${NE_YAPMALI}` };
  let anahtar: string;
  try {
    anahtar = readFileSync(tam, 'utf8').trim();
  } catch {
    return { hata: `Dosya okunamadı.\n${NE_YAPMALI}` };
  }
  return gecit.keyProblem(anahtar)
    ? { hata: `Dosyada tek satırlık bir anahtar yok.\n${NE_YAPMALI}` }
    : { anahtar };
}

export interface CanliCevap {
  ham: string;
  finish: string | null;
  donenModel?: string;
  saglayici?: string;
  usage?: { giris: number; cikis: number; dusunme?: number };
  hata?: string;
}

/** Model, company and reasoning tokens stand in the stream, but the gateway does not pass them on. */
function kunye(akis: string): Pick<CanliCevap, 'donenModel' | 'saglayici'> & { dusunme?: number } {
  const out: ReturnType<typeof kunye> = {};
  for (const l of akis.split('\n')) {
    if (!l.startsWith('data: {')) continue;
    try {
      const d = JSON.parse(l.slice(6)) as {
        model?: unknown;
        provider?: unknown;
        usage?: { completion_tokens_details?: { reasoning_tokens?: unknown } } | null;
      };
      if (typeof d.model === 'string') out.donenModel = d.model;
      if (typeof d.provider === 'string') out.saglayici = d.provider;
      const r = d.usage?.completion_tokens_details?.reasoning_tokens;
      if (typeof r === 'number') out.dusunme = r;
    } catch {
      // A half line says nothing.
    }
  }
  return out;
}

/** One request, never repeated. An error becomes its name and status; the provider's own words are not kept. */
export async function cagri(
  p: {
    anahtar: string;
    model: string;
    system: string;
    prompt: string;
    tokens: number;
    ms: number;
    effort: ReasoningEffort;
  },
  fetchFn: FetchLike = (i, init) => fetch(i, init),
): Promise<CanliCevap> {
  const prompt = gecit.stripInvisible(p.prompt);
  // The product's last check before sending, here as well: nothing structural may be left unmasked.
  if ((await gecit.scrub(prompt)).mapping.size) return { ham: '', finish: null, hata: 'maskesiz_metin' };
  let kopya: Promise<string> = Promise.resolve('');
  const adapter = gecit.openRouterAdapter({
    fetch: async (i, init) => {
      const res = await fetchFn(i, init);
      kopya = res
        .clone()
        .text()
        .catch(() => '');
      return res;
    },
  });
  const sinir = gecit.outputBudget(p.effort, { tokens: p.tokens, ms: p.ms });
  let ham = '';
  let finish: string | null = null;
  let usage: CanliCevap['usage'];
  let hata: string | undefined;
  try {
    for await (const c of adapter.stream(
      {
        provider: 'openrouter',
        model: p.model,
        system: p.system,
        prompt,
        maxOutputTokens: sinir.tokens,
        reasoningEffort: p.effort,
      },
      { apiKey: p.anahtar, timeoutMs: sinir.ms, openRouter: { zdr: false } },
    )) {
      if (c.type === 'text') ham += c.text;
      else if (c.type === 'finish') finish = c.reason;
      else usage = { giris: c.inputTokens, cikis: c.outputTokens };
    }
  } catch (e) {
    hata = e instanceof gecit.ProviderError ? `saglayici_${e.status}` : 'baglanti';
  }
  const { dusunme, ...k } = kunye(hata ? '' : await kopya);
  return {
    ham,
    finish,
    ...k,
    ...(usage ? { usage: { ...usage, ...(dusunme === undefined ? {} : { dusunme }) } } : {}),
    ...(hata ? { hata } : {}),
  };
}
