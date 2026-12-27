import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  bekleyenler,
  birlestir,
  bosSatir,
  DUZELTME_ANAHTARI,
  duzeltmeDeposu,
  EN_COK_METIN,
  EN_COK_SATIR,
  EN_COK_YER,
  gerekceEksik,
  listeCoz,
  listeYaz,
  satirDegistir,
  satirEkle,
  satirSil,
  type Satir,
} from '../duzeltme.ts';
import { cizelge, duzeltmeDocx } from '../duzeltme-docx.ts';

const satir = (id: string, p: Partial<Satir> = {}): Satir => ({
  ...bosSatir('juri', new Date('2026-12-26T10:00:00Z')),
  id,
  istek: `istek ${id}`,
  ...p,
});
const kutu = (ilk: Record<string, string> = {}) => {
  const m = new Map(Object.entries(ilk));
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

describe('correction list', () => {
  it('asks a reason for what was not done, and only for that', () => {
    expect(gerekceEksik(satir('a', { durum: 'yapmadim' }))).toBe(true);
    expect(gerekceEksik(satir('a', { durum: 'yapmadim', yanit: '  ' }))).toBe(true);
    expect(gerekceEksik(satir('a', { durum: 'yapmadim', yanit: 'Kapsam dışı.' }))).toBe(false);
    for (const durum of ['bekliyor', 'yaptim', 'soracagim'] as const)
      expect(gerekceEksik(satir('a', { durum }))).toBe(false);
    const l = [
      satir('a'),
      satir('b', { durum: 'yaptim' }),
      satir('c', { durum: 'yapmadim' }),
      satir('d', { istek: ' ' }),
    ];
    expect(bekleyenler(l).map((s) => s.id)).toEqual(['a', 'c']);
  });

  it('keeps the limits, also for a list that comes from a file', () => {
    // The cookie policy names this number (content/hukuki/tr/cerezler.md).
    expect(EN_COK_SATIR).toBe(300);
    const uzun = 'x'.repeat(5000);
    const [s] = satirDegistir([satir('a')], 'a', { istek: uzun, yanit: uzun, yer: uzun });
    expect([s?.istek.length, s?.yanit.length, s?.yer.length]).toEqual([
      EN_COK_METIN,
      EN_COK_METIN,
      EN_COK_YER,
    ]);
    const cok = Array.from({ length: EN_COK_SATIR + 5 }, (_, i) => satir(String(i), { istek: uzun }));
    const gelen = listeCoz(JSON.parse(JSON.stringify(listeYaz(cok))));
    expect(gelen).toHaveLength(EN_COK_SATIR);
    expect(gelen?.[0]?.istek).toHaveLength(EN_COK_METIN);
    expect(satirEkle(gelen ?? [], satir('yeni'))).toHaveLength(EN_COK_SATIR);
  });

  it('reads back what it wrote, with the id of a source, and drops what it does not know', () => {
    const l = [satir('a', { tur: 'dayanak', kaynakId: 'word:12' })];
    expect(listeCoz(JSON.parse(JSON.stringify(listeYaz(l))))).toEqual(l);
    const yabanci = { id: 'x', kimden: 'Ahmet', durum: '?', tarih: 'dün', ad: 'Ad' };
    expect(listeCoz({ surum: 1, satirlar: [yabanci, null, { id: 'x' }] })).toEqual([
      {
        id: 'x',
        kimden: 'danisman',
        durum: 'bekliyor',
        tarih: '',
        yer: '',
        istek: '',
        tur: null,
        yanit: '',
        degisti: '',
      },
    ]);
    for (const v of [null, [], { surum: 2, satirlar: [] }, { surum: 1 }]) expect(listeCoz(v)).toBeNull();
  });

  it('joins a backup without losing a row of either side; the newer version of a row stays', () => {
    const eski = satir('a', { yanit: 'eski', degisti: '2026-12-01T00:00:00.000Z' });
    const yeni = satir('a', { yanit: 'yeni', degisti: '2026-12-02T00:00:00.000Z' });
    const uc = birlestir([eski, satir('b')], [yeni, satir('c')]).satirlar;
    expect(uc.map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(birlestir([eski], [yeni]).satirlar[0]?.yanit).toBe('yeni');
    expect(birlestir([yeni], [eski]).satirlar[0]?.yanit).toBe('yeni');
    const dolu = Array.from({ length: EN_COK_SATIR }, (_, i) => satir(String(i)));
    expect(birlestir(dolu, [satir('x'), satir('y')])).toMatchObject({ satirlar: dolu, sigmayan: 2 });
  });
});

describe('storage of the correction list', () => {
  it('two open pages do not write over each other', () => {
    const k = kutu();
    const [bir, iki] = [duzeltmeDeposu(k), duzeltmeDeposu(k)];
    bir.degistir((l) => satirEkle(l, satir('a')));
    iki.degistir((l) => satirEkle(l, satir('b')));
    bir.degistir((l) => satirDegistir(l, 'a', { yanit: 'tamam' }));
    iki.yenile();
    expect(iki.al().satirlar.map((s) => [s.id, s.yanit])).toEqual([
      ['a', 'tamam'],
      ['b', ''],
    ]);
    // A row deleted on the other page stays deleted, and nothing of it stays in the storage.
    iki.degistir((l) => satirSil(l, 'a'));
    bir.degistir((l) => satirDegistir(l, 'a', { yanit: 'geri gelme' }));
    expect(bir.al().satirlar.map((s) => s.id)).toEqual(['b']);
    expect(k.m.get(DUZELTME_ANAHTARI)).not.toContain('istek a');
  });

  it('never writes over an entry it cannot read', () => {
    for (const ham of ['{bozuk', JSON.stringify({ surum: 9, satirlar: [] })]) {
      const k = kutu({ [DUZELTME_ANAHTARI]: ham });
      const d = duzeltmeDeposu(k);
      expect(d.al().sorun).toBe('okunamadi');
      expect(d.degistir((l) => satirEkle(l, satir('a')))).toBe(false);
      expect(k.m.get(DUZELTME_ANAHTARI)).toBe(ham);
    }
  });

  it('keeps on the page what a full storage refused, and stores all of it when there is room', () => {
    const k = kutu();
    let dolu = true;
    const d = duzeltmeDeposu({
      getItem: k.getItem,
      setItem: (a, v) => {
        if (dolu) throw new Error('full');
        k.setItem(a, v);
      },
    });
    expect(d.degistir((l) => satirEkle(l, satir('a')))).toBe(false);
    expect(d.al()).toMatchObject({ sorun: 'yazilamadi', satirlar: [{ id: 'a' }] });
    dolu = false;
    expect(d.degistir((l) => satirEkle(l, satir('b')))).toBe(true);
    expect(listeCoz(JSON.parse(k.m.get(DUZELTME_ANAHTARI) ?? ''))?.map((s) => s.id)).toEqual(['a', 'b']);
  });
});

describe('the table for the jury', () => {
  it('is a Word table with a repeated header and one row for each request', async () => {
    const on = Array.from({ length: 10 }, (_, i) =>
      satir(String(i), { istek: `İstek <${i}> & devamı`, durum: 'yaptim', yanit: `s. ${i}` }),
    );
    const zip = unzipSync(await duzeltmeDocx([...on, satir('bos', { istek: '' })]));
    const xml = strFromU8(zip['word/document.xml'] ?? new Uint8Array());
    expect(xml.match(/<w:tr>|<w:tr /g)).toHaveLength(11);
    expect(xml.match(/<w:tblHeader/g)).toHaveLength(1);
    expect(xml).toMatch(/<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/);
    for (let i = 0; i < 10; i++) expect(xml).toContain(`İstek &lt;${i}&gt; &amp; devamı`);
  });
  it('says that a reason is missing', () => {
    expect(cizelge([satir('a', { durum: 'yapmadim' })])[1]?.at(-1)).toBe('(gerekçe yazılmadı)');
    expect(cizelge([satir('a', { tarih: '2026-12-05' })])[1]?.[1]).toBe('Jüri\n05.12.2026');
  });
});

/**
 * The list holds the words of other people. A new reader of it has to be put on this list on purpose; that nothing of it is
 * previewed, sent or kept in the account is shown in the browser (tests/e2e/specs/kazu-duzeltme.spec.ts).
 */
describe('the list stays on the device', () => {
  const KOK = fileURLToPath(new URL('../..', import.meta.url));
  const dosyalar = (d: string): string[] =>
    readdirSync(d, { withFileTypes: true }).flatMap((e) => {
      if (e.name === '__tests__') return [];
      if (e.isDirectory()) return dosyalar(join(d, e.name));
      return /\.tsx?$/.test(e.name) ? [join(d, e.name)] : [];
    });
  const okur = /\/(?:duzeltme(?:-docx)?\.ts|DuzeltmeListesi\.tsx)'|kazu\.duzeltme\./;

  it('is read only by the list, the panel, the road map and the backup', () => {
    const okuyan = dosyalar(KOK)
      .filter((f) => okur.test(readFileSync(f, 'utf8')))
      .map((f) => f.slice(KOK.length).replace(/^\//, ''))
      .sort();
    expect(okuyan).toEqual([
      '_bilesen/DuzeltmeListesi.tsx',
      '_bilesen/KazuPanel.tsx',
      '_bilesen/YolHaritasi.tsx',
      '_bilesen/acilis.ts',
      '_bilesen/yol-gorunumu.ts',
      '_cekirdek/duzeltme-docx.ts',
      '_cekirdek/duzeltme.ts',
      '_editor/Koruma.tsx',
      '_editor/yedek.ts',
    ]);
  });
});
