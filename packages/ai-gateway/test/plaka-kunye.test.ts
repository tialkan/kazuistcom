import { describe, expect, it } from 'vitest';
import { assertMasked } from '../src/browser.ts';
import { scrub, scrubParts, scrubSourced } from '../src/index.ts';

/**
 * The plate rule must not eat citations: a masked chamber or article number changes what the student wrote, and
 * nobody sees it. All numbers are made up; only the forms are real. Titles and names are left out on purpose.
 */
const KUNYE = [
  '22 HD 2016/1234',
  'Yargıtay 11 HD 2019/4567 E., 2020/8910 K.',
  'Yarg. 12 CD 2014/321, 2015/654',
  'Yargıtay 13 HD, 12 HD 2017 ve 11 HD 2018 kararları',
  '22 HD 15.06.2016 T.',
  '11 HD 03/04/2012 tarihli karar',
  '15 HD 1234/2016',
  'E 2020/12 K 2021/34',
  'E. 2020/12 K 2021/345 T 10.02.2021',
  'E 2020/12 K 2021/34 T 10.02.2021',
  'Danıştay 10 D 2015/678',
  'Dan. 13 D 2018 tarihli kararı',
  'Ankara BAM 21 HD 2019/1500',
  'İstanbul 14 BAM 2020/77',
  'Vergi Mahkemesi 25 VD 2011/900',
  '19 HGK 2008/12',
  '10 CGK 2013 kararı',
  'AYM 2014/12 K 2015/30',
  '12 TCK 1926',
  'TMK 23 TBK 27',
  'TCK 43 TCK 53 uygulanır',
  'HMK 33 HMK 107',
  'm. 12 TMK 124',
  'BGE 79 II 123',
  'BGE 81 II 129, 85 III 45; 79 IV 101',
  'ATF 95 I 330',
  'RG 12.10.2004/25611',
];

const ATIF = [
  '(Yazar, 2019, s. 45)',
  '(Yazar ve Yazar, 2020)',
  'Yazar, 2018: 12-34',
  'Dergi, 12(3), 45-67.',
  'C. 45 S 123',
  'Cilt 12 S 34',
  'C 45 S 2019',
  'Vol. 34 No. 2, s. 123',
  'Dergi, C. 25, S. 2, 2010, s. 34',
  '§ 12 N 34',
  'Art. 41 N 12',
  'm. 12 N 45',
  'TBK 49 N 12',
  'Madde 12 N 45-47',
  '(1971) 34 MLR 123',
  '[2004] 12 CLJ 456',
  '34 MLR 123 (1971)',
  '80 HLR 1234 (1967)',
  'a.g.e., s. 34; a.g.m., s. 12.',
  'https://doi.org/10.1000/12.34AB56',
  'Yazar 2017, dn. 12, s. 45 vd.',
  '[12], [34, s. 56]',
  'ISBN 978-605-12-3456-7',
  'Yazar AB. Dergi. 2019;12(3):45-6.',
];

/** Made-up plates in the shapes the rule has always covered. */
const PLAKA = [
  '34 ABC 123',
  '06 AB 1234',
  '34 A 1234',
  '01ABC12',
  '35 ZZZ 99',
  '81 KL 456',
  '34 HD 1234',
  '34 K 4567',
  '34 ABC 123/06 DEF 45',
  '34 ABC 2016',
];

describe('plates and citations', () => {
  it('covers at least 20 citation lines and 20 reference forms', () => {
    expect(KUNYE.length).toBeGreaterThanOrEqual(20);
    expect(ATIF.length).toBeGreaterThanOrEqual(20);
  });

  it.each([...KUNYE, ...ATIF])('%s is not a plate', async (t) => {
    const r = await scrub(`Karşılaştırın: ${t} ile sonrası.`);
    expect(r.counts.plaka).toBeUndefined();
    expect(r.text).toBe(`Karşılaştırın: ${t} ile sonrası.`);
  });

  it.each(PLAKA)('%s is still masked', async (p) => {
    const r = await scrub(`Kazaya karışan ${p} bulundu.`);
    expect(r.text).toMatch(/^Kazaya karışan \[PLAKA-1\](?:\/\[PLAKA-2\])? bulundu\.$/);
  });

  /** Each of these carries letters or a neighbour that a citation also has; that alone must not lift the mask. */
  it.each([
    '34 TCK 123',
    '34 VI 1234',
    '34 K 2015',
    '06 HD 2016',
    '34 N 123',
    '34 S 1234',
    '34 D 2015',
    'apartman dairesi önünde 34 HD 2016',
    'Sanık M. 34 ABC 123',
    'Sanık M 34 ABC 123',
    'Tanık S. 34 ABC 123',
    'Tanık C. 34 ABC 123',
    'Tip C 06 AB 1234',
    'cadde 34 ABC 123',
    'BGE kararından sonra 34 VI 1234',
    '34 ABC 123 (2016)',
    '(2016) 34 ABC 123',
    '34 MLR 123',
    '34 AB 2016/12',
    '34 ABC 123/2016',
    '34 ABC 12-05-2020',
    '06 AB 1234/12.05.2020',
    '1.34 ABC 123',
    '2016/34 ABC 123',
  ])('"%s" is masked without the word "plaka"', async (p) => {
    const r = await scrub(`Kaza günü ${p} görüldü.`);
    expect(r.counts.plaka).toBe(1);
    expect(r.text).toContain('[PLAKA-1]');
  });

  it('the neighbouring part or line never decides, so the check before sending agrees with the masker', async () => {
    const parts = ['Yargıtay kararı', '06 HD 2016', 'karar tarihli', 'BGE', '34 VI 1234'];
    const alone = await Promise.all(parts.map(async (p) => (await scrub(p)).text.replace(/-\d+\]/g, ']')));
    const joined = (await scrubParts(parts)).parts.map((p) => p.replace(/-\d+\]/g, ']'));
    expect(joined).toEqual(alone);
    expect((await scrub(parts.join('\n'))).text.replace(/-\d+\]/g, ']')).toBe(alone.join('\n'));
    // POST /v1/answers/verify rebuilds the passages without the question; the masks have to come out the same.
    const passages = ['Araç 06 HD 2016'];
    expect((await scrubSourced('kararı nedir?', passages)).passages).toEqual(
      (await scrubSourced('', passages)).passages,
    );
    // Whatever stayed readable passes the last check in the prompt that is sent.
    for (const c of [...KUNYE, ...ATIF]) {
      const masked = await scrubParts([c, 'kararı', c]);
      await expect(
        assertMasked(masked.parts.map((p, i) => `<alan no="A${i}" ad="x">\n${p}\n</alan>`).join('\n')),
      ).resolves.toBeUndefined();
    }
  });

  it('known limit: a plate that reads like a chamber and a year next to a court word is not masked', async () => {
    for (const p of ['kararda 06 HD 2016 geçiyor', '06 HD 2016/12', '06 HD 1234/2016'])
      expect((await scrub(p)).counts.plaka, p).toBeUndefined();
    expect((await scrub('kararda 06 HD 2016 plakalı araç geçiyor')).counts.plaka).toBe(1);
  });
});
