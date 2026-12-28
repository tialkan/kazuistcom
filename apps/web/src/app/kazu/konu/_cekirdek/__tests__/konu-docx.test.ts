import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { bosAday, type Aday } from '../konu.ts';
import { konuDocx, sayfaParcalari } from '../konu-docx.ts';

const xml = async (a: Aday, d: Aday[] = []) =>
  strFromU8(unzipSync(await konuDocx(a, d))['word/document.xml'] ?? new Uint8Array());
const aday: Aday = {
  id: 'a',
  cevap: { sasirtan: 'İlk <söz> & "ötesi"', yakin1: 'Bir\nİki', soru: 'Kim, nerede?' },
  is: { kaynak: true, sasirtan: true },
  denetim: { 1: true, 2: true, 3: true, 5: true, 6: true, 7: true },
};

describe('the page for the advisor', () => {
  it('holds the words of the student, the jobs left and the checks without a yes', () => {
    const p = sayfaParcalari(aday, [{ ...bosAday('b'), cevap: { soru: 'Öbür soru?' } }, bosAday('c')]);
    expect(p.map((x) => x.baslik)).toEqual([
      'Araştırma sorum',
      'Beni şaşırtan',
      'En yakın iki çalışma',
      'Yapacağım işler',
      'Kendime sordum, "evet" diyemedim',
      'Öbür adaylarım',
    ]);
    expect(p[3]?.satirlar).toHaveLength(1);
    expect(p[4]?.satirlar).toEqual(['Ulaşabildiğiniz kaynak bu soruyu cevaplamaya yeter mi?']);
    expect(p[5]?.satirlar).toEqual(['Öbür soru?']);
  });
  it('writes them as they are, and stays a valid file with what a PDF reader pastes', async () => {
    const x = await xml({ ...aday, cevap: { ...aday.cevap, kim: 'kes\uFFFEik\u000Bsatır\u0001' } });
    expect(x).toContain('İlk &lt;söz&gt; &amp; &quot;ötesi&quot;');
    expect(x).toContain('kesik satır');
    expect(x).toMatch(/Bir<\/w:t>.*<w:br\/><w:t[^>]*>İki/);
  });
  it('is made without a question too', async () => {
    expect(await xml(bosAday('a'))).toContain('Soru henüz yazılmadı');
  });
});
