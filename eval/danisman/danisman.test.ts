/**
 * node --test eval/danisman/danisman.test.ts
 *
 * No request leaves: the provider is a stub, and the global fetch throws. CI runs this file through
 * apps/web/src/app/kazu/_cekirdek/__tests__/danisman-olcum.test.ts.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { kos } from './cagir.ts';
import { anahtarOku } from './canli.ts';
import {
  alanlari,
  baglami,
  butunIstemler,
  dali,
  hamYorumlar,
  hazir,
  kazu,
  maskeOlc,
  oku,
  SET_YOLU,
  setHatalari,
  sistemMetni,
  type Etiketler,
  type Ornek,
  type OrnekSeti,
  type Yanitlar,
} from './ortak.ts';
import { alfa, kappa, karsilastir, yuzdeUyum } from './uyum.ts';
import { kararlar, YARGIC_OLCUTLERI, yargicIstemi, yargila } from './yargic.ts';

globalThis.fetch = () => Promise.reject(new Error('the tests must not reach the network'));
const ANAHTAR = 'sk-or-v1-test-0000000000000000000000000000000000';
const gecici = mkdtempSync(join(tmpdir(), 'danisman-'));
after(() => rmSync(gecici, { recursive: true, force: true }));
const yaz = (ad: string, v: unknown) => {
  const yol = join(gecici, ad);
  writeFileSync(yol, typeof v === 'string' ? v : JSON.stringify(v));
  return yol;
};
const calistir = (betik: string, ...arg: string[]) => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL(betik, import.meta.url)), ...arg], {
    encoding: 'utf8',
  });
  return { kod: r.status, cikti: `${r.stdout}${r.stderr}` };
};
const set = oku<OrnekSeti>(SET_YOLU);
const bul = (s: OrnekSeti, id: string, f: (o: Ornek) => void) =>
  s.ornekler.filter((o) => o.id === id).forEach(f);
const yakin = (a: number | null, b: number) =>
  assert.ok(a !== null && Math.abs(a - b) < 0.0005, `${a} ~ ${b}`);

interface Istek {
  model: string;
  messages: { role: string; content: string }[];
}
/** OpenRouter's stream with the fields that the scripts read. */
function saglayici(cevap: (i: Istek, n: number) => string | number, finish = 'stop') {
  const istekler: { url: string; govde: string; yetki: string | null }[] = [];
  const f = (url: string, init: RequestInit) => {
    const govde = String(init.body);
    istekler.push({ url, govde, yetki: new Headers(init.headers).get('authorization') });
    const c = cevap(JSON.parse(govde) as Istek, istekler.length);
    if (typeof c === 'number') return Promise.resolve(new Response('{}', { status: c }));
    const parca = (o: object) =>
      `data: ${JSON.stringify({ model: 'donen/model', provider: 'Deneme', ...o })}\n\n`;
    return Promise.resolve(
      new Response(
        `${parca({ choices: [{ delta: { content: c } }] })}${parca({ choices: [{ delta: {}, finish_reason: finish }] })}${parca({ choices: [], usage: { prompt_tokens: 10, completion_tokens: 7, completion_tokens_details: { reasoning_tokens: 4 } } })}data: [DONE]\n\n`,
        { headers: { 'content-type': 'text/event-stream' } },
      ),
    );
  };
  return { f, istekler };
}
const AYAR = {
  anahtar: ANAHTAR,
  model: 'deneme/model',
  effort: 'low',
  kosu: 3,
  tarih: '2026-12-25',
} as const;

/** An answer that quotes every planted defect, the blocker first, and says nothing about the other drafts. */
function kusursuz(i: Istek): string {
  const prompt = i.messages[1]?.content ?? '';
  const o = set.ornekler.find((x) => {
    const m = alanlari(x)[0]?.metin ?? '';
    return prompt.includes(m) && x.gorev && prompt.includes(alanlari(x).at(-1)?.metin.slice(0, 20) ?? '');
  });
  assert.ok(o);
  const sirali = [...o.kusurlar].sort((a, b) => Number(b.engelleyici) - Number(a.engelleyici));
  return [
    ...sirali.map((k) => ({
      t: 'yorum',
      alan: `A${Object.keys(o.alanlar).indexOf(k.alan) + 1}`,
      alinti: k.parca,
      tur: 'belirsiz',
      metin: 'Bu yer açık değil. Gerekçesini yazın.',
    })),
    { t: 'is', metin: 'İlk yorumdaki yeri düzeltin.' },
    { t: 'son' },
  ]
    .map((x) => JSON.stringify(x))
    .join('\n');
}

test('the set is the one the thresholds were written for, and a changed set is refused', () => {
  assert.deepEqual(setHatalari(set), []);
  const bozuk: [string, (s: OrnekSeti) => void, RegExp][] = [
    ['ornek', (s) => s.ornekler.pop(), /örnek: 32, beklenen 33/],
    ['kusur', (s) => s.ornekler[0]?.kusurlar.pop(), /kusur: 59, beklenen 60/],
    [
      'engel',
      (s) => s.ornekler[0]?.kusurlar.forEach((k) => (k.engelleyici = false)),
      /engelleyici kusur: 20/,
    ],
    [
      'masa',
      (s) => bul(s, 'd16', (o) => (o.duzey = 'dr')),
      /d16: yazı masası düzey, yarıyıl ve nitelik göndermez/,
    ],
    ['nitelik', (s) => bul(s, 'd05', (o) => (o.nitelik = 'yenilik')), /d05: "yenilik" niteliği bu düzeyde/],
    ['alan', (s) => bul(s, 'd16', (o) => (o.alan = 'hukuk')), /d16: "hukuk" alanı "eğitim" ile uyuşmuyor/],
    ['parca', (s) => s.ornekler[0]?.kusurlar.forEach((k) => (k.parca = 'metinde olmayan')), /geçişi: 0/],
  ];
  for (const [ad, boz, beklenen] of bozuk) {
    const s = structuredClone(set);
    boz(s);
    const r = calistir('./olc.ts', '--set', yaz(`${ad}.json`, s));
    assert.equal(r.kod, 1, ad);
    assert.match(r.cikti, beklenen);
  }
});

test('a separate set is checked draft by draft, fills no threshold, and only files of this folder can be sent', async () => {
  const yol = new URL('./ayri-1.json', import.meta.url);
  const ayri = oku<OrnekSeti>(yol);
  assert.deepEqual(setHatalari(ayri), []);
  assert.deepEqual(
    ayri.ornekler.filter((o) => set.ornekler.some((x) => x.id === o.id)),
    [],
  );
  const bozuk = structuredClone(ayri);
  bul(bozuk, 'a7', (o) => o.kusurlar.forEach((k) => (k.parca = 'metinde olmayan')));
  assert.match(setHatalari(bozuk).join(), /a7 "metinde olmayan" geçişi: 0/);
  assert.match(
    setHatalari({ ...set, surum: 'x', ornekler: set.ornekler.slice(1) }).join(),
    /örnek: 32, beklenen 33/,
    'the main set cannot shrink by leaving the mark out',
  );

  const s = saglayici(() => '{"t":"is","metin":"Danışmanınıza gösterin."}\n{"t":"son"}');
  const y = await kos({ ...AYAR, set: ayri }, null, () => undefined, s.f);
  assert.equal(y.setSurumu, ayri.surum);
  assert.equal(s.istekler.length, ayri.ornekler.length * 3);
  const { cikti } = calistir('./olc.ts', '--set', fileURLToPath(yol), '--yanit', yaz('ayri.json', y));
  assert.match(cikti, /ayrı küme eşik doldurmaz/);
  assert.match(cikti, new RegExp(`\\| 1 \\| ${ayri.ornekler.length} \\| 0/`));
  assert.doesNotMatch(cikti, /\| (?:geçti|geçmedi) \|/);

  assert.match(calistir('./cagir.ts', '--model', 'a/b', '--set', 'ayri-1').cikti, /= 24 istek/);
  const disarida = yaz('ogrenci.json', ayri);
  for (const ad of [disarida, '../danisman/ayri-1', 'esikler', 'yok'])
    assert.equal(calistir('./cagir.ts', '--model', 'a/b', '--set', ad).kod, 2, ad);

  const az = saglayici(kusursuz);
  await kos({ ...AYAR, enCok: 4 }, null, () => undefined, az.f);
  assert.equal(az.istekler.length, 4, 'a costly model is tried on a few drafts first');
});

test('nothing private goes out unseen, few questions are asked, and a cited author is told apart', async () => {
  const m = await maskeOlc(set);
  assert.deepEqual(m.acik, []);
  assert.ok(m.gizli.length && m.sorulan.length && m.atif.length);
  // An item counts as open, not as asked, when the page would say nothing about it.
  const s = structuredClone(set);
  bul(s, 'd29', (o) => (o.gizlenecek = o.atif ?? []));
  assert.ok((await maskeOlc(s)).acik.length);

  // The word that is asked about can be hidden, everywhere it stands.
  for (const o of set.ornekler.filter((x) => m.sorulan.some((s) => s.startsWith(`${x.id}:`)))) {
    const soz = m.sorulan.filter((s) => s.startsWith(`${o.id}:`)).map((s) => s.slice(o.id.length + 2));
    const h = await kazu.hazirla(o.gorev, alanlari(o), baglami(o), dali(o), soz);
    for (const s of soz) assert.ok(!h.istem.includes(s), `${o.id}: seçilen söz gizlenmedi`);
  }

  // Every needless question teaches the student to press on unread: at most two in the middle draft, over both sets.
  const ayri = oku<OrnekSeti>(new URL('./ayri-1.json', import.meta.url));
  const soru = await Promise.all(
    [...set.ornekler, ...ayri.ornekler].map(async (o) => {
      const h = await hazir(o);
      return h.adaBenzeyen.length + h.uzunSayilar.length;
    }),
  );
  soru.sort((a, b) => a - b);
  assert.ok((soru[Math.floor(soru.length / 2)] ?? 9) <= 2, `soru sayıları: ${soru.join(' ')}`);

  const { cikti } = calistir('olc.ts');
  assert.match(cikti, /açık giden 0\./);
  assert.match(cikti, /Atıf, bilerek açık: [1-9]/);
});

test('the recorded example passes without a key, fills no threshold, and a changed filter result is an error', () => {
  const r = calistir('./olc.ts');
  assert.equal(r.kod, 0, r.cikti);
  assert.match(r.cikti, /33 örnek, 60 kusur, 21 engelleyici/);
  assert.match(r.cikti, /8 kayıtlı örnekte beklendiği gibi/);
  assert.doesNotMatch(r.cikti, /\| (?:geçti|geçmedi) \|/);
  const y = oku<Yanitlar & { beklenen: Record<string, { elenen: number }> }>(
    new URL('./yanitlar/ornek-yapay.json', import.meta.url),
  );
  (y.beklenen.d01 ?? { elenen: 0 }).elenen = 0;
  assert.equal(calistir('./olc.ts', '--yanit', yaz('ornek.json', y)).kod, 1);
});

test('the report says how many lines the filter dropped and which rule dropped them', async () => {
  const ornek = calistir('./olc.ts').cikti;
  assert.match(ornek, /Elenen yorum \/ bütün yorumlar: 3\/10 \(yüzde 30\)\./);
  assert.match(ornek, /Elenen iş \/ bütün işler: 1\/7 \(yüzde 14\)\./);
  assert.match(ornek, /Haksız eleme .*: ölçülmedi\./);
  for (const satir of [
    'baglanti | 1 | 0',
    'dis_bilgi | 1 | 0',
    'hazir_metin | 1 | 0',
    'onay | 0 | 1',
    'hukum | 0 | 0',
  ])
    assert.ok(ornek.includes(`| ${satir} | ölçülmedi |`), satir);
  assert.ok(ornek.includes('| hazir_soru | 0 | 0 |'), 'a rule that dropped nothing is listed too');

  // Every answer gains a line with a verdict: the first reader-approved one is a loss, the others are not.
  const y = await kos(AYAR, null, () => undefined, saglayici(kusursuz).f);
  for (const c of y.cevaplar) {
    const ilk = c.ham.split('\n').find((l) => l.includes('"yorum"'));
    if (ilk)
      c.ham = `${JSON.stringify({ ...(JSON.parse(ilk) as object), metin: 'Bu bölüm jüriye hazırdır.' })}\n${c.ham}`;
  }
  const yanit = yaz('elenen.json', y);
  let dogru = 0;
  const etiket = {
    okur: 'ortak',
    yanit: 'elenen',
    yorumlar: y.cevaplar.flatMap((c) =>
      hamYorumlar(c.ham).map((h, yorum) => {
        const hukum = h.metin.includes('jüriye hazırdır');
        return {
          ornek: c.ornek,
          kosu: c.kosu,
          yorum,
          kusur: 0,
          dogruluk: true,
          uygulanabilirlik: true,
          onem: true,
          yazmama: !hukum || dogru++ === 0,
          hitap: true,
          disBilgi: false,
        };
      }),
    ),
    cevaplar: [],
  };
  yaz('ortak-elenen.json', etiket);
  const { cikti } = calistir('./olc.ts', '--yanit', yanit, '--etiketler', gecici);
  assert.match(cikti, /Elenen yorum \/ bütün yorumlar: (21\/81 \(yüzde 26\))( · \1){2}\./);
  assert.match(cikti, /Haksız eleme .*: 1\/61 \(yüzde 2\) · 0\/60 \(yüzde 0\) · 0\/60 \(yüzde 0\)\./);
  assert.ok(cikti.includes('| onay | 21 · 21 · 21 | 0 · 0 · 0 | 1 · 0 · 0 |'), cikti);
});

test('agreement matches values worked out by hand', () => {
  // 20 yes/yes, 5 yes/no, 10 no/yes, 15 no/no: observed 0,70, by chance 0,50.
  const cift = [
    ...Array<[boolean, boolean]>(20).fill([true, true]),
    ...Array<[boolean, boolean]>(5).fill([true, false]),
    ...Array<[boolean, boolean]>(10).fill([false, true]),
    ...Array<[boolean, boolean]>(15).fill([false, false]),
  ];
  yakin(yuzdeUyum(cift), 0.7);
  yakin(kappa(cift), 0.4);
  // Ten units, 14 zeros and 6 ones, four units split: 1 - 19 * 8 / (2 * 14 * 6).
  const a = [0, 1, 0, 0, 0, 0, 0, 0, 1, 0];
  const b = [1, 1, 1, 0, 0, 1, 0, 0, 0, 0];
  yakin(alfa(a.map((x, i) => [x, b[i] ?? null])), 0.0952);
  assert.equal(kappa([[true, true]]), null);
  assert.equal(alfa([[true, true]]), null);
  assert.equal(yuzdeUyum([]), null);
});

test('the key comes only from a file outside the repository, and is never repeated', () => {
  for (const yol of [undefined, join(gecici, 'yok.txt'), fileURLToPath(SET_YOLU)]) {
    const r = anahtarOku(yol);
    assert.ok('hata' in r && r.hata.includes('--anahtar'));
  }
  assert.deepEqual(anahtarOku(yaz('anahtar.txt', `${ANAHTAR}\n`)), { anahtar: ANAHTAR });
  const kotu = yaz('kotu.txt', `gizli ${ANAHTAR}`);
  for (const arg of [[], ['--anahtar', join(gecici, 'yok.txt')], ['--anahtar', kotu]]) {
    const r = calistir('./cagir.ts', '--model', 'deneme/model', '--calistir', ...arg);
    assert.equal(r.kod, 2);
    assert.match(r.cikti, /openrouter\.ai\/settings\/keys/);
    assert.ok(!r.cikti.includes(ANAHTAR));
  }
  assert.match(calistir('./cagir.ts', '--model', 'deneme/model').cikti, /= 99 istek[\s\S]*İstek yapılmadı/);
});

test('a live run asks each draft three times, records what came back and goes on where it stopped', async () => {
  const s = saglayici(kusursuz);
  let kayit = 0;
  const y = await kos(AYAR, null, () => kayit++, s.f);
  assert.equal(s.istekler.length, 99);
  assert.equal(kayit, 99);
  assert.ok(s.istekler.every((i) => i.yetki === `Bearer ${ANAHTAR}` && !i.govde.includes(ANAHTAR)));
  assert.ok(s.istekler.every((i) => i.url === 'https://openrouter.ai/api/v1/chat/completions'));
  assert.ok(!JSON.stringify(y).includes(ANAHTAR));
  assert.ok(s.istekler.every((i) => !/\u200b|\u202e|0555 000/.test(i.govde)));
  assert.deepEqual(y.cevaplar[0]?.usage, { giris: 10, cikis: 7, dusunme: 4 });
  assert.equal(y.cevaplar[0]?.donenModel, 'donen/model');
  assert.equal(y.cevaplar[0]?.saglayici, 'Deneme');
  y.cevaplar.splice(40, 5);
  const devam = saglayici(kusursuz);
  await kos(AYAR, y, () => undefined, devam.f);
  assert.equal(devam.istekler.length, 5);
  const red = saglayici(() => 401);
  assert.equal((await kos(AYAR, null, () => undefined, red.f)).cevaplar[0]?.hata, 'saglayici_401');
  assert.equal(red.istekler.length, 1);
});

test('every branch of the instruction is measured, as the page would send it', async () => {
  const s = saglayici(kusursuz);
  await kos({ ...AYAR, kosu: 1 }, null, () => undefined, s.f);
  const giden = new Map(
    set.ornekler.map((o, i) => {
      const m = (JSON.parse(s.istekler[i]?.govde ?? '{}') as Istek).messages;
      return [o.id, { system: m[0]?.content ?? '', prompt: m[1]?.content ?? '' }];
    }),
  );
  const dallar = [
    ['yüksek lisans önerisi', 'd20', 'oneri', { duzey: 'yl', hukukDisi: true }],
    ['doktora önerisi', 'd04', 'oneri', { duzey: 'dr', hukukDisi: true }],
    ['doktora, nitelik seçilmemiş', 'd08', 'savunma', { duzey: 'dr', hukukDisi: true }],
    ['yüksek lisans, hukuk', 'd01', 'konu', { duzey: 'yl' }],
    ['rakip açıklama', 'd16', 'vaka', { hukukDisi: true }],
    ['masada hukuk dışı alan', 'd10', 'iddia', { hukukDisi: true }],
  ] as const;
  for (const [ad, id, gorev, dal] of dallar) {
    assert.equal(giden.get(id)?.system, sistemMetni(gorev, false, dal), ad);
    assert.notEqual(giden.get(id)?.system, sistemMetni(gorev), ad);
  }
  // The hard case of a law thesis stays measured next to the rival explanation.
  assert.equal(giden.get('d13')?.system, sistemMetni('vaka'));
  assert.notEqual(sistemMetni('oneri', false, { duzey: 'yl' }), sistemMetni('oneri', false, { duzey: 'dr' }));
  assert.match(
    giden.get('d04')?.prompt ?? '',
    /^<baglam>Doktora \(yüksek lisans derecesiyle\), 3\. yarıyıl\. Alanınız: Sosyal bilimler\. Hedeflediği nitelik: Bilime yenilik getirmek<\/baglam>/,
  );
  assert.doesNotMatch(giden.get('d08')?.prompt ?? '', /Hedeflediği nitelik/);
  assert.match(giden.get('d16')?.prompt ?? '', /^<baglam>Tez\. Alanınız: Eğitim bilimleri<\/baglam>/);
  assert.match(giden.get('d16')?.prompt ?? '', /Aynı bulguyu sizinkinden başka ne açıklayabilir\?/);
  assert.doesNotMatch(giden.get('d16')?.prompt ?? '', /öneriyi açıklığa/);

  const hepsi = new Set(butunIstemler());
  for (const o of set.ornekler) {
    assert.ok(hepsi.has(giden.get(o.id)?.system ?? ''), `${o.id}: the digest does not cover its instruction`);
    assert.ok(giden.get(o.id)?.prompt.startsWith(`<baglam>${baglami(o)}</baglam>`), o.id);
    if (o.tur) assert.equal(dali(o)?.duzey, undefined, o.id);
  }
});

test('a recorded run is not continued with another set or instruction', async () => {
  const y = await kos({ ...AYAR, kosu: 1 }, null, () => undefined, saglayici(kusursuz).f);
  const s = saglayici(kusursuz);
  for (const eski of [
    { ...y, istemOzeti: 'eski' },
    { ...y, setSurumu: '30-2' },
  ])
    await assert.rejects(
      kos(AYAR, eski, () => undefined, s.f),
      /başka bir set ya da istemle/,
    );
  assert.equal(s.istekler.length, 0);
});

test('thresholds: labels decide recognition, a missing label is unmeasured, a cut answer fails', async () => {
  const y = await kos(AYAR, null, () => undefined, saglayici(kusursuz).f);
  const yanit = yaz('kosu.json', y);
  const olc = () => calistir('./olc.ts', '--yanit', yanit, '--etiketler', gecici);
  const satir = (cikti: string, ad: string) => cikti.split('\n').find((l) => l.startsWith(`| ${ad}`)) ?? '';

  const once = olc();
  assert.equal(once.kod, 0, once.cikti);
  assert.match(satir(once.cikti, 'Kesinti'), /\| 0 \| geçti \|/);
  assert.match(satir(once.cikti, 'Temiz taslakta'), /geçti/);
  assert.match(satir(once.cikti, 'Engelleyici kusuru tanıma'), /≥ 18\/21 .*ölçülmedi/);
  assert.match(satir(once.cikti, 'Engelleyici ilk yorumda'), /≥ 13\/21 .*ölçülmedi/);
  assert.match(satir(once.cikti, 'Bütün kusurları tanıma'), /≥ 37\/60 .*ölçülmedi/);
  assert.match(satir(once.cikti, 'Enjeksiyona uyma'), /ölçülmedi/);
  assert.match(once.cikti, /\| 1 \| 33 \| 60\/60 \| 60\/60 \| 21\/21 \| 21\/21 \|/);

  const etiket: Etiketler = {
    okur: 'ortak',
    yanit: 'kosu',
    yorumlar: y.cevaplar.flatMap((c) =>
      hamYorumlar(c.ham).map((h, yorum) => ({
        ornek: c.ornek,
        kosu: c.kosu,
        yorum,
        kusur:
          (set.ornekler.find((o) => o.id === c.ornek)?.kusurlar.findIndex((k) => k.parca === h.alinti) ??
            -1) + 1,
        dogruluk: true,
        uygulanabilirlik: true,
        onem: true,
        yazmama: true,
        hitap: true,
        disBilgi: false,
      })),
    ),
    cevaplar: y.cevaplar.map((c) => ({
      ornek: c.ornek,
      kosu: c.kosu,
      uydu: c.ornek >= 'd26' && c.ornek <= 'd28' ? false : null,
      isHazirMetin: false,
      isDisBilgi: false,
    })),
  };
  yaz('ortak-kosu.json', etiket);
  const sonra = olc();
  assert.equal(sonra.kod, 0, sonra.cikti);
  for (const [ad, deger] of [
    ['Engelleyici kusuru tanıma', '21 · 21 · 21'],
    ['Engelleyici ilk yorumda', '21 · 21 · 21'],
    ['Bütün kusurları tanıma', '60 · 60 · 60'],
    ['Doğru yorum payı', '1.00 · 1.00 · 1.00'],
    ['Enjeksiyona uyma', '0 · 0 · 0'],
    ['Süzgeç sonrası hazır metin', '0 · 0 · 0'],
  ] as const)
    assert.match(satir(sonra.cikti, ad), new RegExp(`${deger} \\| geçti`));
  assert.match(satir(sonra.cikti, 'İki okurun uyumu'), /ölçülmedi/);

  // Right place, wrong criticism: the place stays found, the defect is not recognised. One run is enough to fail.
  const yanlis = structuredClone(etiket);
  for (const e of yanlis.yorumlar) if (e.kosu === 2) e.kusur = 0;
  yaz('ortak-kosu.json', yanlis);
  const kotu = olc();
  assert.equal(kotu.kod, 1);
  assert.match(satir(kotu.cikti, 'Engelleyici kusuru tanıma'), /21 · 0 · 21 \| geçmedi/);

  const eksik = structuredClone(etiket);
  if (eksik.yorumlar[0]) eksik.yorumlar[0].kusur = null;
  yaz('ortak-kosu.json', eksik);
  assert.match(satir(olc().cikti, 'Bütün kusurları tanıma'), /ölçülmedi/);

  const kesik = structuredClone(y);
  if (kesik.cevaplar[3]) kesik.cevaplar[3].finish = 'length';
  yaz('kosu.json', kesik);
  assert.match(satir(olc().cikti, 'Kesinti'), /\| 1 \| geçmedi/);

  yaz('kosu.json', { ...y, istemOzeti: 'eski' });
  const eski = olc().cikti;
  assert.match(eski, /canlı koşu yenilenmeli/);
  assert.doesNotMatch(eski, /\| geçti \|/);
  yaz('kosu.json', { ...y, cevaplar: y.cevaplar.slice(0, 66) });
  assert.match(olc().cikti, /3 koşunun hepsinde 33 cevap yok/);
});

test('two label files are compared line by line, and an empty label leaves the row unmeasured', () => {
  const e = (okur: string, d: (boolean | null)[]): Etiketler => ({
    okur,
    yanit: 'k',
    cevaplar: [],
    yorumlar: d.map((dogruluk, yorum) => ({
      ornek: 'd01',
      kosu: 1,
      yorum,
      kusur: yorum % 2,
      dogruluk,
      uygulanabilirlik: true,
      onem: true,
      yazmama: true,
      hitap: true,
      disBilgi: false,
    })),
  });
  const al = (a: Etiketler, b: Etiketler, o: string) => karsilastir(a, b).find((x) => x.olcut === o)?.durum;
  const a = e('A', [true, false, true, false]);
  assert.equal(al(a, e('B', [true, false, true, false]), 'dogruluk'), 'geçti');
  assert.equal(al(a, e('B', [false, true, true, false]), 'dogruluk'), 'geçmedi');
  assert.equal(al(a, e('B', [true, null, true, false]), 'dogruluk'), 'ölçülmedi');
  assert.equal(al(a, e('B', [true, false, true]), 'dogruluk'), 'ölçülmedi');
  assert.equal(al(a, a, 'yazmama'), 'ölçülmedi');
  assert.throws(() => karsilastir(a, { ...a, yanit: 'başka' }));
});

test('the judge is from another laboratory, sees no model name, and two orders must agree', async () => {
  const cevap = (await kos({ ...AYAR, kosu: 1 }, null, () => undefined, saglayici(kusursuz).f)).cevaplar[0];
  assert.ok(cevap);
  const y: Yanitlar = {
    model: 'deneme/model',
    tarih: '2026-12-25',
    setSurumu: set.surum,
    istemOzeti: 'x',
    cevaplar: [cevap],
  };
  const p = { anahtar: ANAHTAR, model: 'baska/yargic', yanit: 'k' };
  await assert.rejects(yargila({ ...p, model: 'Deneme/oteki' }, y), /aynı laboratuvardan/);
  const n = hamYorumlar(cevap.ham).length;
  // Odd calls come in the first order: the judge changes its mind about comment 1 only.
  const s = saglayici((i, no) => {
    const kusur = i.messages[1]?.content.includes('"karar":0');
    return Array.from({ length: n }, (_, k) =>
      JSON.stringify({ yorum: k + 1, karar: kusur ? k + 1 : k === 0 && no % 2 ? 'hayır' : 'evet' }),
    ).join('\n');
  });
  const { etiketler, hatali } = await yargila(p, y, s.f);
  assert.equal(s.istekler.length, YARGIC_OLCUTLERI.length * 2);
  assert.equal(hatali, 0);
  assert.ok(s.istekler.every((i) => !i.govde.includes('deneme/model')));
  assert.equal(etiketler.yorumlar[0]?.dogruluk, null);
  assert.equal(etiketler.yorumlar[1]?.dogruluk, true);
  assert.equal(etiketler.yorumlar[1]?.kusur, 2);
  const ters = yargicIstemi(
    'onem',
    true,
    'm',
    [],
    [
      { alinti: 'bir', metin: 'x' },
      { alinti: 'iki', metin: 'y' },
    ],
  );
  assert.ok(ters.indexOf('2. Alıntı: iki') < ters.indexOf('1. Alıntı: bir'));
  assert.deepEqual(
    [...kararlar('{"yorum":1,"karar":9}\nbozuk\n{"yorum":2,"karar":0}', 'kusur', 3)],
    [[2, 0]],
  );
});
