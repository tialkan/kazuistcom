import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu.json';
import { imza } from '../hesap.ts';
import { GOREVLER } from '../istem.ts';
import {
  acikIsler,
  alanYaz,
  asamaIsaretle,
  asamalar,
  ayEkle,
  azamiYariyil,
  beyanYaz,
  coz,
  disiplini,
  donemAnahtari,
  donemIsleri,
  DUZEYLER,
  geriDon,
  ONAMLAR,
  geriDonus,
  savunmaKarari,
  savunmaKarariYaz,
  enstituAdresi,
  gorunenAsamalar,
  isSirasi,
  izinBekliyor,
  isAcik,
  isIsaretle,
  isIsaretli,
  izinCevapla,
  izinEksik,
  izinSorulur,
  onayKaydiEksik,
  izlemeEksik,
  kur,
  metinMaddeleri,
  niteligi,
  oneriKararSonGun,
  sayilmayan,
  simdiki,
  sorulanAsamalar,
  sure,
  veriKaynagiIsaretle,
  veriKaynaklari,
  yeniYolculuk,
  YONTEM,
  uygulamaSorulur,
  yontemDegisti,
  yontemi,
  YONTEMLER,
  type AsamaId,
  type VeriKaynagi,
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

  it('asks a master’s student for no qualifying exam or monitoring', () => {
    const ids = asamalar('yl').map((a) => a.id);
    for (const x of ['yeterlik', 'izleme'] as const) expect(ids).not.toContain(x);
  });

  it('leaves the master’s proposal to the institute: no article, no limit, no committee', () => {
    expect(bul('yl', 'oneri')).toEqual({ id: 'oneri', madde: '', kurum: true });
    expect(bul('dr', 'oneri')).toEqual({ id: 'oneri', madde: '21/1' });
    const metin = JSON.stringify(tr.yol.asamaYl);
    expect(metin).not.toMatch(/m\. \d|jüri|komite|altı ay/i);
    expect(metin).toContain('enstitünüzün kuralı');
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
    const y = { ...yeniYolculuk('yl', 5), tamam };
    expect(simdiki(savunmaKarariYaz(y, 'kabul'))).toBeNull();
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

describe('semesters that do not count', () => {
  const y = (yariyil: number, s: number) =>
    kur(null, 'yl', yariyil, ['danisman', 'konu', 'oneri', 'dersler', 'yazim', 'teslim'], { sayilmayan: s });

  it('takes them off before a limit is called passed (criterion 3)', () => {
    const uyari = (j: ReturnType<typeof y>) => asamalar('yl').map((a) => sure(a, j)?.tur);
    expect(uyari(y(7, 2))).not.toContain('gecti');
    expect(sure(bul('yl', 'savunma'), y(7, 2))).toEqual({ tur: 'kalan', yariyil: 1 });
    expect(uyari(y(7, 0))).toContain('gecti');
    expect(sure(bul('yl', 'savunma'), y(9, 2))).toEqual({ tur: 'gecti' });
  });

  it('reads anything unusable as none, and never more than the semesters behind', () => {
    for (const x of ['', '-1', '2.5', 'iki', '99', ' 2'])
      expect(sayilmayan(alanYaz(yeniYolculuk('yl', 7), 'kur.sayilmayan', x)), x).toBe(0);
    expect(sayilmayan(alanYaz(yeniYolculuk('dr', 14), 'kur.sayilmayan', '9'))).toBe(8);
    expect(sayilmayan(alanYaz(yeniYolculuk('yl', 2), 'kur.sayilmayan', '4'))).toBe(1);
  });

  it('leaves no trace when there is none', () => {
    expect(y(7, 0).alanlar).toEqual({});
    expect(kur(y(7, 2), 'yl', 7, [], { sayilmayan: 0 }).alanlar).toEqual({});
    // A setup that does not ask keeps the answer.
    expect(sayilmayan(kur(y(7, 2), 'yl', 7, []))).toBe(2);
  });
});

describe('the master’s proposal in a journey saved before it existed', () => {
  const eski = (tamam: Partial<Record<AsamaId, true>>) =>
    coz(JSON.stringify({ duzey: 'yl', yariyil: 4, tamam, durumSoruldu: true, isler: {}, alanlar: {} }));
  const su = (y: ReturnType<typeof eski>) => y && simdiki(y)?.id;

  it('does not call back a student who had passed that point', () => {
    expect(su(eski({ danisman: true, konu: true, dersler: true }))).toBe('izinler');
    expect(su(eski({ danisman: true, konu: true, dersler: true, izinler: true }))).toBe('yazim');
    expect(su(eski({ danisman: true, konu: true, izinler: true }))).toBe('dersler');
  });

  it('is the next stage for one who had not, and for one who says it is open', () => {
    expect(su(eski({ danisman: true, konu: true }))).toBe('oneri');
    const y = eski({ danisman: true, konu: true, dersler: true });
    expect(simdiki(kur(y, 'yl', 4, ['danisman', 'konu', 'dersler']))?.id).toBe('oneri');
    expect(simdiki(kur(y, 'yl', 4, ['danisman', 'konu', 'dersler', 'yazim']))?.id).toBe('teslim');
  });
});

describe('field, quality and institute', () => {
  it('keeps the field of study from a fixed list', () => {
    const y = kur(null, 'yl', 1, [], { disiplin: 'saglik' });
    expect(disiplini(y)).toBe('saglik');
    expect(disiplini(kur(y, 'yl', 2, [], { disiplin: null }))).toBeNull();
    expect(disiplini(alanYaz(y, 'kur.disiplin', 'Yılmaz'))).toBeNull();
  });

  it('asks for the quality of article 15/6 only in a doctorate', () => {
    const sec = (d: (typeof DUZEYLER)[number]) =>
      niteligi(alanYaz(yeniYolculuk(d, 3), 'konu.nitelik', 'yontem'));
    expect(DUZEYLER.map(sec)).toEqual([null, 'yontem', 'yontem']);
  });

  it('makes a link only of a web address', () => {
    const adres = (s: string) => enstituAdresi(alanYaz(yeniYolculuk('yl', 1), 'enstitu.adres', s));
    expect(adres(' https://ornek.edu.tr/kural ')).toBe('https://ornek.edu.tr/kural');
    for (const x of ['', 'ornek.edu.tr', 'javascript:alert(1)', 'data:text/html,x', 'file:///etc/hosts'])
      expect(adres(x), x).toBeNull();
  });

  it('shows no ready value for a rule of the institute', () => {
    expect(JSON.stringify(tr.yol.enstitu)).not.toMatch(/\d|%|yüzde\s|Yönetmelik/);
  });

  it('starts every semester with empty boxes', () => {
    expect(donemAnahtari(yeniYolculuk('yl', 2), 'kayit')).not.toBe(
      donemAnahtari(yeniYolculuk('yl', 3), 'kayit'),
    );
  });
});

describe('setup', () => {
  it('asks about the finished stages, but not about permissions, data or the last stage', () => {
    for (const d of DUZEYLER) {
      const s = sorulanAsamalar(d);
      expect(s).not.toContain('izinler');
      expect(s).not.toContain('veri');
      expect(s).not.toContain('sonrasi');
      expect(s).toHaveLength(asamalar(d).length - 3);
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
      isler: { ...y.isler, 'kur.oneri': true },
      tamam: { danisman: true, izinler: true },
    });
  });
});

describe('permissions', () => {
  const hazir = kur(null, 'yl', 3, ['danisman', 'konu', 'oneri', 'dersler']);

  it('comes before the writing in every programme', () => {
    for (const d of DUZEYLER) {
      const ids = asamalar(d).map((a) => a.id);
      expect(ids.indexOf('izinler')).toBeLessThan(ids.indexOf('yazim'));
      expect(ids.indexOf('izinler')).toBeGreaterThan(ids.indexOf('konu'));
    }
  });

  it('takes more than one source; "only published" stands alone and finishes the stage', () => {
    const isaretle = veriKaynagiIsaretle;
    const iki = isaretle(isaretle(hazir, 'kapali', true), 'insan', true);
    expect(veriKaynaklari(iki)).toEqual(['insan', 'kapali']);
    const yayin = isaretle(iki, 'yayin', true);
    expect(veriKaynaklari(yayin)).toEqual(['yayin']);
    expect(yayin.tamam.izinler).toBe(true);
    const uretim = isaretle(yayin, 'uretim', true);
    expect(veriKaynaklari(uretim)).toEqual(['uretim']);
    expect(uretim.tamam.izinler).toBeUndefined();
    // No answer leaves no key behind, and the question is open again.
    const bos = isaretle(uretim, 'uretim', false);
    expect(bos.alanlar).toEqual(hazir.alanlar);
    expect(simdiki(bos)?.id).toBe('izinler');
    // Taking one of two back opens nothing again.
    const biten = { ...iki, tamam: { ...iki.tamam, izinler: true as const } };
    expect(isaretle(biten, 'kapali', false).tamam.izinler).toBe(true);
    expect(isaretle(biten, 'acik', true).tamam.izinler).toBeUndefined();
  });

  it('does not keep warning a student who works in a laboratory or with an open data set', () => {
    for (const v of ['uretim', 'acik'] as const) {
      const y = veriKaynagiIsaretle(hazir, v, true);
      expect(izinEksik(y)).toBe(false);
      // The stage is a question to the advisor, so it is not finished by itself.
      expect(simdiki(y)?.id).toBe('izinler');
    }
  });

  it('reads an answer given before there were five sources, and one changed in an older open tab', () => {
    for (const v of ['insan', 'kapali', 'yayin'] as const)
      expect(veriKaynaklari(alanYaz(hazir, 'izinler.veri', v))).toEqual([v]);
    for (const v of ['', 'baska']) expect(veriKaynaklari(alanYaz(hazir, 'izinler.veri', v))).toEqual([]);
    // The older version reads the strictest source and drops nothing it does not know.
    const iki = veriKaynagiIsaretle(veriKaynagiIsaretle(hazir, 'acik', true), 'kapali', true);
    expect(iki.alanlar['izinler.veri']).toBe('kapali');
    expect(coz(JSON.stringify(iki))).toEqual(iki);
    // It writes only the old key: that answer is the later one.
    expect(veriKaynaklari(alanYaz(iki, 'izinler.veri', 'insan'))).toEqual(['insan']);
    // The older page has no such answer; "published" would tell its reader not to wait for a permission.
    const uretim = veriKaynagiIsaretle(hazir, 'uretim', true);
    expect(uretim.alanlar['izinler.veri'] ?? '').toBe('');
    expect(veriKaynaklari(uretim)).toEqual(['uretim']);
    expect(veriKaynaklari(alanYaz(uretim, 'izinler.veri', 'kapali'))).toEqual(['kapali']);
  });

  it('asks for the consent of the participants only when there are any, before the application', () => {
    const adlar = (v: 'insan' | 'kapali') =>
      isSirasi('izinler', Object.keys(tr.yol.asama.izinler.is), veriKaynagiIsaretle(hazir, v, true));
    expect(adlar('insan')).toEqual(['arac', '1', '2', ...ONAMLAR, '3', '4', '5', 'hepsi']);
    expect(adlar('kapali')).toEqual(['arac', '1', '2', '3', '4', '5', 'hepsi']);
    // The article is about surveys and attitude studies, and about publishing; it is not stretched to an interview.
    expect(tr.yol.asama.izinler.is.onamBilgi).toMatch(/Anket ve tutum.*yayımlamak/);
    // The article stands under "Dayanak", so the box stays short.
    expect(tr.yol.asama.izinler.is.onamBilgi).not.toContain('m. ');
    expect(tr.yol.izin.onamDayanak).toMatch(/Anket ve tutum.*yayımlamak[^.]*m\. 4\/2-g/i);
    expect(tr.yol.asama.veri.is.onam).not.toContain('4/2-g');
    expect(tr.yol.izin.not.insan).not.toContain('4/2-g');
  });

  it('asks for the final instrument first, and not of a student who has already applied', () => {
    const adlar = Object.keys(tr.yol.asama.izinler.is);
    const y = veriKaynagiIsaretle(hazir, 'insan', true);
    expect(acikIsler('izinler', adlar, y)[0]).toBe('arac');
    expect(tr.yol.asama.izinler.is.arac).toMatch(/son hâli.*Deneme uygulaması.*kurula sor/);
    const basvurdu = [
      { ...y, isler: { ...y.isler, 'izinler.3': true as const } },
      alanYaz(y, 'izinler.basvuru', '2026-11-02'),
      alanYaz(alanYaz(y, 'izinler.onayTarihi', '2026-12-01'), 'izinler.onaySayisi', 'E-1'),
    ];
    for (const b of basvurdu) expect(acikIsler('izinler', adlar, b)).not.toContain('arac');
    // The box itself stays in the list.
    expect(isSirasi('izinler', adlar, basvurdu[0] ?? y)).toContain('arac');
  });

  it('sends nobody to change an approved instrument', () => {
    expect(tr.yol.veri.denemeIzinli).toMatch(/değiştirmeden önce izni veren kurula/);
    expect(tr.yol.veri.degisiklik).toMatch(/değiştirmeden önce izni veren kurula/);
    expect(tr.yol.veri.denemeIzinliAlan).not.toMatch(/neyi değiştirdiniz/);
  });

  it('rests the ministry’s rules on the directive in force, not on the circular it repealed', () => {
    expect(JSON.stringify(tr.yol)).not.toMatch(/Genelge/);
    const { liste } = tr.yol.izin.meb;
    for (const [n, s] of Object.entries(liste)) expect(s, n).toMatch(/m\. \d+\/\d+|Ek-\d/);
    const metin = Object.values(liste).join(' ');
    for (const x of [
      'veli onam formu',
      'Ses ya da görüntü kaydı',
      'onaylanan araçla',
      'öğrenci için velisinin',
      'm. 9/1-c',
      'm. 12/1',
      'm. 12/2',
      'm. 13/1',
      '14/2',
      'm. 16/1',
      'm. 16/2',
    ])
      expect(metin).toContain(x);
  });

  it('says that the ministry comes after the committee, and what an own measurement may still need', () => {
    expect(tr.yol.izin.not.insan).toMatch(/Bakanlık izni, etik kurul onayından sonra .*m\. 6\/2/);
    expect(tr.yol.izin.not.uretim).toMatch(/^Hayvanla .*"Kapalı bir kaynaktan".*"İnsandan"/);
    for (const v of ['"Kapalı bir kaynaktan"', '"İnsandan"'])
      expect(Object.values(tr.yol.izin.kaynak).some((k) => k.startsWith(v.replaceAll('"', '')))).toBe(true);
  });

  it('tells nobody that no permission is needed', () => {
    expect(JSON.stringify(tr.yol)).not.toMatch(
      /(?:izin|izne|izni|onay|onam|kurul)\p{L}*[^.?"]{0,40}(?:beklemez|gerekmez|gerekmiyor|gerek yok|gerekli değil|zorunlu değil)/iu,
    );
    expect(Object.keys(tr.yol.izin.not)).toEqual(Object.keys(tr.yol.izin.kaynak));
  });

  it('is passed with one mark by a student who uses only published sources', () => {
    expect(simdiki(hazir)?.id).toBe('izinler');
    const y = veriKaynagiIsaretle(hazir, 'yayin', true);
    expect(simdiki(y)?.id).toBe('veri');
    expect(izinEksik(y)).toBe(false);
    // Another source opens the stage again.
    expect(simdiki(veriKaynagiIsaretle(y, 'insan', true))?.id).toBe('izinler');
  });

  it('does not call back a student who has finished the writing, but keeps a missing approval visible', () => {
    const y = kur(null, 'yl', 6, ['danisman', 'konu', 'dersler', 'yazim', 'teslim', 'savunma']);
    expect(simdiki(y)?.id).toBe('sonrasi');
    expect(izinEksik(veriKaynagiIsaretle(y, 'insan', true))).toBe(true);
  });

  /** The permission has come, as the student ticks it. */
  const geldi = (y: ReturnType<typeof kur>) => izinCevapla(y, true);
  const iki = (y: ReturnType<typeof kur>) =>
    alanYaz(alanYaz(y, 'izinler.onayTarihi', '2026-12-25'), 'izinler.onaySayisi', 'E-1');

  it('keeps warning until the student says that every permission came, whatever is written', () => {
    for (const kaynak of ['insan', 'kapali'] as const) {
      const y = veriKaynagiIsaretle(hazir, kaynak, true);
      expect(izinEksik(y)).toBe(true);
      // The first of two permissions brings a date and a number too.
      expect(izinEksik(iki(y))).toBe(true);
      expect(izinEksik({ ...iki(y), tamam: { ...y.tamam, izinler: true } })).toBe(true);
      expect(izinEksik(geldi(y))).toBe(false);
      // Without the date the student goes on and is reminded of it.
      expect(onayKaydiEksik(geldi(y))).toBe(true);
      expect(onayKaydiEksik(geldi(alanYaz(iki(y), 'izinler.onaySayisi', '  ')))).toBe(true);
      expect(onayKaydiEksik(geldi(iki(y)))).toBe(false);
    }
  });

  it('never finishes the stage while a permission is missing, and gives work that needs no data', () => {
    for (const d of DUZEYLER) {
      const basta = kur(null, d, 4, sorulanAsamalar(d).slice(0, d === 'yl' ? 4 : 5));
      const y = asamaIsaretle(veriKaynagiIsaretle(basta, 'insan', true), 'izinler', true);
      expect(y.tamam.izinler).toBeUndefined();
      expect(izinBekliyor(y)).toBe(true);
      expect(simdiki(y)?.id, d).toBe('yazim');
      // Written before the permission came: back to it, and then to the data.
      const yazdi = asamaIsaretle(y, 'yazim', true);
      expect(simdiki(yazdi)?.id, d).toBe('izinler');
      expect(simdiki(asamaIsaretle(geldi(yazdi), 'izinler', true))?.id, d).toBe('veri');
      expect(simdiki(asamaIsaretle(geldi(y), 'izinler', true))?.id, d).toBe('veri');
      expect(simdiki(asamaIsaretle(yazdi, 'teslim', true))?.id, d).toBe('savunma');
      expect(coz(JSON.stringify(y))).toEqual(y);
    }
  });

  it('asks once about permissions finished earlier without that mark, and changes nothing before the answer', () => {
    for (const once of [hazir, iki(hazir)]) {
      const kayit = JSON.stringify({
        ...veriKaynagiIsaretle(once, 'insan', true),
        tamam: { ...hazir.tamam, izinler: true },
        isler: { 'kur.veri': true, 'kur.oneri': true },
      });
      const eski = coz(kayit);
      if (!eski) throw new Error('not opened');
      expect(JSON.parse(JSON.stringify(eski))).toEqual(JSON.parse(kayit));
      expect(izinSorulur(eski)).toBe(true);
      // Nobody is sent to collect data meanwhile.
      expect(simdiki(eski)?.id).toBe('yazim');
      const hayir = izinCevapla(eski, false);
      expect([izinSorulur(hayir), izinEksik(hayir), hayir.tamam.izinler]).toEqual([false, true, true]);
      expect(simdiki(hayir)?.id).toBe('yazim');
      const evet = geldi(hayir);
      expect([izinSorulur(evet), izinEksik(evet), simdiki(evet)?.id]).toEqual([false, false, 'veri']);
      expect(izinSorulur(asamaIsaretle(eski, 'teslim', true))).toBe(false);
    }
  });

  it('asks anew when a source is added that needs a permission of its own', () => {
    const y = geldi(veriKaynagiIsaretle(hazir, 'insan', true));
    expect(izinEksik(veriKaynagiIsaretle(y, 'uretim', true))).toBe(false);
    expect(izinEksik(veriKaynagiIsaretle(y, 'kapali', true))).toBe(true);
    // Marking the same source again is no new source.
    expect(veriKaynagiIsaretle(y, 'insan', true).isler).toEqual(y.isler);
  });

  it('counts the mark only for the sources it was given for', () => {
    const insan = geldi(veriKaynagiIsaretle(hazir, 'insan', true));
    // An older version of the page adds a source and leaves the mark where it is.
    const ekle = (y: typeof insan) => ({
      ...y,
      alanlar: { ...y.alanlar, 'izinler.kaynaklar': 'insan,kapali', 'izinler.veri': 'insan' },
      tamam: { ...y.tamam, izinler: true as const },
    });
    const y = ekle(insan);
    expect([izinEksik(y), izinSorulur(y), simdiki(y)?.id]).toEqual([true, true, 'yazim']);
    expect(isAcik('izinler', 'hepsi', y)).toBe(true);
    // The box reads as empty, so it can be ticked again, for both this time.
    expect(isIsaretli(y, 'izinler', 'hepsi')).toBe(false);
    const yine = isIsaretle(y, 'izinler', 'hepsi', true);
    expect([izinEksik(yine), isIsaretli(yine, 'izinler', 'hepsi')]).toEqual([false, true]);
    expect(izinEksik(isIsaretle(yine, 'izinler', 'hepsi', false))).toBe(true);
    // One source fewer needs nothing new.
    expect(izinEksik(veriKaynagiIsaretle(yine, 'kapali', false))).toBe(false);
    // A mark from before the list was kept goes on counting, and reading it writes nothing.
    const eski = ekle({ ...insan, isler: { 'izinler.hepsi': true } });
    expect(izinEksik(eski)).toBe(false);
    expect(coz(JSON.stringify(eski))).toEqual(eski);
  });

  it('brings the data stage when the permission comes after "I am waiting", also in a journey from before that stage', () => {
    const eski = {
      ...veriKaynagiIsaretle(hazir, 'insan', true),
      tamam: { ...hazir.tamam, izinler: true as const },
      isler: { 'kur.oneri': true as const },
    };
    const hayir = izinCevapla(eski, false);
    expect(simdiki(hayir)?.id).toBe('yazim');
    // The stage counts as finished already, so only the box is ticked.
    expect(simdiki(isIsaretle(hayir, 'izinler', 'hepsi', true))?.id).toBe('veri');
    // All permissions were here before the stage existed: not called back to it, as before.
    expect(simdiki(geldi(eski))?.id).toBe('yazim');
  });

  it('names beside that mark which permissions may be needed', () => {
    for (const x of [/etik kurul onayı/, /kurumun izni/, /Bakanlık izni/])
      expect(tr.yol.asama.izinler.is.hepsi).toMatch(x);
  });
});

describe('collecting and analysing data', () => {
  const hazir = kur(null, 'yl', 3, ['danisman', 'konu', 'oneri', 'dersler']);
  const ids = (y: ReturnType<typeof kur>) => gorunenAsamalar(y).map((a) => a.id);
  const kaynak = (v: VeriKaynagi, y = hazir) => veriKaynagiIsaretle(y, v, true);
  /** The permissions are finished with all of them here. */
  const izinli = (y: ReturnType<typeof kur>) => asamaIsaretle(izinCevapla(y, true), 'izinler', true);

  it('stands between the permissions and the writing, without an article or a limit', () => {
    for (const d of DUZEYLER) {
      const s = asamalar(d).map((a) => a.id);
      expect(s[s.indexOf('veri') - 1]).toBe('izinler');
      expect(s.indexOf('veri')).toBeLessThan(s.indexOf('yazim'));
      expect(bul(d, 'veri')).toEqual({ id: 'veri', madde: '', kurum: true });
    }
  });

  it('is there once the student has said where the data comes from', () => {
    expect(ids(hazir)).not.toContain('veri');
    for (const v of ['insan', 'kapali', 'uretim', 'acik'] as const) {
      const y = izinli(kaynak(v));
      expect(ids(y), v).toContain('veri');
      expect(simdiki(y)?.id, v).toBe('veri');
      expect(simdiki(asamaIsaretle(y, 'veri', true))?.id, v).toBe('yazim');
    }
    // Published texts are collected and analysed too; the permissions are finished by the mark itself.
    const yayin = kaynak('yayin');
    expect(ids(yayin)).toContain('veri');
    expect(simdiki(yayin)?.id).toBe('veri');
    expect(simdiki(asamaIsaretle(yayin, 'veri', true))?.id).toBe('yazim');
  });

  it('asks a student of published texts for at most three jobs, none about people or raw data', () => {
    const { ad, is, alan } = tr.yol.asamaYayin.veri;
    expect(ad).toBe('Kaynak toplama ve çözümleme');
    expect(isSirasi('veri', Object.keys(is), kaynak('yayin'))).toEqual(Object.keys(is));
    expect(Object.keys(is).length).toBeLessThanOrEqual(3);
    expect(JSON.stringify({ is, alan })).not.toMatch(/onam|izin|katılımcı|ham veri|rıza/i);
    expect(alan.olcut.etiket).toMatch(/seçim ve eleme ölçütü/i);
    // The keys are of its own, so a tick here is no tick on the jobs of a student who collects data.
    for (const n of Object.keys(is)) expect(Object.keys(tr.yol.asama.veri.is)).not.toContain(n);
  });

  it('does not call back a journey of published texts from before it had this stage', () => {
    const bitti = ['danisman', 'konu', 'oneri', 'dersler', 'izinler'];
    const eski = (tamam: string[], isler: object = {}) => {
      const y = coz(
        JSON.stringify({
          duzey: 'yl',
          yariyil: 4,
          tamam: Object.fromEntries(tamam.map((id) => [id, true])),
          isler,
          alanlar: { 'izinler.veri': 'yayin', 'izinler.kaynaklar': 'yayin' },
        }),
      );
      if (!y) throw new Error('not opened');
      return y;
    };
    expect(simdiki(eski(bitti))?.id).toBe('yazim');
    // Finished the permissions for people first and changed to published texts later.
    expect(simdiki(eski(bitti, { 'kur.veri': true, 'yazim.1': true }))?.id).toBe('yazim');
    expect(simdiki(eski([...bitti, 'yazim']))?.id).toBe('teslim');
    const hepsi = eski([...bitti, 'yazim', 'teslim', 'savunma', 'sonrasi']);
    expect(simdiki(hepsi)?.id).toBe('sonrasi');
    expect(simdiki(savunmaKarariYaz(hepsi, 'kabul'))).toBeNull();
    expect(ids(eski(bitti))).toContain('veri');
    // Taking the mark away and putting it back does not call the writing back either.
    const yeniden = (y: ReturnType<typeof eski>) =>
      veriKaynagiIsaretle(veriKaynagiIsaretle(y, 'yayin', false), 'yayin', true);
    expect(simdiki(yeniden(eski(bitti)))?.id).toBe('yazim');
    expect(simdiki(yeniden(eski([...bitti, 'yazim'])))?.id).toBe('teslim');
    // A journey that has the stage keeps it.
    expect(simdiki(yeniden(kaynak('yayin')))?.id).toBe('veri');
  });

  it('changes its words with a change to published texts, and the notes wait', () => {
    const y = alanYaz(izinli(kaynak('insan')), 'veri.cozum', 'Üç adım.');
    const yayin = kaynak('yayin', y);
    expect(simdiki(yayin)?.id).toBe('veri');
    expect(yayin.alanlar['veri.cozum']).toBe('Üç adım.');
    // Another source later: the permissions first, then the data.
    const yine = kaynak('uretim', yayin);
    expect(simdiki(yine)?.id).toBe('izinler');
    expect(simdiki(asamaIsaretle(yine, 'izinler', true))?.id).toBe('veri');
  });

  it('does not call back a journey that had passed this point before the stage existed', () => {
    const once = ['danisman', 'konu', 'oneri', 'dersler', 'yeterlik', 'izinler'];
    const eski = (d: 'yl' | 'dr' | 'drl', tamam: string[], v = 'insan') => {
      const y = coz(
        JSON.stringify({
          duzey: d,
          yariyil: 4,
          tamam: Object.fromEntries(tamam.map((id) => [id, true])),
          isler: {},
          alanlar: { 'izinler.veri': v },
        }),
      );
      if (!y) throw new Error('not opened');
      return y;
    };
    for (const d of DUZEYLER) {
      expect(simdiki(eski(d, once))?.id).toBe('yazim');
      // It can be opened from the list, and finishing it changes nothing else.
      expect(ids(eski(d, once))).toContain('veri');
      const yazildi = [...once, 'izleme', 'yazim'];
      expect(simdiki(eski(d, yazildi))?.id).toBe('teslim');
      const hepsi = eski(d, [...yazildi, 'teslim', 'savunma', 'sonrasi']);
      expect(simdiki(savunmaKarariYaz(hepsi, 'kabul'))).toBeNull();
      expect(simdiki(eski(d, once, ''))?.id).toBe('yazim');
      expect(simdiki(eski(d, once, 'yayin'))?.id).toBe('yazim');
      // Not yet past the permissions: the stage comes in its turn.
      const basta = eski(d, once.slice(0, -1));
      expect(simdiki(basta)?.id).toBe('izinler');
      expect(simdiki(izinli(basta))?.id).toBe('veri');
    }
    // The writing finished while the data stage is open: the student is not sent back either.
    const y = asamaIsaretle(asamaIsaretle(kaynak('acik'), 'izinler', true), 'yazim', true);
    expect(simdiki(y)?.id).toBe('teslim');
  });

  it('opens an old record without writing anything into it', () => {
    const eski = { ...hazir, alanlar: { 'izinler.veri': 'insan' }, isler: { 'izinler.1': true as const } };
    expect(coz(JSON.stringify(eski))).toEqual(eski);
  });

  it('asks for consent only when people take part', () => {
    const is = Object.keys(tr.yol.asama.veri.is);
    expect(isSirasi('veri', is, kaynak('insan'))).toEqual(['2', '3', 'onam', '1', '4', '5']);
    expect(isSirasi('veri', is, kaynak('kapali'))).toEqual(['2', '3', '1', '4', '5']);
    expect(isSirasi('veri', is, kaynak('acik'))).toEqual(['1', '2', '3', '4', '5']);
  });

  it('names no period of its own and leaves the storage time to the institute and the board', () => {
    const metin = JSON.stringify([tr.yol.asama.veri, tr.yol.asamaYayin, tr.yol.veri, tr.yol.yontem]);
    expect(metin).not.toMatch(/\d+\s*(?:gün|ay|hafta|yıl)|izin (?:beklemez|gerekmez|gerekmiyor)/i);
    expect(tr.yol.asama.veri.is['3']).toMatch(/enstitünüze.*kurula da sorun/);
  });

  it('is no task of the model', () => {
    expect(Object.keys(GOREVLER)).not.toContain('veri');
  });
});

describe('the method', () => {
  it('has a name, an explanation, questions and its own texts for every family', () => {
    const M = tr.yol.yontem;
    for (const o of [M.ad, M.aciklama, M.veri]) expect(Object.keys(o).sort()).toEqual([...YONTEMLER].sort());
    expect(Object.keys(M.sorular).sort()).toEqual([...YONTEMLER, 'yok'].sort());
    for (const s of Object.values(M.sorular)) for (const x of Object.values(s)) expect(x).toContain('?');
    // "Write" in a job leads to a field, whatever the method.
    for (const f of Object.values(M.veri)) expect(f.deneme).toMatch(/yazın/);
  });

  it('is one of a fixed list, may stay open, and is not asked when only published texts are used', () => {
    const y = yeniYolculuk('yl', 2);
    expect(yontemi(y)).toBeNull();
    expect(yontemi(alanYaz(y, YONTEM, 'baska'))).toBeNull();
    const nitel = alanYaz(y, YONTEM, 'nitel');
    expect(yontemi(nitel)).toBe('nitel');
    const yayin = veriKaynagiIsaretle(nitel, 'yayin', true);
    expect(yontemi(yayin)).toBe('metin');
    expect(yontemi(veriKaynagiIsaretle(yayin, 'yayin', false))).toBe('nitel');
  });
});

describe('an experiment with people', () => {
  const y = (m: string, v?: 'insan' | 'uretim') => {
    const s = alanYaz(yeniYolculuk('yl', 2), YONTEM, m);
    return v ? veriKaynagiIsaretle(s, v, true) : s;
  };

  it('is asked about groups, instrument, practitioner and loss, whatever name the student gave it', () => {
    for (const m of ['nicel', 'karma']) expect(uygulamaSorulur(y(m)), m).toBe(true);
    expect(uygulamaSorulur(y('deney', 'insan'))).toBe(true);
    for (const s of [y('deney'), y('deney', 'uretim'), y('nitel', 'insan'), y('')])
      expect(uygulamaSorulur(s)).toBe(false);
    const U = tr.yol.yontem.uygulama;
    const metin = Object.values(U.sorular).join(' ');
    for (const x of [/denk/, /Ölçme aracınız/, /uygulayan kişi/, /Yarıda bırakan/]) expect(metin).toMatch(x);
    for (const s of Object.values(U.sorular)) expect(s).toMatch(/\?$/);
    // The choice itself says where such a study belongs.
    expect(tr.yol.yontem.aciklama.deney).toContain(`"${tr.yol.yontem.ad.nicel}"`);
  });
});

describe('a method that the source of the data has changed', () => {
  const nicel = alanYaz(yeniYolculuk('yl', 2), YONTEM, 'nicel');

  it('is told to the student, and what was chosen stays', () => {
    const yayin = veriKaynagiIsaretle(nicel, 'yayin', true);
    expect(yontemDegisti(yayin)).toEqual({ eski: 'nicel', yeni: 'metin' });
    expect(yayin.alanlar[YONTEM]).toBe('nicel');
    expect(yontemDegisti(nicel)).toBeNull();
    for (const m of ['', 'metin', 'derleme', 'baska'])
      expect(yontemDegisti(alanYaz(yayin, YONTEM, m)), m).toBeNull();
  });
});

describe('the course on method in a master’s', () => {
  it('is a job of the semester until it is taken, because the proposal comes before the courses', () => {
    const y = yeniYolculuk('yl', 1);
    expect(donemIsleri(y)[0]).toBe('yontemDersi');
    expect(donemIsleri({ ...y, isler: { 'dersler.3': true } })).not.toContain('yontemDersi');
    const secti = { ...y, isler: { 'donem.1.yontemDersi': true as const } };
    expect(donemIsleri(secti)).toContain('yontemDersi');
    expect(donemIsleri({ ...secti, yariyil: 2 })).not.toContain('yontemDersi');
    expect(donemIsleri({ ...y, tamam: { dersler: true } })).not.toContain('yontemDersi');
    expect(donemIsleri(yeniYolculuk('dr', 1))).not.toContain('yontemDersi');
  });
});

describe('monitoring reports of a doctorate (21/4, 22/3)', () => {
  const once: AsamaId[] = ['danisman', 'konu', 'dersler', 'yeterlik'];
  const y = (d: 'yl' | 'dr' | 'drl', b: AsamaId[]) => kur(null, d, 7, b);

  it('are a job of the semester from the accepted proposal until the thesis is handed in', () => {
    for (const d of ['dr', 'drl'] as const) {
      expect(donemIsleri(y(d, once))).not.toContain('izleme');
      expect(donemIsleri(y(d, [...once, 'oneri']))).toEqual(['izleme', 'kayit', 'gorusme', 'ozet']);
      expect(donemIsleri(y(d, [...once, 'oneri', 'izleme']))).not.toContain('izleme');
      expect(donemIsleri(y(d, [...once, 'oneri', 'yazim', 'teslim']))).not.toContain('izleme');
    }
    expect(donemIsleri(y('yl', ['danisman', 'konu', 'oneri']))).not.toContain('izleme');
    expect(tr.yol.donem.izleme).toContain('m. 21/4');
  });

  it('are asked about before the thesis is handed in, and only in a doctorate', () => {
    expect(izlemeEksik(y('dr', [...once, 'oneri', 'yazim']))).toBe(true);
    expect(izlemeEksik(y('dr', [...once, 'oneri', 'izleme', 'yazim']))).toBe(false);
    expect(izlemeEksik(y('yl', ['danisman', 'konu', 'oneri', 'yazim']))).toBe(false);
    expect(tr.yol.izlemeUyari.metin).toContain('m. 22/3');
  });
});

describe('advice that does not mislead', () => {
  it('gives no hint from law on the journey', () => {
    const ipuclari = Object.values(tr.yol.asama).flatMap((a) =>
      Object.values('alan' in a ? a.alan : {}).map((f) => ('ipucu' in f ? f.ipucu : '')),
    );
    expect(ipuclari.join(' ')).not.toMatch(/mevzuat|kanun|mahkeme|vaka/iu);
  });

  it('asks a master’s student for no novelty at the defence (6/1, 15/6)', () => {
    expect(tr.yol.asamaYl.savunma.ipucu.katki).toContain('Yeni bir buluş beklenmez');
  });

  it('changes no label without a new measurement: they go to the model, the hints do not', () => {
    const s = tr.yol.asama.savunma.alan;
    expect(Object.values(s).map((f) => f.etiket)).toEqual([
      'Teziniz olmasaydı alan neyi bilmeyecekti?',
      'Neden bu soruyu seçtiniz?',
      'Neden bu yöntem, neden başkası değil?',
      'Örnekleminiz ya da kaynaklarınız neyi gösterir, neyi göstermez?',
      'Size yöneltilebilecek en güçlü itiraz ne, cevabınız ne?',
      'Sonucunuzla çelişen kaynak hangisi, onu nasıl açıklıyorsunuz?',
      'Bugün yeniden başlasanız neyi farklı yapardınız?',
      'Bu tezden sonra cevaplanması gereken soru ne?',
    ]);
  });

  it('names the programmes it is not for', () => {
    expect(tr.yol.kur.duzey.baskaMetin).toMatch(/tezsiz.*sanatta yeterlik.*uzmanlık/i);
  });
});

describe('open jobs of a stage', () => {
  it('are those without a tick', () => {
    const y = { ...yeniYolculuk('yl', 1), isler: { 'danisman.2': true as const } };
    const adlar = Object.keys(tr.yol.asama.danisman.is);
    expect(acikIsler('danisman', adlar, y)).toEqual(['1', '3', '4']);
    expect(acikIsler('danisman', ['2'], y)).toEqual([]);
  });
});

describe('the setup form', () => {
  it('does not ask for an empty form that it then refuses', () => {
    expect(tr.yol.kur.bitenler.secin).not.toMatch(/boş bırak/);
    expect(tr.yol.kur.bitenler.secin).toContain('"Hiçbiri"');
  });
});

describe('sources of rules (docs/uzmanlik/tez-danismani.md, criterion 4)', () => {
  const metinler = (v: unknown, yol = ''): [string, string][] =>
    typeof v === 'string'
      ? [[yol, v]]
      : Object.entries(v as object).flatMap(([k, x]) => metinler(x, yol ? `${yol}.${k}` : k));
  const SURE =
    /(?:\d+|\{\w+\}\.?|bir|iki|üç|dört|beş|altı|sonraki|bu)\s+(?:gün|ay|hafta|yarıyıl|yıl)(?!lar)\p{L}*|(?:birinci|ikinci|üçüncü|dördüncü|beşinci|altıncı|yedinci)\s+(?:yarıyıl|ay|yıl)|(?<!\p{L})en geç|ek süre|kayıt dondurma|yılda en az|en az üç rapor|\{tarih\} tarihine kadar|dönemler de sayılır/iu;
  const KAYNAK = /m\. (?:\d+\/\d+|\{\w+\})|(?:enstitü|üniversite)nüzün (?:kuralı|yönetmeliği)/iu;

  it('puts the article next to every limit of the journey', () => {
    // How the student counts the semesters, not how many there may be.
    const SAYI = /^yariyilSor\.|^kur\.(?:yariyil\.(?:sec|sonuc|al)|sayilmayan\.var|ozet\.yariyil)$/;
    // Shown under the article of the national text (`yol.kurum.ulusal`), or a question to the institute; the others are no limits.
    const ALAN =
      /^(?:kurum\.(?:alan\.|erkenNe$|eski$|kayitSor\.)|sureIs\.soru(?:Bu|Gecti)$|gecen\.(?:duzeltme|teslim)\.soru$|juri\.ret\.sorular\.)/;
    const sureli = metinler(tr.yol).filter(([yol, s]) => SURE.test(s) && !SAYI.test(yol) && !ALAN.test(yol));
    expect(sureli.map(([yol]) => yol)).toEqual([
      'kur.yariyil.ipucu',
      'kur.sayilmayan.ipucu',
      'kur.bitenNe.izleme',
      'kur.ozet.kalan',
      'kur.ozet.bu',
      'kur.ozet.kurumBu',
      'sure.kalan',
      'sure.bu',
      'sure.gecti',
      'sure.sorulmadi',
      'tarih.oneriSon',
      'tarih.duzeltmeSon',
      'tarih.kurumSonuc',
      'tarih.teslimSon',
      'karar.son.duzeltme',
      'karar.son.ret_ayni',
      'karar.son.ret_yeni',
      'sonuc.oneri.1',
      'sonuc.oneri.2',
      'sonuc.oneri.4',
      'sonuc.izleme.1',
      'sonuc.teslim.2',
      'sonuc.teslim.4',
      'sonuc.sonrasi.2',
      'donem.izleme',
      'izin.meb.liste.7',
      'izin.meb.liste.9',
      'izin.meb.liste.10',
      'izin.meb.liste.11',
      'asama.yeterlik.ne',
      'asama.oneri.ne',
      'asama.oneri.is.3',
      'asama.veri.alan.saklama.ipucu',
      'asama.izleme.ne',
      'asama.izleme.is.2',
      'asama.savunma.ne',
      'asama.sonrasi.ne',
      'asama.sonrasi.is.2',
      'kurum.sure.kalan',
      'kurum.sure.bu',
      'kurum.sure.gecti',
      'kurum.sure.sorulmadi',
      'kurum.tarih.oneri',
      'kurum.tarih.duzeltme',
      'kurum.tarih.teslim',
    ]);
    for (const [yol, s] of sureli) expect(s, yol).toMatch(KAYNAK);
  });

  it('names the articles of the programme the student is in', () => {
    expect(metinMaddeleri('yl')).toEqual({
      program: '7/1',
      azami: '7/2',
      juri: '9/5',
      ret: '9/7',
      duzeltme: '9/8',
      duzeltmeAy: 'üç',
      cilt: '10/1',
    });
    for (const d of ['dr', 'drl'] as const)
      expect(metinMaddeleri(d)).toEqual({
        program: '17/1',
        azami: '17/3',
        juri: '22/5',
        ret: '22/6',
        duzeltme: '22/6',
        duzeltmeAy: 'altı',
        cilt: '23/2',
      });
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
});

describe('decision on the proposal', () => {
  const karar = (k: string, t = '2026-08-31') =>
    oneriKararSonGun(alanYaz(alanYaz(yeniYolculuk('dr', 6), 'oneri.karar', k), 'oneri.kararTarihi', t));
  it('gives one, three and six months (21/2, 21/3)', () => {
    expect(karar('duzeltme')).toBe('2026-09-30');
    expect(karar('ret_ayni')).toBe('2026-11-30');
    expect(karar('ret_yeni')).toBe('2027-02-28');
  });
  it('gives no date without a decision or a day', () => {
    expect(karar('')).toBeNull();
    expect(karar('kabul')).toBeNull();
    expect(karar('duzeltme', '')).toBeNull();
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

  it('writes back a field a later version added, but not the marks of the entry', () => {
    const y = coz(
      JSON.stringify({ duzey: 'yl', yariyil: 2, sonraki: { a: 1 }, hesap: { id: 'x' }, gordugu: 'y' }),
    );
    expect(y).toHaveProperty('sonraki', { a: 1 });
    expect(y).not.toHaveProperty('hesap');
    expect(y).not.toHaveProperty('gordugu');
    expect(alanYaz(y as NonNullable<typeof y>, 'konu.soru', 'Soru?')).toHaveProperty('sonraki', { a: 1 });
    expect(kur(y, 'dr', 3, [])).toHaveProperty('sonraki', { a: 1 });
  });

  // Written by the page at 7f4083b, before the master's proposal, the field and the institute's rules.
  it.each([
    [
      'yl',
      {
        tamam: { danisman: true, konu: true, izinler: true },
        isler: { 'konu.1': true, 'beyan.metin': true },
        alanlar: { 'konu.soru': 'Soru?', 'konu.fark': '', 'izinler.veri': 'yayin' },
      },
    ],
    [
      'dr',
      {
        tamam: { danisman: true, oneri: true },
        isler: { 'oneri.1': true, 'izleme.2': true },
        alanlar: { 'oneri.amac': 'Amaç.', 'izinler.veri': 'insan', 'izinler.onaySayisi': 'E-1' },
      },
    ],
  ])('opens a %s journey of 25 December without a change in the account copy', (duzey, ic) => {
    const eski = {
      duzey,
      yariyil: 5,
      durumSoruldu: true,
      yeterlikTarihi: '',
      duzeltmeTarihi: '',
      yorumlar: {},
      ...ic,
    };
    const y = coz(JSON.stringify(eski));
    expect(y).toEqual(eski);
    expect(imza({ title: 'x', body: { ...y } })).toBe(imza({ title: 'x', body: eski }));
    if (!y) throw new Error('unreadable');
    expect([sayilmayan(y), disiplini(y), niteligi(y), enstituAdresi(y), oneriKararSonGun(y)]).toEqual([
      0,
      null,
      null,
      null,
      null,
    ]);
    expect(simdiki(y)).not.toBeNull();
  });

  it('adds no key to the document itself, so an older open tab drops nothing', () => {
    let y = kur(null, 'dr', 9, ['danisman'], { sayilmayan: 2, disiplin: 'fen' });
    for (const [k, v] of [
      ['konu.nitelik', 'yenilik'],
      ['oneri.karar', 'duzeltme'],
      ['enstitu.oran', 'x'],
    ] as const)
      y = alanYaz(y, k, v);
    expect(Object.keys(y).sort()).toEqual([...Object.keys(yeniYolculuk('dr', 9)), 'durumSoruldu'].sort());
    expect(coz(JSON.stringify(y))).toEqual(y);
  });

  it('keeps the answers about permissions and the declaration', () => {
    const y = beyanYaz(veriKaynagiIsaretle(kur(null, 'yl', 4, ['danisman']), 'yayin', true), {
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

describe('a decision that sends the student back', () => {
  const bitti = (d: 'yl' | 'dr') => {
    const y = yeniYolculuk(d, 4);
    return {
      ...y,
      tamam: Object.fromEntries(asamalar(d).map((a) => [a.id, true as const])),
      isler: { 'teslim.1': true as const, 'yazim.1': true as const, 'savunma.1': true as const },
      alanlar: { 'savunma.katki': 'yazdığım', 'konu.soru': 'Soru?' },
    };
  };

  it('offers the submission and the defence again after a correction, and nothing after acceptance or rejection', () => {
    const y = bitti('yl');
    expect(geriDonus(y, 'sonrasi')).toBeNull();
    expect(geriDonus(savunmaKarariYaz(y, 'kabul'), 'sonrasi')).toBeNull();
    expect(geriDonus(savunmaKarariYaz(y, 'ret'), 'sonrasi')).toBeNull();
    const d = savunmaKarariYaz(y, 'duzeltme');
    expect(geriDonus(d, 'sonrasi')?.asamalar).toEqual(['teslim', 'savunma', 'sonrasi']);
    // offered, not done; and nothing but acceptance ends the way
    expect(simdiki(d)?.id).toBe('sonrasi');
    const acik = geriDon(d, 'sonrasi', true);
    expect(simdiki(acik)?.id).toBe('teslim');
    expect(acik.isler).toEqual({ 'yazim.1': true });
    expect(acik.alanlar['savunma.katki']).toBe('yazdığım');
  });

  it('is offered once, and the journey still ends after an accepted second defence', () => {
    const d = savunmaKarariYaz(bitti('dr'), 'duzeltme');
    const hayir = geriDon(d, 'sonrasi', false);
    expect(hayir.tamam).toEqual(d.tamam);
    expect(geriDonus(hayir, 'sonrasi')).toBeNull();
    const acik = geriDon(d, 'sonrasi', true);
    const yine = { ...acik, tamam: bitti('dr').tamam };
    expect(geriDonus(yine, 'sonrasi')).toBeNull();
    // The date of the decision is typed later: that is no new decision.
    expect(geriDonus({ ...yine, duzeltmeTarihi: '2026-11-02' }, 'sonrasi')).toBeNull();
    const kabul = savunmaKarariYaz(yine, 'kabul');
    expect(simdiki(kabul)).toBeNull();
    expect(savunmaKarari(kabul)).toBe('kabul');
  });

  it('reads the date of an older journey as a correction decision', () => {
    const y = { ...bitti('yl'), duzeltmeTarihi: '2026-11-02' };
    expect(savunmaKarari(y)).toBe('duzeltme');
    expect(savunmaKarari(savunmaKarariYaz(y, null))).toBeNull();
    expect(savunmaKarari(savunmaKarariYaz(y, 'kabul'))).toBe('kabul');
  });

  it('goes back to the advisor and the topic only when both change', () => {
    const y = bitti('dr');
    const karar = (k: string) => ({ ...y, alanlar: { ...y.alanlar, 'oneri.karar': k } });
    expect(geriDonus(karar('duzeltme'), 'oneri')?.asamalar).toEqual(['oneri']);
    expect(geriDonus(karar('ret_ayni'), 'oneri')?.asamalar).toEqual(['oneri']);
    expect(geriDonus(karar('ret_yeni'), 'oneri')?.asamalar).toEqual(['danisman', 'konu', 'oneri']);
    expect(simdiki(geriDon(karar('ret_yeni'), 'oneri', true))?.id).toBe('danisman');
    // The decisions of a proposal defence are a doctorate's.
    expect(geriDonus({ ...karar('ret_yeni'), duzey: 'yl' }, 'oneri')).toBeNull();
    // Another decision is asked about again.
    const once = geriDon(karar('duzeltme'), 'oneri', false);
    const sonra = { ...once, alanlar: { ...once.alanlar, 'oneri.karar': 'ret_ayni' } };
    expect(geriDonus(sonra, 'oneri')?.asamalar).toEqual(['oneri']);
  });
});
