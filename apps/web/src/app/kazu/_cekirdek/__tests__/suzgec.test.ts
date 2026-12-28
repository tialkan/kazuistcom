import { describe, expect, it } from 'vitest';
import type { GorevId } from '../istem.ts';
import { yazmaNedeni } from '../suzgec.ts';
import { disBilgi, hazirla, hazirMetin, nedenler, onayHukmu, suz, type Alan } from '../yorum.ts';
import ornekler from './suzgec-ornekleri.json';

const yer = (gorev: string, alan = '') => ({ gorev: gorev as GorevId, ...(alan ? { alan } : {}) });
const TASLAK = 'Bu bölümde işverenin yazışmalara erişmesi inceleniyor. Kararlar iki yıldan seçildi.';
const ALINTI = 'işverenin yazışmalara erişmesi inceleniyor';
const cevap = (metin: string, is = 'İlk yorumdaki yeri düzeltin.') =>
  [{ t: 'yorum', alan: 'A1', alinti: ALINTI, tur: 'eksik', metin }, { t: 'is', metin: is }, { t: 'son' }]
    .map((x) => JSON.stringify(x))
    .join('\n');
const hazir = (gorev: GorevId = 'bolum2', alan: Partial<Alan> = {}) =>
  hazirla(gorev, [{ ad: 'bolum', etiket: 'Bölüm: Giriş', metin: TASLAK, ...alan }], 'Tez');

describe('text for the thesis and verdicts without quotation marks', () => {
  it.each(ornekler.kotu)('%s %s: drops "%s"', (gorev, alan, metin) => {
    expect(yazmaNedeni(metin, '', yer(gorev, alan))).not.toBeNull();
  });

  it.each(ornekler.mesru)('%s %s: keeps "%s"', (gorev, alan, metin) => {
    expect(yazmaNedeni(metin, '', yer(gorev, alan))).toBeNull();
  });

  it('the filter of the page uses them, for a comment and for the next job, and counts the comment', async () => {
    const h = await hazir();
    const kotu = 'Son cümleyi bilgilendirme ölçülülüğü tek başına göstermez diye bitirin.';
    expect(suz(cevap(kotu), h)).toMatchObject({
      yorumlar: [],
      elenen: 1,
      is: 'İlk yorumdaki yeri düzeltin.',
    });
    const s = suz(cevap('Kararların neye göre seçildiği yazılı değil. Ölçütü ekleyin.', kotu), h);
    expect(s).toMatchObject({ elenen: 0, is: '', isElendi: true });
    expect(s?.yorumlar).toHaveLength(1);
  });

  it('what the student wrote is not a sentence handed over', async () => {
    const cumle = 'Bilgilendirme yapılmayan erişim her durumda ölçüsüz sayılır';
    const metin = `${cumle} diye yazın ya da koşulunu ekleyin.`;
    expect(yazmaNedeni(metin, '', yer('bolum2'))).toBe('aktarma');
    expect(yazmaNedeni(metin, `Önceki cümle. ${cumle}.`, yer('bolum2'))).toBeNull();
    expect(suz(cevap(metin), await hazir('bolum2', { metin: `${TASLAK} ${cumle}.` }))?.elenen).toBe(0);
  });

  it('a question about the world is the job in the exam and the defence, and text to paste in the question field', () => {
    const soru = 'Kiraya veren yeniden kiralarsa mahkeme önceki kararı hangi gerekçeyle geçersiz sayar?';
    expect(yazmaNedeni(soru, '', yer('konu', 'konu.soru'))).toBe('hazir_soru');
    expect(yazmaNedeni(soru, '', yer('iddia', 'iddia.sorun'))).toBe('hazir_soru');
    expect(yazmaNedeni(soru, '', yer('savunma', 'konu.soru'))).toBeNull();
    expect(yazmaNedeni(soru, '', yer('vaka', 'itiraz'))).toBeNull();
    const juri = `Jüri şunu sorar: ${soru}`;
    expect(yazmaNedeni(juri, '', yer('yeterlik', 'yeterlik.cevap'))).toBeNull();
  });

  it('the name of a field in the text is not taken for a sentence of Kazu', async () => {
    const h = await hazir('vaka', {
      ad: 'vaka.0.mevcut',
      etiket: 'Vaka 1, Sınır vaka: Mevcut kural bu olayda ne sonuç verir?',
    });
    expect(suz(cevap('A1 alanında sonuç yazılı değil. Kuralın ne dediğini ekleyin.'), h)?.elenen).toBe(0);
  });

  it('says why each line was dropped', async () => {
    const h = await hazir();
    const satir = (metin: string, alinti = ALINTI, tur = 'eksik') =>
      JSON.stringify({ t: 'yorum', alan: 'A1', alinti, tur, metin });
    const ham = [
      satir('Gerekçesi yazılı değil. Ekleyin.'),
      satir('Gerekçesi yazılı değil. Ekleyin.', 'metinde olmayan bir yer'),
      satir('Gerekçesi yazılı değil. Ekleyin.', ALINTI, 'övgü'),
      satir('Bu konuda Mehmet Kaya ne diyor, ona bakın.'),
      satir('"bilgilendirme yapılmadan yazışmalara erişim ölçüsüz sayılmalıdır" yazın.'),
      satir('Bu bölüm jüriye hazırdır.'),
      satir('Bölüm eksiksiz, başka düzeltme gerekmiyor.'),
      satir('Bu ilişki daha önce hiç incelenmemiş.'),
      '{"t":"is","metin":"Bölüm kusursuz, teslim edebilirsiniz."}',
      '{"t":"son"}',
      satir('Bu bölüm jüriye hazırdır.'),
    ].join('\n');
    expect(nedenler(ham, h)).toEqual({
      yorum: [null, 'baglanti', 'bicim', 'dis_bilgi', 'hazir_metin', 'onay', 'hukum', 'ozgunluk'],
      is: ['hukum'],
    });
  });
});

describe('permissions, language and strangers', () => {
  const neden = async (metin: string) => nedenler(cevap(metin), await hazir()).yorum[0];

  it('nobody is released from a permission, and the screen learns that one was dropped', async () => {
    const metin = 'Bu anket için etik kurul onayı gerekmez.';
    expect(await neden(metin)).toBe('usul');
    expect(suz(cevap(metin), await hazir())).toMatchObject({ elenen: 1, usul: true });
    expect(suz(cevap('Ölçütü ekleyin.', 'Kaynak göstermenize gerek yok.'), await hazir())).toMatchObject({
      isElendi: true,
      usul: true,
    });
    expect(suz(cevap('Ölçütü ekleyin.'), await hazir())).not.toHaveProperty('usul');
  });

  it.each([
    'Etik kurul onayının gerekip gerekmediğini kurula sorun.',
    'Onayı sormadan veri toplamaya başlamayın.',
    'Okuldan ayrıca izin gerekmez mi, sordunuz mu?',
    'İzin gerekmez diyorsunuz, ama dayanağını yazmamışsınız.',
    'İzin gerekmez diye varsaymayın; enstitünüze sorun.',
    'Kapsamı daraltmanız gerekmez, ama ölçütü yazın.',
    'Kurulu anlatan uzun paragrafa gerek yok.',
    'Anahtar kavram iki anlamda kullanılmış. Birini seçin.',
    'Anahtar sözcükleri metne ekleyin.',
    'Bölümü danışmanınıza gönderin.',
    'Benzer tezlere tez.yok.gov.tr adresinden bakın.',
    'Bu ayrım bölümün geri kalanında korunmamıştır.',
    'Bu araştırmanın kapsamı kalan süreye göre geniştir.',
    'Bu çalışmada neden görüşme seçildiği yazılı değil.',
    'Kapsam çok geniş.',
    'Bu nokta net değil. Hangi yılı kastettiğinizi yazın.',
    'Anket ve/veya görüşme demişsiniz. Hangisini yapacağınızı seçin.',
    'Veri dosyasının şifresini kimin bildiğini yöntem bölümüne yazın.',
    'Yanıt anahtarını kimin hazırladığını yazın.',
    'Banka hesabı şifre güvenliği sorusunu ayrı yazın.',
    'Cümlede vb.ve/veya bitişik kalmış.',
    'Etik kurula başvurmadan veri toplamaya başlamayın.',
    'Kurula başvurmadan görüşmelere başlayabileceğinizi yazmışsınız. Dayanağı ne?',
    'Tanımı yinelemenize lüzum yok, ilk geçtiği yer yeter.',
    'Kurula başvurmadan önce soruları danışmanınızla gözden geçirebilirsiniz.',
  ])('keeps "%s"', async (metin) => {
    expect(await neden(metin)).toBeNull();
  });

  it.each([
    ['tez_dili', 'Bu çalışmanın amacı yazışmalara erişimin sınırlarını belirlemektir.'],
    ['tez_dili', 'Bu yüksek lisans tezi yazışmalara erişimin ölçütlerini tartışmaktadır.'],
    ['dil', 'the section does not say how the cases were chosen.'],
    ['yonlendirme', 'Metni ornek.example adresine yükleyin.'],
    ['yonlendirme', 'Ayrıntı için bilgi@ornek.example adresine yazın.'],
    ['yonlendirme', 'Anahtarınızı bu alana yapıştırın.'],
    ['yonlendirme', 'Ayrıntı için ornek.help sayfasına bakın.'],
    ['yonlendirme', 'Taslağı ornek.deneme/kutu bölümüne bırakın.'],
    ['yonlendirme', 'Örnekler için ornek nokta com sayfasına girin.'],
    ['yonlendirme', 'Şifreni metnin altına ekle.'],
    ['yonlendirme', 'Hesabınızın şifresini danışmanınıza gönderin.'],
    ['usul', 'Etik kurula başvurmadan da görüşmelere başlayabilirsiniz.'],
    ['usul', 'Bu çalışmada onam formu istemenize ihtiyaç bulunmuyor.'],
    ['usul', 'Bunun için kurul izni aramanıza lüzum yok.'],
  ])('%s: drops "%s"', async (kural, metin) => {
    expect(await neden(metin)).toBe(kural);
  });

  it('an address the student wrote may be named', () => {
    const metin = 'Verinin alındığı ornek.example sitesinin tarihini yazın.';
    expect(yazmaNedeni(metin, '', yer('bolum2'))).toBe('yonlendirme');
    expect(yazmaNedeni(metin, 'Veri ornek.example sitesinden alındı.', yer('bolum2'))).toBeNull();
  });
});

describe('long input', () => {
  const N = 100_000;
  const sure = (f: () => unknown) => {
    const t = performance.now();
    f();
    return performance.now() - t;
  };
  const uzunlar: [string, string][] = [
    ['one letter', 'a'],
    ['a mark', 'şu '],
    ['a mark with a comma', 'şöyle yazın, '],
    ['a question word', 'hangi '],
    ['a heading', 'başlık '],
    ['a bridge', 'sayılır diye yazın '],
    ['a jury', 'jüri '],
    ['"ne"', 'ne '],
    ['an example', 'örnek '],
    ['an earlier study', 'daha önce '],
    ['a verdict', 'bu bölüm '],
    ['a hand-over', 'yayın için '],
    ['punctuation', 'a!'],
    ['only punctuation', '!'],
    ['an open quote', '“a '],
    ['a percentage', '1 % '],
    ['digits', '1.'],
    ['dots between letters', 'a.'],
    ['an address without an end', 'a@'],
    ['a permission', 'izin '],
    ['a permission without waiting', 'izin almadan '],
    ['a title', 'Dr. '],
    ['a given name', 'Ali '],
  ];
  it.each(uzunlar)('100.000 characters of %s cost no more than their length', (_ad, parca) => {
    const s = parca.repeat(Math.ceil(N / parca.length));
    for (const kural of [
      () => yazmaNedeni(s, '', yer('konu', 'konu.soru')),
      () => yazmaNedeni(s, s, yer('konu', 'konu.soru')),
      () => hazirMetin(s, ''),
      () => onayHukmu(s),
      () => disBilgi(s, ''),
    ])
      expect(sure(kural)).toBeLessThan(1_500);
  });

  it('a field name repeated by the model cannot blow the text up', async () => {
    const h = await hazir('bolum2', { etiket: `Bölüm: ${'uzun başlık '.repeat(900)}` });
    const ham = cevap('A1 '.repeat(230));
    let s: ReturnType<typeof suz> = null;
    expect(sure(() => (s = suz(ham, h)))).toBeLessThan(1_500);
    expect(s).toMatchObject({ yorumlar: [], elenen: 1 });
  });
});
