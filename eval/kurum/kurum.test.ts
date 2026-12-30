import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Deger, Hucre, Liste, Universite } from '../../content/kurum/tipler.ts';
import { enstituler, kural, KURALLAR } from '../../content/kurum/index.ts';
import { ALAN_ADLARI, DUZEYLER, duz, sayiAlintida, sayiDeseni, YOK, yokla } from './alanlar.ts';
import { birlestir } from './birlestir.ts';
import { denetle, dosyadan, icerik, kuralDosyalari } from './dogrula.ts';
import {
  baglantiHatalari,
  dilHatalari,
  duzeyFarkiDosyasi,
  duzeyFarklari,
  envanterDosyasi,
  gondermeDosyasi,
  gondermeHatalari,
  kesikHatalari,
  nedenHatalari,
  okumaHatalari,
} from './envanter.ts';
import {
  agirlikHatalari,
  arkadakiler,
  birlesenler,
  cokOncelikliBul,
  cokOncelikliler,
  cumleler,
  degisenler,
  duzenDosyasi,
  duzenle,
  hucreCumleleri,
} from './duzen.ts';
import { degerHatalari, okunanSayilar, ozetDosyasi, taramaHatalari } from './kosullar.ts';
import { listeSemasi } from './sema.ts';
import { denetle as tazelikDenetle, karsilastir, robotsIzin } from './tazelik.ts';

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
  'anadolu.json': 0,
  'ankara.json': 72,
  'asbu.json': 22,
  'ataturk.json': 293,
  'bau.json': 0,
  'deu.json': 0,
  'ege.json': 0,
  'erciyes.json': 75,
  'gazi.json': 0,
  'hacettepe.json': 0,
  'istanbul.json': 3,
  'itu.json': 379,
  'kocaeli.json': 0,
  'marmara.json': 0,
  'neu.json': 0,
  'odtu.json': 0,
  'sakarya.json': 0,
  'selcuk.json': 0,
  'uludag.json': 16,
  'ytu.json': 454,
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
  assert.match(denetle(ornek(), (id) => `${metin(id) ?? ''} `).hatalar.join(), /stored text was edited/);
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
  // The browsers of students hold these ids: two universities with one id would show each other's rules.
  assert.equal(new Set(l.universiteler.map((u) => u.id)).size, 223);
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

test('a text that binds only some students is never shown as if it bound everyone', () => {
  for (const id of ['deu', 'hacettepe']) {
    const u = KURALLAR[id];
    assert.ok(u);
    const degerler = Object.values(u.alanlar)
      .flatMap((a) => Object.values(a))
      .flatMap((h) => (h.durum === 'var' ? h.degerler : []));
    assert.ok(degerler.some((d) => d.kaynak.includes('-eski-')));
    for (const d of degerler) assert.ok(d.uygulanir, `${id} ${d.kaynak} ${d.madde}`);
  }
});

test('where two regulations stand side by side, a cell has both or says who is missing', () => {
  for (const id of ['deu', 'hacettepe'])
    for (const [a, duzeyler] of Object.entries(KURALLAR[id]?.alanlar ?? {}))
      for (const [d, h] of Object.entries(duzeyler)) {
        if (h.durum !== 'var') continue;
        const eski = h.degerler.filter((x) => x.kaynak.includes('-eski-')).length;
        assert.ok((eski > 0 && eski < h.degerler.length) || h.eksikler, `${id} ${a}.${d}`);
      }
});

test('a matter left to the Senate is not reported as absent from the text', () => {
  const h = KURALLAR.neu?.alanlar.juri.dr;
  assert.equal(h?.durum, 'okunmadi');
  assert.match(h.neden, /Senato \(31\/4\)/);
});

test('a course count that includes the seminar is not compared with the national one', () => {
  const u = KURALLAR.gazi;
  assert.ok(u);
  const d = ilk(u.alanlar.dersSayisi.yl);
  assert.deepEqual([d.sayi, d.kod, d.yok], [9, 'seminer-dahil', null]);
});

test('robots.txt is read as its longest matching rule for our group or for every client', () => {
  const r =
    'User-agent: *\nDisallow: /ozel\nAllow: /ozel/acik\nDisallow: /*.zip$\n\nUser-agent: baska\nDisallow: /';
  assert.ok(robotsIzin(r, '/metin.pdf') && robotsIzin(r, '/ozel/acik/a.pdf') && robotsIzin('', '/a'));
  assert.ok(!robotsIzin(r, '/ozel/b.pdf') && !robotsIzin(r, '/a/b.zip'));
  assert.ok(!robotsIzin('User-agent: *\nAllow: /\nUser-agent: regulation-reader\nDisallow: /', '/a'));
});

test('the freshness check tells a changed file from a page, a refusal and a failure', async () => {
  const govde = new TextEncoder().encode('metin');
  const hamSha256 = '82d4bfb1fbf1f2d5a2b6d2a1f3f4a3c3a0c0b0d0e0f0a1b1c1d1e1f1a2b2c2d2';
  assert.deepEqual(karsilastir({ hamSha256, guncellik: 'arama' }, { status: 200, govde }), ['degisti']);
  assert.equal(karsilastir({ hamSha256, guncellik: 'sayfa' }, { status: 200, govde })[0], 'sayfa');
  assert.equal(karsilastir({ hamSha256, guncellik: 'arama' }, { status: 302, govde })[0], 'acilmadi');
  const u = KURALLAR.sakarya;
  assert.ok(u);
  const istenen: string[] = [];
  const kapali = await tazelikDenetle(
    [u],
    (url) => {
      istenen.push(url);
      return Promise.resolve({ status: 403, govde });
    },
    () => Promise.resolve(),
  );
  assert.deepEqual(istenen, ['https://www.resmigazete.gov.tr/robots.txt']);
  assert.ok(kapali.length === u.kaynaklar.length && kapali.every((s) => s.durum === 'izin-yok'));
});

test('no sentence drops a condition of either reading or of a quote without a written reason', () => {
  assert.deepEqual(birlestir().acik, []);
  let sayi = 0;
  for (const id of Object.keys(KURALLAR))
    for (const [anahtar, o] of Object.entries(ozetDosyasi(id).kayitlar))
      if (typeof o !== 'string')
        for (const [kosul, neden] of Object.entries(o.gerekce ?? {})) {
          sayi++;
          console.log(`${id} ${anahtar} | ${kosul}: ${neden}`);
        }
  console.log(`${sayi} conditions left out, each with its reason.`);
});

test('a dropped average, dismissal, publication condition or audience stops the merge', () => {
  const dene = (id: string, anahtar: string, degistir: (ozet: string) => string) => {
    const d = structuredClone(ozetDosyasi(id));
    const o = d.kayitlar[anahtar];
    assert.ok(o && typeof o !== 'string', anahtar);
    o.ozet = degistir(o.ozet);
    o.kosullar = [];
    return birlestir([id], () => d).acik.join('\n');
  };
  assert.match(
    dene(
      'gazi',
      'yeterlikSuresi.dr gazi-yonetmelik 31/3',
      () => 'Yeterlik sınavına beşinci yarıyılda girersiniz.',
    ),
    /3,00.*ilisik.*ortalama/,
  );
  assert.match(
    dene('gazi', 'yayinSarti.dr gazi-yonetmelik 34/2', () => 'Hakemli dergide bir makale gerekir.'),
    /danisman.*tezle-ilgili/,
  );
  const tek = structuredClone(ozetDosyasi('istanbul'));
  tek.tek = {};
  assert.match(birlestir(['istanbul'], () => tek).acik.join('\n'), /tek "a tezIzlemeRaporu\.dr/);
});

test('every source sentence about an average or a dismissal is in a cell or has a reason to be left out', () => {
  for (const [id, u] of Object.entries(KURALLAR))
    assert.deepEqual(taramaHatalari(u, ozetDosyasi(id).tarama, metin), [], id);
  const d = ozetDosyasi('gazi').tarama;
  assert.match(taramaHatalari(KURALLAR.gazi as Universite, d.slice(1), metin).join(), /not accounted for/);
});

test('without an institute the student is told which institutes have a rule of their own', () => {
  const h = kural(KURALLAR.ankara as Universite, 'yayinSarti', 'dr', null);
  assert.ok(h.durum === 'var' && h.eksikler?.some((e) => e.neden.includes('enstitünüzü seçin')));
});

test('a number the student reads is in a quote of its record', () => {
  const juri = KURALLAR.marmara?.alanlar.juri.dr;
  assert.ok(juri?.durum === 'var' && juri.degerler[0]);
  const v = structuredClone(juri.degerler[0]);
  assert.deepEqual(degerHatalari(v), []);
  v.kosullar = [...(v.kosullar ?? []), 'Bir dersten en az 85 puan almalısınız.'];
  assert.match(degerHatalari(v).join(), /85 is in no quote/);
  assert.deepEqual(okunanSayilar('İkinci savunmada da reddedilirse (22/5), 1.9.2026 günü'), []);
  assert.deepEqual(okunanSayilar('en az 60 AKTS’lik on dört ders'), [60, 14]);
});

const kaynakIds = (u: Universite) => u.kaynaklar.map((k) => k.id);
const onceki = JSON.parse(readFileSync(new URL('./ornek/onceki.json', import.meta.url), 'utf8')) as Record<
  'itu' | 'ytu',
  Partial<Universite['alanlar']>
>;
const eskiHali = (id: 'itu' | 'ytu'): Universite => {
  const u = structuredClone(KURALLAR[id] as Universite);
  Object.assign(u.alanlar, onceki[id]);
  return u;
};

test('every obligation of the texts is in a cell or has a reason to be left out', () => {
  let satir = 0;
  let bagli = 0;
  for (const [id, u] of Object.entries(KURALLAR)) {
    const e = envanterDosyasi(id);
    assert.deepEqual(okumaHatalari(kaynakIds(u), e, metin), [], id);
    assert.deepEqual(baglantiHatalari(u, e, metin), [], id);
    satir += e.satirlar.length;
    bagli += e.satirlar.filter((s) => s.hucre?.length).length;
  }
  console.log(`${satir} obligations, ${bagli} of them in a cell.`);
});

test('an obligation without a cell and a paragraph nobody read are refused', () => {
  const u = KURALLAR.ytu as Universite;
  const e = structuredClone(envanterDosyasi('ytu'));
  const s = e.satirlar.find((x) => x.hucre?.length && !x.gosterilmiyor);
  assert.ok(s);
  delete s.hucre;
  assert.match(baglantiHatalari(u, e, metin).join('\n'), /not connected for/);
  const okunmayan = structuredClone(envanterDosyasi('ytu'));
  okunmayan.satirlar = okunmayan.satirlar.filter(
    (x) => !(x.kaynak === 'ytu-yonetmelik' && x.parca === '7/2'),
  );
  assert.match(
    okumaHatalari(kaynakIds(u), okunmayan, metin).join('\n'),
    /ytu-yonetmelik 7\/2: paragraph not/,
  );
});

test('the week to hand the thesis to the jury, missing in the earlier data, is caught (audit B2)', () => {
  const h = baglantiHatalari(eskiHali('ytu'), envanterDosyasi('ytu'), metin).filter((x) =>
    x.startsWith('ytu-esaslar 30/3'),
  );
  console.log(h.join('\n'));
  assert.ok(h.length > 0);
});

test('no quote stops before an alternative or an exception without a decision', () => {
  for (const [id, u] of Object.entries(KURALLAR))
    assert.deepEqual(kesikHatalari(u, ozetDosyasi(id).kesik ?? [], metin), [], id);
});

test('the quote cut before "veya" in the earlier data is caught (audit B1)', () => {
  // The Senate rules are not stored here, so the test carries the one sentence the quote came from.
  const parca = (k: string) => onceki.metin[k] ?? null;
  const h = kesikHatalari(eskiHali('itu'), [], parca).filter((x) => x.startsWith('dersSuresi'));
  console.log(h.join('\n'));
  assert.match(h.join('\n'), /veya/);
  assert.deepEqual(
    kesikHatalari(KURALLAR.itu as Universite, [], parca).filter((x) => x.startsWith('dersSuresi')),
    [],
  );
});

test('a dismissal names its cause in the same sentence', () => {
  for (const [id, u] of Object.entries(KURALLAR)) assert.deepEqual(dilHatalari(u), [], id);
  const u = ornek();
  const v = ilk(u.alanlar.azamiSure.yl);
  v.sonuc = 'ilisik-kesilir';
  v.kosullar = [];
  v.ozet = 'Süre altı yarıyıldır. İlişiğiniz kesilir.';
  assert.match(dilHatalari(u).join(), /does not name its cause/);
  v.ozet = 'Süre altı yarıyıldır.';
  assert.match(dilHatalari(u).join(), /is not explained/);
});

test('a cell without a value quotes its numbers and names the cause of a dismissal too', () => {
  for (const [id, u] of Object.entries(KURALLAR)) assert.deepEqual(nedenHatalari(u), [], id);
  const u = ornek();
  u.alanlar.akts.drl = { durum: 'belirsiz', neden: 'En az 287 AKTS gerekir. İlişiğiniz kesilir.' };
  assert.match(nedenHatalari(u).join(), /287 is in no quote.*does not name its cause/);
});

test('putting the conditions in order changes no sentence and drops only the listed ones', () => {
  const { universiteler, sirasiz, acik } = birlestir();
  assert.deepEqual(acik, []);
  const birlesen = birlesenler();
  for (const [i, once] of sirasiz.entries()) {
    const sonra = universiteler[i];
    assert.ok(sonra);
    const listede = new Set((birlesen[once.id] ?? []).map((b) => b.cumle));
    for (const d of DUZEYLER) {
      const [x, y] = [cumleler(once, d), cumleler(sonra, d)];
      const eksik = [...x].filter((c) => !y.has(c));
      const fazla = [...y].filter((c) => !x.has(c));
      assert.deepEqual(
        eksik.filter((c) => !listede.has(c)),
        [],
        `${once.id} ${d}`,
      );
      assert.deepEqual(fazla, [], `${once.id} ${d}`);
    }
  }
});

test('a duty of every semester stands in its own cell only', () => {
  for (const [id, u] of Object.entries(KURALLAR)) {
    const tasinan = new Set(duzenDosyasi(id).flatMap((c) => (c.herYariyil ? [c.cumle] : [])));
    assert.ok(tasinan.size > 0, id);
    const kalan = Object.fromEntries(Object.entries(u.alanlar).filter(([a]) => a !== 'herYariyil'));
    for (const d of DUZEYLER) {
      const oteki = cumleler({ ...u, alanlar: kalan as Universite['alanlar'] }, d);
      assert.deepEqual(
        [...tasinan].filter((c) => oteki.has(c)),
        [],
        `${id} ${d}`,
      );
    }
  }
});

test('more than three conditions at a glance only where the list says so', () => {
  const liste = cokOncelikliler();
  for (const [id, u] of Object.entries(KURALLAR)) {
    assert.deepEqual(cokOncelikliBul(u, duzenDosyasi(id)), liste[id] ?? [], id);
    for (const a of Object.values(u.alanlar))
      for (const h of Object.values(a))
        for (const v of h.durum === 'var' ? h.degerler : [])
          assert.equal(v.oncelikli === undefined, v.kosullar === undefined, `${id} ${v.madde}`);
  }
});

test('a sentence without a weight and an entry for a sentence that is gone stop the merge', () => {
  const [u] = birlestir(['gazi']).sirasiz;
  assert.ok(u);
  const d = duzenDosyasi('gazi');
  assert.match(duzenle(u, d.slice(1), []).hatalar.join('\n'), /no weight for/);
  assert.match(
    duzenle(u, [...d, { cumle: 'Böyle bir cümle yok.', sinif: 'a' }], []).hatalar.join('\n'),
    /no such sentence/,
  );
});

test('an obligation that points to another article says what that article decides', () => {
  const liste = gondermeDosyasi();
  for (const [id, u] of Object.entries(KURALLAR))
    assert.deepEqual(gondermeHatalari(u, envanterDosyasi(id), liste[id] ?? []), [], id);
  // The third audit: 24/4 leaves the marks of the qualifying exam to article 41, and the cell did not say so (K1).
  const u = structuredClone(KURALLAR.ankara as Universite);
  for (const v of (u.alanlar.yeterlikSuresi.dr as Extract<Hucre, { durum: 'var' }>).degerler)
    v.kosullar = v.kosullar?.filter((c) => !c.includes('B3'));
  u.alanlar.yeterlikSuresi.drl = u.alanlar.yeterlikSuresi.dr;
  const h = gondermeHatalari(u, envanterDosyasi('ankara'), liste.ankara ?? []);
  assert.match(h.join('\n'), /24\/4 -> 41: "B3 .* is in no connected cell/);
  assert.match(gondermeHatalari(u, envanterDosyasi('ankara'), []).join('\n'), /nobody said/);
});

test('a rule that leaves out a level says why, and a level without a reason is refused', () => {
  const liste = duzeyFarkiDosyasi();
  for (const id of Object.keys(KURALLAR)) {
    const yazilan = liste[id] ?? [];
    assert.deepEqual(
      yazilan.map(({ neden: _, ...f }) => f),
      duzeyFarklari(envanterDosyasi(id)),
      `${id}: read the difference, then write it and its reason to duzey-farki.json`,
    );
    for (const f of yazilan) {
      assert.ok(f.neden.length > 20, `${id} ${f.parca}: ${f.ne}`);
      assert.doesNotMatch(f.neden, /ayrıntı yazılmadı/, `${id} ${f.parca}: ${f.ne}`);
    }
  }
  // The fourth audit: BAU said it to two levels and left the third out (B1).
  const e = structuredClone(envanterDosyasi('bau'));
  const s = e.satirlar.find((x) => x.parca === '46/3' && x.ne.startsWith('Eksik (I)'));
  assert.ok(s?.hucre?.includes('herYariyil.drl'));
  s.hucre = s.hucre.filter((x) => x !== 'herYariyil.drl');
  const [fark] = duzeyFarklari(e).filter((f) => f.ne === s.ne);
  assert.deepEqual(fark?.yok, ['drl']);
});

test('a condition that costs the enrolment or a right stands in front, or the list says why not', () => {
  const liste = arkadakiler();
  for (const [id, u] of Object.entries(KURALLAR)) assert.deepEqual(agirlikHatalari(id, u, liste), [], id);
  // The fourth audit: article 39/11 of Ege stood behind (B2).
  const u = structuredClone(KURALLAR.ege as Universite);
  for (const v of (u.alanlar.dersSuresi.yl as Extract<Hucre, { durum: 'var' }>).degerler)
    if (v.kosullar) v.oncelikli = 0;
  assert.match(agirlikHatalari('ege', u, liste).join('\n'), /kaydı silinir/);
});

test('another way of extracting a text is a warning, a missing quote is an error', () => {
  const ytu = KURALLAR.ytu as Universite;
  const id = 'ytu-esaslar';
  const alintilar = (v: unknown): string[] =>
    v && typeof v === 'object'
      ? [
          ...('alinti' in v && typeof v.alinti === 'string' ? [v.alinti] : []),
          ...Object.values(v).flatMap(alintilar),
        ]
      : [];
  const hepsi = alintilar(ytu.alanlar).join('\n');
  const oku = (m: string) => (k: string) => (k === id ? m : metin(k));
  const baska = denetle(ytu, oku(hepsi));
  assert.deepEqual(baska.hatalar, []);
  assert.match(baska.uyarilar.join('\n'), /ytu-esaslar: the text differs, every quote is in it/);
  const eksik = denetle(ytu, oku('boş'));
  assert.match(eksik.hatalar.join('\n'), /ytu-esaslar: the text differs and quotes are missing/);
});

test('every reworded sentence is in the list for the auditor, the old wording is gone', () => {
  for (const g of degisenler()) {
    const u = KURALLAR[g.universite];
    assert.ok(u, g.universite);
    assert.ok(g.kimDuzeltti);
    for (const d of g.duzey) {
      assert.ok(hucreCumleleri(u.alanlar[g.alan][d]).includes(g.yeni), `${g.universite}: ${g.yeni}`);
      for (const e of g.eski) assert.ok(!cumleler(u, d).has(e), `${g.universite}: ${e}`);
    }
  }
});
