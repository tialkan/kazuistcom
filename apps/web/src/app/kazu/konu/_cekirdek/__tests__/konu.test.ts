import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import tr from '@kazuist/i18n/tr/kazu-konu.json';
import { siradakiEkran } from '../../../_cekirdek/yol-sorusu.ts';
import { konusuzYaz, yeniYolculuk } from '../../../_cekirdek/yolculuk.ts';
import {
  AYRI_ANAHTARI,
  ADAYLAR,
  adayi,
  adaySec,
  adaySil,
  birlestir,
  bosAday,
  bosKayit,
  cevabi,
  cevapYaz,
  denetle,
  isAl,
  kalanIsler,
  kalanKullan,
  konuCoz,
  konuDeposu,
  KONU_ANAHTARI,
  secilenAday,
  SORULAR,
  type Aday,
  type KonuKaydi,
} from '../konu.ts';
import {
  aktar,
  aktarilacak,
  bosaGidecek,
  cevaplariYaz,
  degismeyen,
  doluKalan,
  KARSILIK,
  soruyuYaz,
  yolaYaz,
} from '../konu-yola.ts';
import { adimAdresi, adimOku, konumOku } from '../../_bilesen/konu-adresi.ts';
import kazu from '@kazuist/i18n/tr/kazu.json';

const YOL = 'kazu.yol.v1';
function sahteDepo(ilk: Record<string, string> = {}) {
  const m = new Map(Object.entries(ilk));
  const d = {
    dolu: false,
    /** Entries longer than this find no room; the shorter ones still do. */
    enUzun: Infinity,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (d.dolu || v.length > d.enUzun) throw new Error('quota');
      m.set(k, v);
    },
  };
  return d;
}
const kayitli = (d: ReturnType<typeof sahteDepo>) =>
  konuCoz(JSON.parse(d.getItem(KONU_ANAHTARI) ?? 'null')) as KonuKaydi;
const metinler = (k: KonuKaydi) => JSON.stringify([k.adaylar, k.kalanlar]);

describe('the record', () => {
  it('stores nothing until something is written, then every change', () => {
    const d = sahteDepo();
    const s = konuDeposu(d);
    s.degistir((k) => k);
    expect(d.getItem(KONU_ANAHTARI)).toBeNull();
    s.degistir((k) => cevapYaz(k, 'a', 'sasirtan', 'Neden?'));
    expect(konuDeposu(d).al().kayit.adaylar[0]?.cevap.sasirtan).toBe('Neden?');
  });
  it('drops a small job once the question is answered', () => {
    let k = isAl(bosKayit(), 'a', 'yakin');
    expect(kalanIsler(adayi(k, 'a'))).toEqual(['yakin']);
    k = cevapYaz(k, 'a', 'yakin2', 'B. Hayalî');
    expect(kalanIsler(adayi(k, 'a'))).toEqual([]);
  });
  it('keeps what a later version added', () => {
    const ham = { surum: 1, adaylar: [{ id: 'a', cevap: { yeni: 'x' }, ek: 1 }], baska: { z: 1 } };
    const d = sahteDepo({ [KONU_ANAHTARI]: JSON.stringify(ham) });
    konuDeposu(d).degistir((k) => cevapYaz(k, 'a', 'kim', 'Öğretmen'));
    const v = JSON.parse(d.getItem(KONU_ANAHTARI) ?? '') as typeof ham;
    expect(v.baska).toEqual({ z: 1 });
    expect(v.adaylar[0]).toMatchObject({ ek: 1, cevap: { yeni: 'x', kim: 'Öğretmen' } });
  });
  it.each(['{bozuk', '[]', '"x"', JSON.stringify({ surum: 2, adaylar: [] }), '{"surum":1,"adaylar":[3]}'])(
    'never writes over a record it cannot read: %s',
    (ham) => {
      const d = sahteDepo({ [KONU_ANAHTARI]: ham });
      const s = konuDeposu(d);
      expect(s.al().sorun).toBe('okunamadi');
      s.degistir((k) => cevapYaz(k, 'a', 'kim', 'Yeni söz'));
      expect(d.getItem(KONU_ANAHTARI)).toBe(ham);
      // What was typed meanwhile is stored once the student has taken the old record out.
      s.yenidenBasla();
      expect(s.al().sorun).toBeNull();
      expect(cevabi(adayi(kayitli(d), 'a'), 'kim')).toBe('Yeni söz');
    },
  );
  it('says so when there is no room, and stores everything with the next word that fits', () => {
    const d = sahteDepo();
    const s = konuDeposu(d);
    d.dolu = true;
    s.degistir((k) => cevapYaz(k, 'a', 'kim', 'Bir'));
    expect(s.al().sorun).toBe('yazilamadi');
    d.dolu = false;
    s.degistir((k) => cevapYaz(k, 'a', 'sure', 'İki'));
    expect(s.al().sorun).toBeNull();
    expect(metinler(kayitli(d))).toMatch(/Bir.*İki/);
  });
  it('works without storage', () => {
    const s = konuDeposu(null);
    s.degistir((k) => cevapYaz(k, 'a', 'kim', 'Bir'));
    expect(s.al().sorun).toBe('yazilamadi');
    expect(cevabi(adayi(s.al().kayit, 'a'), 'kim')).toBe('Bir');
  });
});

describe('two tabs', () => {
  const iki = () => {
    const d = sahteDepo();
    konuDeposu(d).degistir((k) => cevapYaz(k, 'a', 'sasirtan', 'Ortak söz'));
    return { d, a: konuDeposu(d), b: konuDeposu(d) };
  };
  it('a tab that heard nothing loses no word of either side', () => {
    const { d, a, b } = iki();
    b.degistir((k) => cevapYaz(k, 'a', 'kim', 'B kim'));
    b.degistir((k) => cevapYaz(k, 'b2', 'sasirtan', 'B aday'));
    b.degistir((k) => denetle(k, 'a', '2', true));
    a.degistir((k) => cevapYaz(k, 'a', 'kaynak', 'A kaynak'));
    const k = kayitli(d);
    for (const s of ['Ortak söz', 'B kim', 'B aday', 'A kaynak']) expect(metinler(k)).toContain(s);
    expect(adayi(k, 'a').denetim).toEqual({ 2: true });
    expect(k.kalanlar).toEqual([]);
  });
  it('the same answer changed in both: the one being typed stays, the other is set aside and can come back', () => {
    const { d, a, b } = iki();
    b.degistir((k) => cevapYaz(k, 'a', 'sasirtan', 'B sözü'));
    a.degistir((k) => cevapYaz(k, 'a', 'sasirtan', 'A sözü'));
    let k = kayitli(d);
    expect(cevabi(adayi(k, 'a'), 'sasirtan')).toBe('A sözü');
    expect(k.kalanlar.map((x) => x.metin)).toEqual(['B sözü']);
    a.degistir((x) => kalanKullan(x, x.kalanlar[0]?.id ?? ''));
    k = kayitli(d);
    expect(cevabi(adayi(k, 'a'), 'sasirtan')).toBe('B sözü');
    expect(k.kalanlar.map((x) => x.metin)).toEqual(['A sözü']);
  });
  it('a candidate deleted in one tab stays when the other has written in it, and goes when not', () => {
    const bir = iki();
    bir.b.degistir((k) => adaySil(k, 'a'));
    bir.a.degistir((k) => cevapYaz(k, 'a', 'kim', 'Yeni'));
    expect(metinler(kayitli(bir.d))).toContain('Yeni');
    const iki2 = iki();
    iki2.b.degistir((k) => adaySil(k, 'a'));
    iki2.a.degistir((k) => cevapYaz(k, 'c', 'kim', 'Yeni'));
    expect(kayitli(iki2.d).adaylar.map((x) => x.id)).toEqual(['c']);
  });
  it('a set-aside sentence deleted in one tab does not come back', () => {
    const { d, a, b } = iki();
    b.degistir((k) => cevapYaz(k, 'a', 'sasirtan', 'B sözü'));
    a.degistir((k) => cevapYaz(k, 'a', 'sasirtan', 'A sözü'));
    const c = konuDeposu(d);
    a.degistir((k) => ({ ...k, kalanlar: [] }));
    c.degistir((k) => cevapYaz(k, 'a', 'sure', 'C süre'));
    expect(kayitli(d).kalanlar).toEqual([]);
  });
  it('follows the other tab when it had seen this page, without its marks', () => {
    const { d, a, b } = iki();
    const once = d.getItem(KONU_ANAHTARI);
    b.degistir((k) => cevapYaz(k, 'a', 'kim', 'B kim'));
    a.baskaYazdi(once, d.getItem(KONU_ANAHTARI));
    expect(cevabi(adayi(a.al().kayit, 'a'), 'kim')).toBe('B kim');
    expect(a.al().kayit).not.toHaveProperty('gordugu');
    a.degistir((k) => cevapYaz(k, 'a', 'sure', 'A süre'));
    expect(kayitli(d).kalanlar).toEqual([]);
    expect(metinler(kayitli(d))).toMatch(/B kim.*A süre/);
  });
  it('joins what was typed here but had found no room', () => {
    const { d, a, b } = iki();
    d.dolu = true;
    a.degistir((k) => cevapYaz(k, 'a', 'sure', 'Yer bulamayan'));
    d.dolu = false;
    const once = d.getItem(KONU_ANAHTARI);
    b.degistir((k) => cevapYaz(k, 'a', 'kim', 'B kim'));
    a.baskaYazdi(once, d.getItem(KONU_ANAHTARI));
    expect(metinler(kayitli(d))).toMatch(/B kim.*Yer bulamayan|Yer bulamayan.*B kim/);
  });
});

describe('the question goes to the road map only when asked', () => {
  const yol = (soru?: string) => ({
    ...yeniYolculuk('yl', 2),
    hesap: { id: 'h', surum: 3, imza: 'i' },
    alanlar: { 'konu.sinir': 'Dokunulmaz', ...(soru ? { 'konu.soru': soru } : {}) },
  });
  const oku = (d: ReturnType<typeof sahteDepo>) =>
    JSON.parse(d.getItem(YOL) ?? '{}') as ReturnType<typeof yol> & { alanlar: Record<string, string> };

  it('fills an empty field and touches nothing else', () => {
    const d = sahteDepo({ [YOL]: JSON.stringify({ ...yol(), ilerideki: 1 }) });
    expect(yolaYaz(' Yeni soru? ', null, d)).toEqual({ t: 'yazildi', eski: '' });
    expect(oku(d).alanlar).toEqual({ 'konu.sinir': 'Dokunulmaz', 'konu.soru': 'Yeni soru?' });
    expect(oku(d)).toMatchObject({ hesap: { surum: 3 }, ilerideki: 1, yariyil: 2 });
    expect(yolaYaz('Yeni soru?', null, d)).toEqual({ t: 'ayni' });
  });
  it('asks before it replaces, and again when the question has changed since', () => {
    const d = sahteDepo({ [YOL]: JSON.stringify(yol('Eski?')) });
    const once = d.getItem(YOL);
    expect(yolaYaz('Yeni?', null, d)).toEqual({ t: 'dolu', soru: 'Eski?' });
    expect(yolaYaz('Yeni?', 'Daha eski?', d)).toEqual({ t: 'dolu', soru: 'Eski?' });
    expect(d.getItem(YOL)).toBe(once);
    expect(yolaYaz('Yeni?', 'Eski?', d)).toEqual({ t: 'yazildi', eski: 'Eski?' });
  });
  it('writes nothing where there is no road map, or one it cannot read', () => {
    const bos = sahteDepo();
    expect(yolaYaz('Yeni?', null, bos)).toEqual({ t: 'yok' });
    expect(bos.getItem(YOL)).toBeNull();
    const bozuk = sahteDepo({ [YOL]: '{"duzey":"x"}' });
    expect(yolaYaz('Yeni?', null, bozuk)).toEqual({ t: 'okunamadi' });
    expect(bozuk.getItem(YOL)).toBe('{"duzey":"x"}');
    const dolu = sahteDepo({ [YOL]: JSON.stringify(yol()) });
    dolu.dolu = true;
    expect(yolaYaz('Yeni?', null, dolu)).toEqual({ t: 'yazilamadi' });
  });
});

describe('the question it replaces', () => {
  const eski = 'Eski soru, öğrencinin haftalarca üzerinde çalıştığı cümle?';
  const kur = () => {
    const konu = JSON.stringify(cevapYaz(bosKayit(), 'a', 'soru', 'Yeni soru?'));
    const y = { ...yeniYolculuk('yl', 2), alanlar: { 'konu.soru': eski } };
    const d = sahteDepo({ [YOL]: JSON.stringify(y), [KONU_ANAHTARI]: konu });
    return { d, s: konuDeposu(d), yol: () => JSON.parse(d.getItem(YOL) ?? '') as typeof y };
  };
  const yaz = ({ d, s }: ReturnType<typeof kur>, gorulen: string | null) =>
    soruyuYaz(adayi(s.al().kayit, 'a'), gorulen, s, (f) => s.degistir(f), d);

  it('is set aside, then the new one is written', () => {
    const k = kur();
    expect(yaz(k, eski)).toEqual({ t: 'yazildi', eski });
    expect(k.yol().alanlar['konu.soru']).toBe('Yeni soru?');
    expect(kayitli(k.d).kalanlar).toMatchObject([{ neden: 'yol', aday: 'a', alan: 'soru', metin: eski }]);
  });
  it('stays in the road map when there is no room to set it aside', () => {
    const k = kur();
    // The road map shrinks with the shorter question and would fit; the record of this page would grow and does not.
    k.d.enUzun = (k.d.getItem(YOL) ?? '').length + 60;
    k.s.degistir((o) => cevapYaz(o, 'a', 'sasirtan', 'x'.repeat(k.d.enUzun - 180)));
    expect(k.s.al().sorun).toBeNull();
    expect(yaz(k, eski).t).toBe('ayrilamadi');
    expect(k.yol().alanlar['konu.soru']).toBe(eski);
    expect(k.s.al()).toMatchObject({ sorun: null, kayit: { kalanlar: [] } });
  });
  it('is not listed as set aside when it was not replaced', () => {
    const k = kur();
    expect(yaz(k, 'Başka bir soru?').t).toBe('dolu');
    expect(kayitli(k.d).kalanlar).toEqual([]);
    expect(yaz(k, null).t).toBe('dolu');
  });
});

describe('a record that cannot be read', () => {
  const bozuk = '{"surum":9,"adaylar":"başka';
  it('is copied before the page starts over it', () => {
    const d = sahteDepo({ [KONU_ANAHTARI]: bozuk });
    const s = konuDeposu(d);
    s.degistir((k) => cevapYaz(k, 'a', 'soru', 'Yeni?'));
    expect(s.yenidenBasla()).toBe(true);
    expect(s.ayrilanlar()).toEqual([bozuk]);
    expect(kayitli(d).adaylar).toHaveLength(1);
  });
  it('is not written over when the copy finds no room', () => {
    const d = sahteDepo({ [KONU_ANAHTARI]: bozuk });
    const s = konuDeposu(d);
    d.dolu = true;
    expect(s.yenidenBasla()).toBe(false);
    d.dolu = false;
    expect(d.getItem(KONU_ANAHTARI)).toBe(bozuk);
    expect(s.al().sorun).toBe('okunamadi');
  });
  it('stands beside an earlier copy, once, until the student deletes them', () => {
    const d = sahteDepo({ [KONU_ANAHTARI]: bozuk, [AYRI_ANAHTARI]: JSON.stringify(['daha eski']) });
    const s = konuDeposu(d);
    s.yenidenBasla();
    expect(s.ayrilanlar()).toEqual(['daha eski', bozuk]);
    s.ayrilanlariSil();
    expect(s.ayrilanlar()).toEqual([]);
    expect(d.getItem(AYRI_ANAHTARI)).toBe('[]');
  });
  it('is kept even where the list of copies itself cannot be read', () => {
    const d = sahteDepo({ [KONU_ANAHTARI]: bozuk, [AYRI_ANAHTARI]: 'yarım[' });
    const s = konuDeposu(d);
    s.yenidenBasla();
    expect(s.ayrilanlar()).toEqual(['yarım[', bozuk]);
  });
});

describe('the other answers go to the road map', () => {
  const aday: Aday = {
    ...bosAday('a'),
    cevap: {
      sasirtan: 'Şaşırtan.',
      tartisma: ' Anlaşılamayan. ',
      yakin2: 'B (2098).',
      kaynak: 'Arşiv.',
      kim: 'Öğretmenin.',
      sure: 'Altı ay.',
      soru: 'Soru?',
    },
  };
  const y = (alanlar: Record<string, string> = {}) => ({ ...yeniYolculuk('yl', 1), alanlar });

  it('shows the words of the student for the places that ask the same, and only the empty ones', () => {
    expect(aktarilacak(aday, y())).toEqual([
      { alan: 'soru', metin: 'Soru?' },
      { alan: 'gozlem', metin: 'Şaşırtan.\nAnlaşılamayan.' },
      { alan: 'yakin', metin: 'B (2098).' },
      { alan: 'kaynak', metin: 'Arşiv.' },
      // For a possible advisor, in the student's own words; with an advisor there is nobody to write it for.
      { alan: 'ozet', metin: 'Soru?\nŞaşırtan.\nAnlaşılamayan.\nArşiv.' },
    ]);
    const danismanli = { ...y(), tamam: { danisman: true as const } };
    expect(aktarilacak(aday, danismanli).map((x) => x.alan)).not.toContain('ozet');
    // Whose problem it is and the time have no place there.
    expect(JSON.stringify(aktarilacak(aday, y()))).not.toMatch(/Öğretmenin|Altı ay/);
    const dolu = y({ 'konu.gozlem': 'Benim cümlem.', 'konu.yakin': '  ' });
    expect(aktarilacak(aday, dolu).map((x) => x.alan)).toEqual(['soru', 'yakin', 'kaynak', 'ozet']);
  });
  it('names the places that keep an older text, and only those', () => {
    const a = {
      ...bosAday('a'),
      cevap: { soru: 'Yeni soru?', sasirtan: 'Yeni gözlem', kaynak: 'Aynı kaynak', sure: 'Bir yıl' },
    };
    const y = {
      ...yeniYolculuk('yl', 2),
      alanlar: { 'konu.soru': 'Yeni soru?', 'konu.gozlem': 'Eski gözlem', 'konu.kaynak': ' Aynı kaynak' },
    };
    expect(degismeyen(a, y)).toEqual(['gozlem']);
    expect(degismeyen(a, yeniYolculuk('yl', 2))).toEqual([]);
    expect(doluKalan(a, sahteDepo({ [YOL]: JSON.stringify(y) }))).toEqual(['gozlem']);
    expect(doluKalan(a, sahteDepo())).toEqual([]);
  });
  it('writes what was shown, and never over a field that was filled meanwhile', () => {
    const l = aktarilacak(aday, y());
    const sonra = aktar(y({ 'konu.kaynak': 'Yeni yazdım.' }), l);
    expect(sonra.alanlar).toEqual({
      'konu.soru': 'Soru?',
      'konu.gozlem': 'Şaşırtan.\nAnlaşılamayan.',
      'konu.yakin': 'B (2098).',
      'konu.kaynak': 'Yeni yazdım.',
      'danisman.ozet': 'Soru?\nŞaşırtan.\nAnlaşılamayan.\nArşiv.',
    });
    // "What are you curious about?" is behind a student who has found a topic: the next job is a possible advisor.
    const konusuz = { ...konusuzYaz(yeniYolculuk('yl', 1), true), alanlar: {} };
    expect(siradakiEkran('danisman', aktar(konusuz, aktarilacak(aday, konusuz))).id).toBe('hocalar');
    const d = sahteDepo({ [YOL]: JSON.stringify(y({ 'konu.soru': 'Eski?' })) });
    const oburleri = bosaGidecek(aday, d);
    expect(oburleri.map((x) => x.alan)).toEqual(['gozlem', 'yakin', 'kaynak', 'ozet']);
    expect(cevaplariYaz(oburleri, d)).toBe(true);
    expect(d.getItem(YOL)).toContain('Eski?');
    expect(bosaGidecek(aday, d)).toEqual([]);
    expect(bosaGidecek(aday, sahteDepo())).toEqual([]);
  });
  it('names the places as the road map does', () => {
    const { alan } = tr.yol.aktar;
    for (const k of ['soru', ...Object.keys(KARSILIK)] as const)
      expect(alan[k as keyof typeof alan]).toBe(
        kazu.yol.asama.konu.alan[k as 'soru' | keyof typeof KARSILIK].etiket,
      );
  });
  it('keeps the choice of a student without a road map until it is taken or refused', () => {
    const d = sahteDepo();
    const s = konuDeposu(d);
    s.degistir((k) => cevapYaz(k, 'a', 'soru', 'Soru?'));
    s.degistir((k) => adaySec(k, 'a'));
    expect(secilenAday(konuDeposu(d).al().kayit)?.id).toBe('a');
    s.degistir((k) => adaySec(k, null));
    expect(kayitli(d)).not.toHaveProperty('secilen');
    // Another tab's change does not bring a refused choice back.
    const k = adaySec(cevapYaz(bosKayit(), 'a', 'soru', 'x'), 'a');
    expect(birlestir(k, adaySec(k, null), k)).not.toHaveProperty('secilen');
    expect(birlestir(k, k, adaySec(k, null))).not.toHaveProperty('secilen');
  });
});

describe('the address of a question', () => {
  it('holds its number and nothing else', () => {
    for (let i = 0; i <= ADAYLAR; i++) {
      expect(adimAdresi(i)).toMatch(/^#[1-8]$/);
      expect(adimOku(adimAdresi(i))).toBe(i);
    }
    for (const x of ['', '#', '#0', '#9', '#12', '#soru', '#1/a']) expect(adimOku(x)).toBeNull();
    expect(konumOku('#3', { konuAday: 'a' })).toEqual({ aday: 'a', adim: 2 });
    for (const durum of [null, undefined, {}, { konuAday: 1 }]) expect(konumOku('#3', durum)).toBeNull();
  });
});

describe('the examples', () => {
  it('name no school, estate or greenhouse, and every question says when', () => {
    for (const s of SORULAR)
      expect(JSON.stringify(tr.sira[s].iyi)).not.toMatch(
        /Örnekköy|Uydurma Sitesi|Hayalî Sera|(?:Ortaokul|Lise)/,
      );
    for (const v of Object.values(tr.sira.soru.iyi)) expect(v).toMatch(/\d{4}|kasım ile mart/);
    expect(tr.ornek.not).toMatch(/uydurma/);
  });
  it('stand in every named field, with the invented studies marked as such and the source fitting the question', () => {
    const alanlar = Object.keys(tr.ornek.alan);
    expect(alanlar).toEqual(expect.arrayContaining(['egitim', 'hukuk', 'fen', 'saglik', 'sosyal']));
    for (const s of SORULAR) expect(Object.keys(tr.sira[s].iyi).sort(), s).toEqual([...alanlar].sort());
    const { soru, yakin, kaynak } = tr.sira;
    for (const v of Object.values(yakin.iyi))
      expect(v).toMatch(/^\p{L}\. (?:Uydurma|Hayalî|Örnek) \(209\d\): .+\? /u);
    // One question, not one that ends in yes or no.
    for (const v of Object.values(soru.iyi)) expect(v).toMatch(/^[^?]*(?:nasıl|neden|hangi)[^?]*\?$/);
    // Whoever is asked about in the question is reached in the source.
    expect([soru.iyi.saglik, kaynak.iyi.saglik].every((v) => v.includes('hasta'))).toBe(true);
    expect([soru.iyi.sosyal, kaynak.iyi.sosyal].every((v) => v.includes('park'))).toBe(true);
    for (const v of [kaynak.iyi.saglik, kaynak.iyi.sosyal])
      expect(v).toMatch(/izinler gerektiğini danışmanıma/);
  });
});

describe('the texts and the files', () => {
  it('asks at most seven questions, each with a job and examples of three fields', () => {
    expect(SORULAR.length).toBeLessThanOrEqual(7);
    expect(ADAYLAR).toBe(SORULAR.length);
    expect(Object.keys(tr.sira)).toEqual([...SORULAR]);
    for (const s of SORULAR) expect(Object.keys(tr.sira[s].iyi).length).toBeGreaterThanOrEqual(3);
  });
  /** The whole list of what these files may use: neither Kazu's AI nor a request of any kind. */
  it('uses no AI and sends nothing', () => {
    const KOK = fileURLToPath(new URL('../..', import.meta.url));
    const dosyalar = (dizin: string): string[] =>
      readdirSync(dizin, { withFileTypes: true }).flatMap((e) =>
        e.name === '__tests__'
          ? []
          : e.isDirectory()
            ? dosyalar(join(dizin, e.name))
            : /\.tsx?$/.test(e.name)
              ? [join(dizin, e.name)]
              : [],
      );
    const kod = dosyalar(KOK).map((f) => readFileSync(f, 'utf8'));
    expect(kod.length).toBeGreaterThan(6);
    const alinan = new Set(
      kod.flatMap((k) => [...k.matchAll(/(?:from|import\()\s*'([^']+)'/g)].map((m) => m[1] ?? '')),
    );
    expect([...alinan].filter((a) => !/^\.\/|^\.\.\/_(?:cekirdek|bilesen)\//.test(a)).sort()).toEqual([
      '../../_bilesen/OradaAc.tsx',
      '../../_bilesen/yol-anahtari.ts',
      '../../_bilesen/yol-yedegi.ts',
      '../../_cekirdek/docx-aktar.ts',
      '../../_cekirdek/hesap.ts',
      '../../_cekirdek/sayfa-docx.ts',
      '../../_cekirdek/yolculuk.ts',
      '../../_editor/Koruma.tsx',
      '../../_editor/YedekSatiri.tsx',
      '@kazuist/i18n',
      '@kazuist/i18n/tr/kazu-konu.json',
      '@kazuist/i18n/tr/kazu-yazim.json',
      'next',
      'next/link',
      'react',
    ]);
    for (const k of kod)
      expect(k).not.toMatch(/\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|EventSource|saklayici|hesaptan/);
  });
});
