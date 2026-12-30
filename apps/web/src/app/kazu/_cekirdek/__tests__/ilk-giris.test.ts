import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import { masaIsleri, sonYazilan } from '../masa-isi.ts';
import { BOS_CALISMA, calismaBos } from '../analiz.ts';
import {
  beklerkenYap,
  cevaplandi,
  danismanaSor,
  ekranKaydet,
  kimGerekir,
  siradakiEkran,
  sorular,
} from '../yol-sorusu.ts';
import {
  asamaIsaretle,
  asamalar,
  coz,
  donemIsleri,
  DUZEYLER,
  duzeltmeGelir,
  gorunenAsamalar,
  konuAranir,
  konuBelli,
  konuBulunur,
  konuDurumu,
  konusuzYaz,
  kur,
  simdiki,
  veriKaynagiIsaretle,
  yeniYolculuk,
  yolSeridi,
  type AsamaId,
  type Yolculuk,
} from '../yolculuk.ts';

const YL = kur(null, 'yl', 1, [], { konusuz: true });

describe('a student without a topic', () => {
  it('looks for one until something is written about it or the student says there is one', () => {
    expect(konuAranir(YL)).toBe(true);
    expect(konuAranir({ ...YL, alanlar: { 'konu.soru': 'Ne?' } })).toBe(false);
    expect(konuAranir(asamaIsaretle(YL, 'konu', true))).toBe(false);
    expect(konuAranir(konusuzYaz(YL, false))).toBe(false);
    expect(konuAranir(kur(null, 'yl', 1, [], { konusuz: false }))).toBe(false);
  });
  it('a journey of before the question is not taken for one', () => {
    expect(konuAranir(yeniYolculuk('yl', 1))).toBe(false);
    expect(konuDurumu(yeniYolculuk('yl', 1))).toBeNull();
  });
  it('is sent to look for one only when that is the job of now, so the map and the desk say the same', () => {
    expect(konuBulunur(YL)).toBe(true);
    const dr = kur(null, 'dr', 4, ['danisman', 'dersler'], { konusuz: true });
    expect(konuAranir(dr)).toBe(true);
    expect(konuBulunur(dr)).toBe(false);
    expect(konuBulunur(asamaIsaretle(dr, 'yeterlik', true))).toBe(true);
  });
  it('the mark survives a reload and adds no key to the document', () => {
    expect(coz(JSON.stringify(YL))).toEqual(YL);
    expect(Object.keys(YL).sort()).toEqual(
      Object.keys({ ...yeniYolculuk('yl', 1), durumSoruldu: true }).sort(),
    );
  });
});

describe('a student with a topic is not sent to look for one', () => {
  const ilk = (y: Yolculuk) => {
    const a = simdiki(y)?.id;
    return a ? `${a}/${siradakiEkran(a, y).id}` : null;
  };
  // Four students: new, with an advisor, new in the doctorate, after the qualifying exam.
  it.each([
    ['yl', 1, [], 'danisman/ozet', 'danisman/ilgi'],
    ['yl', 3, ['danisman'], 'konu/soru', 'konu/gozlem'],
    ['dr', 2, [], 'danisman/ozet', 'danisman/ilgi'],
    ['drl', 6, ['danisman', 'dersler', 'yeterlik'], 'konu/soru', 'konu/gozlem'],
  ] as const)('%s in semester %i with %j', (duzey, yariyil, bitenler, belli, arayan) => {
    const y = (konusuz: boolean) => kur(null, duzey, yariyil, bitenler, { konusuz });
    expect(ilk(y(false))).toBe(belli);
    expect(konuBulunur(y(false))).toBe(false);
    expect(konuBulunur(y(true))).toBe(true);
    expect(ilk(y(true))).toBe(arayan);
    // Never asked: the questions stay as they were.
    expect(ilk(kur(null, duzey, yariyil, bitenler))).toBe(arayan);
  });
  it('may leave the curiosity question empty, and what was written there stays', () => {
    const y = { ...kur(null, 'dr', 2, [], { konusuz: false }), alanlar: { 'danisman.ozet': 'Özet.' } };
    const [s] = sorular('danisman', y);
    if (!s) throw new Error('no question');
    expect(s.istege).toEqual(['ilgi']);
    expect(cevaplandi('danisman', s, ekranKaydet(y, 'danisman', s))).toBe(true);
  });
  it('is known again after a reload, and a changed answer takes the place of the old one', () => {
    const y = kur(null, 'dr', 2, [], { konusuz: false });
    expect(konuDurumu(coz(JSON.stringify(y)) ?? y)).toBe(false);
    expect(konuBelli(konusuzYaz(y, true))).toBe(false);
    expect(konuDurumu(konusuzYaz(y, true))).toBe(true);
  });
});

describe('what a beginner cannot place yet', () => {
  it('nobody asks for corrections before there is an advisor', () => {
    expect(duzeltmeGelir(YL)).toBe(false);
    expect(duzeltmeGelir(kur(null, 'yl', 1, ['danisman']))).toBe(true);
    expect(duzeltmeGelir(yeniYolculuk('yl', 1))).toBe(true);
  });
  it('nor is there a monthly meeting', () => {
    expect(donemIsleri(YL)).not.toContain('gorusme');
    expect(donemIsleri(kur(null, 'yl', 1, ['danisman']))).toContain('gorusme');
  });
});

it('the strip shows this stage and the next two that are open', () => {
  const s = yolSeridi(kur(null, 'yl', 3, ['danisman', 'konu', 'dersler']));
  expect(s?.yer).toBe(3);
  expect(s?.duraklar.map((a) => a.id)).toEqual(['oneri', 'izinler', 'yazim']);
  expect(
    yolSeridi(
      kur(
        null,
        'yl',
        3,
        asamalar('yl').map((a) => a.id),
      ),
    ),
  ).toBeNull();
});

it('after the courses of a doctorate the examination comes before the topic', () => {
  const y = kur(null, 'dr', 4, ['danisman', 'dersler']);
  expect(yolSeridi(y)?.duraklar.map((a) => a.id)).toEqual(['yeterlik', 'konu', 'oneri']);
  expect(yolSeridi(asamaIsaretle(y, 'yeterlik', true))?.duraklar[0]?.id).toBe('konu');
  expect(yolSeridi(kur(null, 'dr', 1, ['danisman']))?.duraklar[0]?.id).toBe('konu');
  expect(yolSeridi(kur(null, 'yl', 4, ['danisman', 'dersler']))?.duraklar[0]?.id).toBe('konu');
});

describe('waiting for somebody else', () => {
  it('there is a way on that needs nobody', () => {
    const tercih = beklerkenYap(YL, 'danisman', 'tercih');
    expect(tercih).toMatchObject({ asama: 'danisman', ekran: { id: 'ilgi' } });
  });
  it('never leads to data while the permission is missing', () => {
    let y = kur(null, 'yl', 4, ['danisman', 'konu', 'oneri', 'dersler']);
    y = veriKaynagiIsaretle(y, 'insan', true);
    for (const s of sorular('izinler', y)) expect(beklerkenYap(y, 'izinler', s.id)?.asama).not.toBe('veri');
  });
  it('does not offer a question that waits for the advisor itself', () => {
    const y = danismanaSor(YL, 'danisman', 'ilgi', true);
    expect(beklerkenYap(y, 'danisman', 'tercih')?.ekran.id).toBe('hocalar');
  });
  it('before the decision of the jury nothing that follows from it is offered', () => {
    const y = kur(
      null,
      'yl',
      6,
      asamalar('yl').flatMap((a) => (a.id === 'sonrasi' ? [] : [a.id])),
    );
    expect(beklerkenYap(y, 'sonrasi', 'karar')?.ekran.id).toBe('makale');
  });
  it('a master’s proposal is no matter of the monitoring committee', () => {
    const ver = (d: 'yl' | 'dr') => {
      const y = kur(null, d, 2, []);
      const s = sorular('oneri', y).find((x) => x.id === 'ver');
      return s && kimGerekir('oneri', s, y);
    };
    expect(ver('yl')).toBe('ikisi');
    expect(ver('dr')).toBe('komite');
  });
});

it('every stage says what is in hand at its end and has a way out when stuck', () => {
  for (const d of DUZEYLER)
    for (const a of gorunenAsamalar(veriKaynagiIsaretle(yeniYolculuk(d, 3), 'acik', true))) {
      expect(tr.yol.asamaSonu[a.id], a.id).toMatch(/\.$/);
      expect(Object.keys(tr.yol.takildim.asama[a.id]).length, a.id).toBeGreaterThan(1);
    }
});
it('every question says when it is done', () => {
  for (const [grup, l] of Object.entries(tr.yol.soru.ekran))
    for (const [id, e] of Object.entries(l as Record<string, { bitis: string }>))
      expect(e.bitis, `${grup}/${id}`).toMatch(/^[^\n]{10,110} biter\.$/);
});

describe('the desk', () => {
  it('knows what is written last', () => {
    expect(['Özet', 'ÖZET', 'Öz', 'Giriş', 'Sonuç ve öneriler', 'Kaynakça'].map(sonYazilan)).toEqual([
      'ozet',
      'ozet',
      'ozet',
      'giris',
      'sonuc',
      'kaynakca',
    ]);
    expect(['Özgünlük', 'Birinci bölüm', 'Yöntem', 'Kaynak taraması'].map(sonYazilan)).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
  it('asks to take over the question that stands on the road map', () => {
    const o = {
      c: BOS_CALISMA,
      govde: null,
      baslik: '',
      disiplin: null,
      iskelet: [],
      geciciler: [],
      elle: [],
      bekleyen: 0,
    };
    expect(masaIsleri(o)[0]?.is).toBe('sorun');
    expect(masaIsleri({ ...o, soruYolda: true })[0]?.is).toBe('sorunYoldan');
  });
  it('is empty until something is typed', () => {
    expect(calismaBos(BOS_CALISMA)).toBe(true);
    expect(calismaBos({ ...BOS_CALISMA, itiraz: 'x' })).toBe(false);
  });
});

it('journeys of earlier versions open as they were stored', () => {
  const eski = {
    duzey: 'dr',
    yariyil: 5,
    tamam: { danisman: true, konu: true } as Partial<Record<AsamaId, true>>,
    isler: { 'dersler.1': true, 'sor.konu.onay': true },
    alanlar: { 'konu.soru': 'Eski soru?', 'kur.disiplin': 'hukuk' },
    yeterlikTarihi: '',
    duzeltmeTarihi: '',
    yorumlar: {},
  };
  expect(JSON.stringify(coz(JSON.stringify(eski)))).toBe(JSON.stringify(eski));
});
