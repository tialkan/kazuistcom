import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import { imza } from '../hesap.ts';
import {
  asamalar,
  ayEkle,
  azamiYariyil,
  beyanYaz,
  coz,
  DUZEYLER,
  duzeltmeSonGun,
  isAlani,
  izinEksik,
  kur,
  metinMaddeleri,
  oneriSonGun,
  simdiki,
  sorulanAsamalar,
  sure,
  veriKaynagiSec,
  yeniYolculuk,
  type AsamaId,
} from '../yolculuk.ts';

const bul = (d: (typeof DUZEYLER)[number], id: AsamaId) => {
  const a = asamalar(d).find((x) => x.id === id);
  if (!a) throw new Error(`no stage ${id}`);
  return a;
};

describe('stages and limits (Lisansüstü Eğitim ve Öğretim Yönetmeliği, text of 23.12.2026)', () => {
  it('has the semester limits of articles 7, 8, 17, 18 and 19', () => {
    const y = (d: (typeof DUZEYLER)[number]) =>
      Object.fromEntries(asamalar(d).flatMap((a) => (a.yariyil ? [[a.id, a.yariyil]] : [])));
    expect(y('yl')).toEqual({ danisman: 1, konu: 2, dersler: 4, savunma: 6 });
    expect(y('dr')).toEqual({ danisman: 2, dersler: 4, yeterlik: 5, savunma: 12 });
    expect(y('drl')).toEqual({ danisman: 2, dersler: 6, yeterlik: 7, savunma: 14 });
  });

  it('asks a master’s student for no qualifying exam, proposal defence or monitoring', () => {
    const ids = asamalar('yl').map((a) => a.id);
    for (const x of ['yeterlik', 'oneri', 'izleme'] as const) expect(ids).not.toContain(x);
  });

  it('has text for every stage', () => {
    for (const d of DUZEYLER)
      for (const a of asamalar(d)) expect(Object.keys(tr.yol.asama[a.id].is).length).toBeGreaterThan(0);
  });
});

describe('where the student is', () => {
  it('starts with the advisor and moves on as stages are finished', () => {
    const y = yeniYolculuk('yl', 1);
    expect(simdiki(y)?.id).toBe('danisman');
    expect(simdiki({ ...y, tamam: { danisman: true } })?.id).toBe('konu');
  });

  it('does not stop at thesis monitoring, which runs beside the writing', () => {
    const tamam = {
      danisman: true,
      konu: true,
      dersler: true,
      yeterlik: true,
      oneri: true,
      izinler: true,
    } as const;
    expect(simdiki({ ...yeniYolculuk('dr', 7), tamam })?.id).toBe('yazim');
  });

  it('is done when every stage is done', () => {
    const tamam = Object.fromEntries(asamalar('yl').map((a) => [a.id, true as const]));
    expect(simdiki({ ...yeniYolculuk('yl', 5), tamam })).toBeNull();
  });

  it('tells the remaining semesters, the last one and a passed limit', () => {
    const konu = bul('yl', 'konu');
    expect(sure(konu, yeniYolculuk('yl', 1))).toEqual({ tur: 'kalan', yariyil: 1 });
    expect(sure(konu, yeniYolculuk('yl', 2))).toEqual({ tur: 'bu' });
    expect(sure(konu, kur(null, 'yl', 3, []))).toEqual({ tur: 'gecti' });
    expect(sure(konu, kur(null, 'yl', 3, ['konu']))).toBeNull();
    expect(sure(bul('yl', 'teslim'), kur(null, 'yl', 3, []))).toBeNull();
  });

  it('raises no alarm in any programme and semester before asking which stages are finished', () => {
    let sorulan = 0;
    for (const d of DUZEYLER)
      // One more than the longest programme: the setup offers that semester too.
      for (let n = 1; n <= azamiYariyil(d) + 1; n++) {
        const eski = coz(JSON.stringify({ duzey: d, yariyil: n, tamam: {}, isler: {}, alanlar: {} }));
        for (const y of [yeniYolculuk(d, n), eski])
          for (const a of asamalar(d)) {
            const s = y && sure(a, y);
            expect(s?.tur, `${d} ${n} ${a.id}`).not.toBe('gecti');
            if (s?.tur === 'sorulmadi') sorulan++;
          }
      }
    expect(sorulan).toBeGreaterThan(0);
  });

  it('stays quiet for a student who has an advisor, and warns the one who said there is none', () => {
    for (const [d, n] of [
      ['yl', 2],
      ['dr', 3],
      ['drl', 3],
    ] as const) {
      expect(sure(bul(d, 'danisman'), kur(null, d, n, ['danisman']))).toBeNull();
      expect(sure(bul(d, 'danisman'), kur(null, d, n, []))).toEqual({ tur: 'gecti' });
    }
  });
});

describe('setup', () => {
  it('asks about the finished stages, but not about permissions or the last stage', () => {
    for (const d of DUZEYLER) {
      const s = sorulanAsamalar(d);
      expect(s).not.toContain('izinler');
      expect(s).not.toContain('sonrasi');
      expect(s).toHaveLength(asamalar(d).length - 2);
      for (const id of s) expect(tr.yol.kur.biten[id as keyof typeof tr.yol.kur.biten]).toBeTruthy();
    }
  });

  it('changes only what it asks: work, dates and the permissions mark stay', () => {
    const y = {
      ...yeniYolculuk('yl', 3),
      tamam: { danisman: true, konu: true, izinler: true } as const,
      alanlar: { 'konu.soru': 'Soru?' },
      isler: { 'konu.1': true as const },
    };
    expect(kur(y, 'yl', 4, ['danisman'])).toEqual({
      ...y,
      yariyil: 4,
      durumSoruldu: true,
      tamam: { danisman: true, izinler: true },
    });
  });
});

describe('permissions', () => {
  const hazir = kur(null, 'yl', 3, ['danisman', 'konu', 'dersler']);

  it('comes before the writing in every programme', () => {
    for (const d of DUZEYLER) {
      const ids = asamalar(d).map((a) => a.id);
      expect(ids.indexOf('izinler')).toBeLessThan(ids.indexOf('yazim'));
      expect(ids.indexOf('izinler')).toBeGreaterThan(ids.indexOf('konu'));
    }
  });

  it('is passed with one mark by a student who uses only published sources', () => {
    expect(simdiki(hazir)?.id).toBe('izinler');
    const y = veriKaynagiSec(hazir, 'yayin');
    expect(simdiki(y)?.id).toBe('yazim');
    expect(izinEksik(y)).toBe(false);
    // Another source opens the stage again.
    expect(simdiki(veriKaynagiSec(y, 'insan'))?.id).toBe('izinler');
  });

  it('does not call back a student who has finished the writing, but keeps a missing approval visible', () => {
    const y = kur(null, 'yl', 6, ['danisman', 'konu', 'dersler', 'yazim', 'teslim', 'savunma']);
    expect(simdiki(y)?.id).toBe('sonrasi');
    expect(izinEksik(veriKaynagiSec(y, 'insan'))).toBe(true);
  });

  it('keeps warning until both the date and the number of the approval are written', () => {
    for (const kaynak of ['insan', 'kapali'] as const) {
      const y = veriKaynagiSec(hazir, kaynak);
      const yaz = (alanlar: Record<string, string>) => ({ ...y, alanlar: { ...y.alanlar, ...alanlar } });
      const tarih = { 'izinler.onayTarihi': '2026-12-25' };
      const sayi = { 'izinler.onaySayisi': 'E-1' };
      expect(izinEksik(y)).toBe(true);
      expect(izinEksik(yaz(tarih))).toBe(true);
      expect(izinEksik(yaz(sayi))).toBe(true);
      expect(izinEksik(yaz({ ...tarih, 'izinler.onaySayisi': '  ' }))).toBe(true);
      // Ticking the stage as finished does not silence it.
      expect(izinEksik({ ...yaz(tarih), tamam: { ...y.tamam, izinler: true } })).toBe(true);
      expect(izinEksik(yaz({ ...tarih, ...sayi }))).toBe(false);
    }
  });
});

describe('the next job', () => {
  it('leads to a field that exists', () => {
    const alanli: string[] = [];
    for (const [id, a] of Object.entries(tr.yol.asama) as [AsamaId, { is: object; alan?: object }][])
      for (const n of Object.keys(a.is)) {
        const alan = isAlani(id, n);
        if (!alan) continue;
        alanli.push(`${id}.${n}`);
        if (alan === 'masa') expect(['yazim', 'teslim']).toContain(id);
        else expect(Object.keys(a.alan ?? {}), `${id}.${n}`).toContain(alan);
      }
    // Every stage with fields leads its first own job there, or this list is wrong.
    expect(new Set(alanli.map((x) => x.split('.')[0]))).toEqual(
      new Set(['konu', 'yeterlik', 'oneri', 'izinler', 'izleme', 'yazim', 'teslim', 'savunma']),
    );
  });
});

describe('sources of rules (docs/uzmanlik/tez-danismani.md, criterion 4)', () => {
  const metinler = (v: unknown, yol = ''): [string, string][] =>
    typeof v === 'string'
      ? [[yol, v]]
      : Object.entries(v as object).flatMap(([k, x]) => metinler(x, yol ? `${yol}.${k}` : k));
  const SURE =
    /(?:\d+|\{\w+\}\.?|bir|iki|üç|dört|beş|altı|sonraki|bu)\s+(?:gün|ay|hafta|yarıyıl|yıl)(?!lar)\p{L}*|(?:birinci|ikinci|üçüncü|dördüncü|beşinci|altıncı|yedinci)\s+(?:yarıyıl|ay|yıl)|en geç|yılda en az|en az üç rapor|\{tarih\} tarihine kadar|dönemler de sayılır/iu;
  const KAYNAK = /m\. (?:\d+\/\d+|\{\w+\})|(?:enstitü|üniversite)nüzün (?:kuralı|yönetmeliği)/iu;

  it('puts the article next to every limit of the journey', () => {
    const sureli = metinler(tr.yol).filter(([, s]) => SURE.test(s));
    expect(sureli.map(([yol]) => yol)).toEqual([
      'kur.yariyilIpucu',
      'sure.kalan',
      'sure.bu',
      'sure.gecti',
      'sure.sorulmadi',
      'tarih.oneriSon',
      'tarih.duzeltmeSon',
      'asama.yeterlik.ne',
      'asama.oneri.ne',
      'asama.oneri.is.3',
      'asama.izleme.ne',
      'asama.izleme.is.2',
      'asama.savunma.ne',
      'asama.sonrasi.ne',
      'asama.sonrasi.is.2',
    ]);
    for (const [yol, s] of sureli) expect(s, yol).toMatch(KAYNAK);
  });

  it('names the articles of the programme the student is in', () => {
    expect(metinMaddeleri('yl')).toEqual({ program: '7/1', juri: '9/5', duzeltme: '9/8', cilt: '10/1' });
    for (const d of ['dr', 'drl'] as const)
      expect(metinMaddeleri(d)).toEqual({ program: '17/1', juri: '22/5', duzeltme: '22/6', cilt: '23/2' });
    const ilk = (d: (typeof DUZEYLER)[number]) =>
      Object.fromEntries(asamalar(d).flatMap((a) => (a.yariyil ? [[a.id, a.madde.split(',')[0]]] : [])));
    expect(ilk('yl')).toEqual({ danisman: '8/1', konu: '8/1', dersler: '7/2', savunma: '7/1' });
    expect(ilk('dr')).toEqual({ danisman: '18/1', dersler: '17/2', yeterlik: '19/2', savunma: '17/1' });
  });

  it('rests no university matter on the national regulation', () => {
    // AI use, declaration forms: left to the universities, so no article of the regulation may stand beside them.
    for (const [yol, s] of [...metinler(tr.kural), ...metinler(tr.beyan)])
      expect(s, yol).not.toMatch(/Lisansüstü Eğitim ve Öğretim Yönetmeliği|\(Yönetmelik m\./);
    expect(asamalar('yl').find((a) => a.id === 'izinler')).toMatchObject({ etik: true, madde: '4/2-ı' });
  });
});

describe('dates', () => {
  it('adds calendar months and stays inside a shorter month', () => {
    expect(ayEkle('2026-01-15', 6)).toBe('2026-07-15');
    expect(ayEkle('2026-08-31', 6)).toBe('2027-02-28');
    expect(ayEkle('2026-11-30', 3)).toBe('2027-02-28');
    for (const x of ['', '2026-02-30', '15.01.2026']) expect(ayEkle(x, 6)).toBeNull();
  });

  it('gives six months to the proposal defence, and three or six for corrections', () => {
    expect(oneriSonGun({ ...yeniYolculuk('dr', 6), yeterlikTarihi: '2026-12-23' })).toBe('2027-06-23');
    const d = { duzeltmeTarihi: '2026-12-23' };
    expect(duzeltmeSonGun({ ...yeniYolculuk('yl', 5), ...d })).toBe('2027-03-23');
    expect(duzeltmeSonGun({ ...yeniYolculuk('drl', 12), ...d })).toBe('2027-06-23');
  });
});

describe('stored journey', () => {
  it('survives a round trip', () => {
    const y = {
      ...yeniYolculuk('dr', 3),
      alanlar: { 'konu.soru': 'Soru?' },
      isler: { 'konu.1': true as const },
    };
    expect(coz(JSON.stringify(y))).toEqual(y);
  });

  it('opens a journey saved before December 25 unchanged, so the account copy sees no edit', () => {
    const eski = {
      duzey: 'dr',
      yariyil: 6,
      tamam: { danisman: true, konu: true },
      isler: { 'konu.1': true },
      alanlar: { 'konu.soru': 'Soru?' },
      yeterlikTarihi: '2026-11-02',
      duzeltmeTarihi: '',
      yorumlar: {},
    };
    const y = coz(JSON.stringify(eski));
    expect(y).toEqual(eski);
    expect(y).not.toHaveProperty('durumSoruldu');
    const belge = (body: object) => imza({ title: tr.yol.baslik, body: { ...body } });
    expect(belge(y ?? {})).toBe(belge(eski));
    expect(coz(JSON.stringify({ ...eski, durumSoruldu: 'evet' }))).not.toHaveProperty('durumSoruldu');
    const yeni = kur(y, 'dr', 6, ['danisman']);
    expect(coz(JSON.stringify(yeni))).toEqual(yeni);
  });

  it('keeps the answers about permissions and the declaration', () => {
    const y = beyanYaz(veriKaynagiSec(kur(null, 'yl', 4, ['danisman']), 'yayin'), {
      dogrulama: 'Asıl kaynaktan denetledim.',
      bolumler: 'Yöntem',
      metin: true,
    });
    const dolu = {
      ...y,
      alanlar: { ...y.alanlar, 'izinler.onayTarihi': '2026-12-01', 'izinler.onaySayisi': 'E-1' },
      isler: { ...y.isler, 'izinler.1': true as const },
    };
    expect(coz(JSON.stringify(dolu))).toEqual(dolu);
    expect(dolu.tamam).toEqual({ danisman: true, izinler: true });
  });

  it('drops what it cannot use instead of breaking the page', () => {
    for (const x of [null, '', '{', '[]', '{"duzey":"lisans","yariyil":1}', '{"duzey":"yl","yariyil":0}'])
      expect(coz(x)).toBeNull();
    const y = coz('{"duzey":"yl","yariyil":2,"tamam":{"konu":"evet"},"alanlar":{"a":1,"b":"x"}}');
    expect(y).toEqual({ ...yeniYolculuk('yl', 2), alanlar: { b: 'x' } });
  });

  it('knows the longest programme', () => {
    expect(DUZEYLER.map(azamiYariyil)).toEqual([6, 12, 14]);
  });
});
