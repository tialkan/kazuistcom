import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { duzMetin, gruplar } from '../../_bilesen/SorulacakListe.tsx';
import { sayfaDocx } from '../sayfa-docx.ts';

const liste = [
  { nereden: 'İzinler', soru: 'Hangi kurula başvuracaksınız?' },
  { nereden: 'İzinler', soru: 'Yazılı izin geldi mi?' },
  { nereden: 'Düzeltme listenizden', soru: 'Yöntemi açın.\nHangi bölümde?' },
];

describe('the list for the advisor', () => {
  it('is copied under where each question comes from', () => {
    expect(duzMetin(liste)).toBe(
      'Danışmanınıza soracaklarınız\n\nİzinler\n- Hangi kurula başvuracaksınız?\n- Yazılı izin geldi mi?\n\n' +
        'Düzeltme listenizden\n- Yöntemi açın.\nHangi bölümde?',
    );
  });

  it('becomes a Word page with the same questions and room for the answers', async () => {
    const bayt = await sayfaDocx({ baslik: 'Başlık', parcalar: gruplar(liste), notlar: 'Not' });
    const x = strFromU8(unzipSync(bayt)['word/document.xml'] ?? new Uint8Array());
    for (const s of ['Başlık', 'İzinler', 'Hangi kurula başvuracaksınız?', 'Hangi bölümde?', 'Not:'])
      expect(x).toContain(s);
    expect(x.match(/>İzinler</g)).toHaveLength(1);
  });
});
