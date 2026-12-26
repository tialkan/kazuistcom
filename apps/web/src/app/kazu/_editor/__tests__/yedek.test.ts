import { KazuTaslakBody } from '@kazuist/contracts';
import { describe, expect, it } from 'vitest';
import { bosSatir, EN_COK_METIN, EN_COK_SATIR } from '../../_cekirdek/duzeltme.ts';
import { dusenler } from '../yapistirma.ts';
import { yedekAdi, yedekCoz, yedekOlustur, YEDEK_EN_COK } from '../yedek.ts';

const govde = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'metin' }] }] };
const yol = {
  duzey: 'yl',
  yariyil: 2,
  tamam: {},
  isler: {},
  alanlar: {},
  yeterlikTarihi: '',
  duzeltmeTarihi: '',
  yorumlar: {},
};
const taslak = { tur: 'tez', baslik: 'Ad', govde, hesap: { id: 'b1', surum: 2, imza: 'x' } };

describe('backup file', () => {
  it('carries the draft and the journey there and back, without any account link', () => {
    const dosya = yedekOlustur({ taslak, yolculuk: { ...yol, hesap: taslak.hesap } });
    expect(dosya).not.toContain('b1');
    const r = yedekCoz(dosya);
    expect(r).toEqual({
      ok: true,
      tarih: expect.any(String),
      yedek: { taslak: { tur: 'tez', baslik: 'Ad', govde }, yolculuk: yol },
    });
    // a link put there by hand is not taken either
    const elle = JSON.parse(dosya) as { taslak: object };
    elle.taslak = { ...elle.taslak, hesap: taslak.hesap };
    expect(JSON.stringify(yedekCoz(JSON.stringify(elle)))).not.toContain('b1');
  });

  it('carries raised and lowered figures and a fifth level heading, and the account contract takes them', () => {
    const isaretli = (text: string, type: string) => ({ type: 'text', text, marks: [{ type }] });
    const derin = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 6 }, content: [{ type: 'text', text: 'Beşinci düzey' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: '10' },
            isaretli('6', 'superscript'),
            isaretli('2', 'subscript'),
            { type: 'dipnot', content: [isaretli('a', 'superscript')] },
          ],
        },
      ],
    };
    const gelen = yedekCoz(yedekOlustur({ taslak: { ...taslak, govde: derin }, yolculuk: null }));
    expect(gelen).toEqual({
      ok: true,
      tarih: expect.any(String),
      yedek: { taslak: { tur: 'tez', baslik: 'Ad', govde: derin }, yolculuk: null },
    });
    expect(KazuTaslakBody.safeParse({ tur: 'tez', govde: derin }).success).toBe(true);
  });

  it('carries the correction list alone or with the rest, and older files open without one', () => {
    const satir = {
      ...bosSatir('juri'),
      istek: 'Yöntemi açıkla',
      durum: 'yaptim' as const,
      kaynakId: 'word:3',
    };
    const r = yedekCoz(yedekOlustur({ taslak: null, yolculuk: null, duzeltme: [satir] }));
    expect(r).toEqual({
      ok: true,
      tarih: expect.any(String),
      yedek: { taslak: null, yolculuk: null, duzeltme: [satir] },
    });
    expect(JSON.parse(yedekOlustur({ taslak, yolculuk: null, duzeltme: [] }))).not.toHaveProperty('duzeltme');
    // A list of a later version is not left out in silence.
    const dosya = JSON.parse(yedekOlustur({ taslak, yolculuk: null })) as object;
    expect(yedekCoz(JSON.stringify({ ...dosya, duzeltme: { surum: 2, satirlar: [] } }))).toEqual({
      ok: false,
      neden: 'surum',
    });
  });

  it('opens again with the longest list it can hold', () => {
    const uzun = 'ğ'.repeat(EN_COK_METIN);
    const dolu = Array.from({ length: EN_COK_SATIR }, (_, i) => ({
      ...bosSatir('juri'),
      id: String(i),
      istek: uzun,
      yanit: uzun,
    }));
    const dosya = yedekOlustur({ taslak, yolculuk: yol, duzeltme: dolu });
    expect(Buffer.byteLength(dosya)).toBeLessThan(YEDEK_EN_COK / 4);
    expect(yedekCoz(dosya)).toMatchObject({ ok: true, yedek: { duzeltme: { length: EN_COK_SATIR } } });
  });

  it('refuses what is not ours, another version, content it cannot open and oversize files', () => {
    const dosya = JSON.parse(yedekOlustur({ taslak, yolculuk: null })) as Record<string, unknown>;
    const coz = (v: unknown) => yedekCoz(JSON.stringify(v));
    expect(yedekCoz('{"a":')).toEqual({ ok: false, neden: 'bicim' });
    expect(coz({ ...dosya, bicim: 'başka' })).toEqual({ ok: false, neden: 'bicim' });
    expect(coz({ ...dosya, surum: 2 })).toEqual({ ok: false, neden: 'surum' });
    expect(coz({ ...dosya, taslak: { tur: 'tez' } })).toEqual({ ok: false, neden: 'bicim' });
    expect(coz({ ...dosya, yolculuk: { rastgele: 1 } })).toEqual({ ok: false, neden: 'bicim' });
    expect(
      coz({ ...dosya, taslak: { tur: 'tez', govde: { type: 'doc', content: [{ type: 'table' }] } } }),
    ).toEqual({ ok: false, neden: 'tanimaz', turler: ['table'] });
    expect(yedekCoz('x'.repeat(YEDEK_EN_COK + 1))).toEqual({ ok: false, neden: 'buyuk' });
  });

  it('has an ASCII file name with the day', () => {
    expect(yedekAdi(new Date(2026, 11, 25, 12))).toBe('kazuist-yedek-2026-12-25.json');
  });
});

describe('what a paste leaves out', () => {
  it('counts tables and pictures, not the ones in comments', () => {
    expect(
      dusenler('<!--[if x]><img><![endif]--><table><tr></tr></table><p><img src=a><svg></svg></p>'),
    ).toEqual({ tablo: 1, gorsel: 2 });
    expect(dusenler('<p>düz</p>', [{ type: 'image/png' }])).toEqual({ tablo: 0, gorsel: 0 });
    expect(dusenler('', [{ type: 'image/png' }, { type: 'application/pdf' }])).toEqual({
      tablo: 0,
      gorsel: 1,
    });
  });
});
