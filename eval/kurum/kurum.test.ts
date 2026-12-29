import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Deger, Hucre, Liste, Universite } from '../../content/kurum/tipler.ts';
import { enstituler, kural, KURALLAR } from '../../content/kurum/index.ts';
import { ALAN_ADLARI, DUZEYLER, duz, sayiAlintida, sayiDeseni, YOK, yokla } from './alanlar.ts';
import { birlestir } from './birlestir.ts';
import { denetle, dosyadan, icerik, kuralDosyalari } from './dogrula.ts';
import { listeSemasi } from './sema.ts';

const metin = dosyadan();
const ornek = () => structuredClone(icerik('bau.json')) as Universite;
const ilk = (h: Hucre): Deger => {
  assert.equal(h.durum, 'var');
  const [d] = (h as Extract<Hucre, { durum: 'var' }>).degerler;
  assert.ok(d);
  return d;
};
const hatasi = (degistir: (u: Universite) => void): string => {
  const u = ornek();
  degistir(u);
  return denetle(u, metin).hatalar.join('\n');
};

/** Quotes from texts that are not stored here (README, "Telif"); only `--yerel` checks them. */
const BAKILAMAYAN: Record<string, number> = {
  'ankara.json': 9,
  'asbu.json': 2,
  'bau.json': 0,
  'erciyes.json': 9,
  'istanbul.json': 3,
  'itu.json': 71,
};

test('every rule file passes, and the number of quotes not checked here is known', () => {
  const dosyalar = kuralDosyalari();
  assert.deepEqual([...dosyalar].sort(), Object.keys(BAKILAMAYAN));
  for (const f of dosyalar) {
    const s = denetle(icerik(f), metin);
    assert.deepEqual(s.hatalar, [], f);
    assert.equal(s.bakilamayan, BAKILAMAYAN[f], f);
  }
});

test('the content is what the two readings give', () => {
  const { universiteler, ayrismalar } = birlestir();
  for (const u of universiteler) assert.deepEqual(icerik(`${u.id}.json`), JSON.parse(JSON.stringify(u)));
  const kayitli = JSON.parse(readFileSync(new URL('./ayrismalar.json', import.meta.url), 'utf8')) as unknown;
  assert.deepEqual(kayitli, ayrismalar);
});

test('an invented quote is refused', () => {
  assert.match(
    hatasi((u) => (ilk(u.alanlar.azamiSure.yl).alinti = 'program en çok altı yarıyılda biter')),
    /quote not found/,
  );
});

test('a number that the quote does not give is refused', () => {
  assert.match(
    hatasi((u) => (ilk(u.alanlar.azamiSure.yl).sayi = 5)),
    /5 is not in the quote/,
  );
});

test('a number past the national limit is refused', () => {
  const s = hatasi((u) => Object.assign(ilk(u.alanlar.azamiSure.yl), { sayi: 8, yok: 'daha-genis' }));
  assert.match(s, /8 passes the YÖK limit/);
});

test('a changed source text, an unknown source, code or host is refused', () => {
  assert.match(denetle(ornek(), (id) => `${metin(id) ?? ''} `).hatalar.join(), /text changed/);
  assert.match(
    hatasi((u) => (ilk(u.alanlar.azamiSure.yl).kaynak = 'yok-boyle')),
    /unknown source/,
  );
  assert.match(
    hatasi((u) => (ilk(u.alanlar.seminer.yl).kod = 'belki')),
    /unknown code/,
  );
  assert.match(
    hatasi((u) => (u.resmiSayfa = 'https://ornek.com/yonetmelik')),
    /not an official host/,
  );
});

test('a text missing from the repository is an error only when it should be there', () => {
  assert.match(denetle(ornek(), () => null).hatalar.join(), /missing from eval/);
  const itu = denetle(icerik('itu.json'), metin);
  assert.ok(itu.bakilamayan > 0);
  assert.deepEqual(itu.hatalar, []);
});

test('Turkish numbers are read as words, digits and ordinals, never inside another word', () => {
  const bul = (n: number, s: string) => new RegExp(sayiDeseni(n), 'iu').test(s);
  assert.ok(bul(21, 'toplam yirmi bir krediden') && bul(21, 'yirmibir kredi') && bul(21, '21 kredi'));
  assert.ok(bul(2, 'ikinci yarıyılın sonuna') && bul(240, 'iki yüz kırk AKTS'));
  assert.ok(!bul(1, '21 kredi') && !bul(6, 'altında') && !bul(1, 'birim'));
  assert.ok(sayiAlintida('en çok altı yarıyılda', 6, 'yariyil'));
  assert.ok(!sayiAlintida('altı ders. Dört yarıyıl', 6, 'yariyil'));
});

test('comparison with the national limit follows the direction of the rule', () => {
  assert.equal(yokla('azamiSure', 'yl', 6, 'yariyil'), 'ayni');
  assert.equal(yokla('tezIzlemeRaporu', 'dr', 4, 'rapor'), 'daha-siki');
  assert.equal(yokla('kredi', 'yl', 18, 'kredi'), 'daha-genis');
  assert.equal(yokla('teslimSavunma', 'dr', 30, 'gun'), 'ayni');
});

test('the national numbers are in the national text, in the article given', () => {
  const m = duz(metin('yok-yonetmelik') ?? '');
  for (const a of ALAN_ADLARI)
    for (const d of DUZEYLER) {
      const y = YOK[a]?.[d];
      if (!y) continue;
      const [md, fikra] = y[1].split('/');
      const govde = m.split(new RegExp(`MADDE ${md}\\s?-`))[1]?.split(/MADDE \d+\s?-/)[0] ?? '';
      const f = govde.split(`(${fikra})`)[1]?.split(/\(\d+\)/)[0] ?? '';
      assert.match(f, new RegExp(sayiDeseni(y[0]), 'iu'), `${a}.${d} ${y[1]}: ${f.slice(0, 200)}`);
    }
});

test('the national semesters are those of the roadmap page', () => {
  const y = readFileSync(
    new URL('../../apps/web/src/app/kazu/_cekirdek/yolculuk.ts', import.meta.url),
    'utf8',
  );
  const [dr, drl] = (['dr', 'drl'] as const).map((d) =>
    (['dersSuresi', 'yeterlikSuresi', 'azamiSure'] as const).map((a) => YOK[a]?.[d]?.[0]).join(', '),
  );
  assert.ok(y.includes(`dr: doktora(${dr})`) && y.includes(`drl: doktora(${drl})`));
  for (const [id, a] of [
    ['danisman', 'danismanAtama'],
    ['konu', 'tezKonusu'],
    ['dersler', 'dersSuresi'],
    ['savunma', 'azamiSure'],
  ] as const)
    assert.ok(y.includes(`{ id: '${id}', yariyil: ${YOK[a]?.yl?.[0]},`), id);
});

test('the list has every university once, with the counts of the source pages', () => {
  const ham = icerik('universiteler.json');
  assert.ok(listeSemasi.safeParse(ham).success, JSON.stringify(listeSemasi.safeParse(ham).error?.issues));
  const l = ham as Liste;
  assert.equal(l.universiteler.length, 223);
  assert.equal(new Set(l.universiteler.map((u) => u.ad)).size, 223);
  for (const k of l.kaynaklar)
    assert.equal(l.universiteler.filter((u) => u.tur === k.tur).length, k.sayi, k.tur);
  const kurallar = l.universiteler.filter((u) => u.kural !== null);
  assert.deepEqual(kurallar.map((u) => `${u.kural}.json`).sort(), kuralDosyalari().sort());
  for (const u of kurallar) assert.equal((icerik(`${u.kural}.json`) as Universite).ad, u.ad);
});

test('a student sees the rules of the university and of the chosen institute only', () => {
  const u = KURALLAR.asbu;
  assert.ok(u);
  assert.deepEqual(enstituler(u), ['Sosyal Bilimler Enstitüsü']);
  const sayilar = (e: string | null) => {
    const h = kural(u, 'benzerlik', 'yl', e);
    return h.durum === 'var' ? h.degerler.map((d) => d.sayi) : h.durum;
  };
  assert.deepEqual(sayilar('Sosyal Bilimler Enstitüsü'), [15, null]);
  assert.deepEqual(sayilar(null), [null]);
  assert.ok(KURALLAR.erciyes);
  assert.equal(kural(KURALLAR.erciyes, 'benzerlik', 'yl', null).durum, 'okunmadi');
});
