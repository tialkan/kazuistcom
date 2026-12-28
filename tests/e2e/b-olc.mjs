import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome' });
const soz = Array.from({length: 40}, (_, i) => `Öğretmenler ${i} numaralı ölçütte neden farklı puan veriyor sorusu burada duruyor.`);
const cevap = (i) => ({ tarih: '2026-12-20', model: 'a/b', is: `Seçtiğiniz ölçütü ${i % 9} satırda açıklayın.`, elenen: 0,
  yorumlar: Array.from({length: 5}, (_, j) => ({ alan: 'konu.soru', tur: 'eksik', alinti: soz[(i + j) % 40], metin: 'Bu cümlede hangi ölçütü kullandığınız anlaşılmıyor, ölçütü ve nedenini kısaca yazın. Neye göre seçtiniz?' })) });
const cevaplar = (n, ad) => Object.fromEntries(Array.from({length: n}, (_, i) => [ad(i), cevap(i)]));
const para = (t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] });
const kos = async (ad, yol, kur, hedef, devam) => {
  const s = [];
  for (let k = 0; k < 3; k++) {
    const c = await b.newContext(); const p = await c.newPage();
    await p.goto('http://localhost:3141/hukuki/kunye').catch(() => {});
    await p.evaluate(([a, v]) => localStorage.setItem(a, v), kur);
    let t = Date.now();
    await p.goto('http://localhost:3141' + yol);
    if (devam) { const d = p.getByRole('button', { name: 'Kaldığım yerden devam et' }).or(p.locator('.kazu-giris__yol button.kazu-birincil')).first(); await d.waitFor({timeout: 60000}); t = Date.now(); await d.click(); }
    await p.locator(hedef).first().waitFor({ timeout: 90000 });
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
    s.push(Date.now() - t); await c.close();
  }
  console.log(ad, 'KB', Math.round(kur[1].length / 1024), 'ms', s.sort((x, y) => x - y)[1], s.join(','));
};
const yol = (y) => ['kazu.yol.v1', JSON.stringify({ duzey: 'yl', yariyil: 2, durumSoruldu: true, tamam: { danisman: true }, isler: {}, alanlar: { 'konu.soru': soz.join(' ') }, yeterlikTarihi: '', duzeltmeTarihi: '', yorumlar: y })];
const masa = (y) => ['kazu.taslak.v1', JSON.stringify({ tur: 'tez', baslik: 'Deneme', govde: { type: 'doc', content: [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Giriş' }] }, ...soz.map(para)] }, calisma: { yorumlar: y } })];
await kos('yol 10', '/kazu/yol', yol(cevaplar(1, () => 'konu')), '#kazu-baslik');
await kos('yol 2000 bilinmeyen', '/kazu/yol', yol(cevaplar(2000, (i) => `x${i}`)), '#kazu-baslik');
await kos('yol 2000 bolum', '/kazu/yol', yol(cevaplar(2000, (i) => `bolum2:B${i}`)), '#kazu-baslik');
await kos('masa 10', '/kazu', masa(cevaplar(10, (i) => `bolum2:B${i}`)), '.ProseMirror', true);
await kos('masa 200 bolum', '/kazu', masa(cevaplar(200, (i) => `bolum2:B${i}`)), '.ProseMirror', true);
await kos('masa 2000 bilinmeyen', '/kazu', masa(cevaplar(2000, (i) => `x${i}`)), '.ProseMirror', true);
await kos('masa 2000 bolum', '/kazu', masa(cevaplar(2000, (i) => `bolum2:B${i}`)), '.ProseMirror', true);
await b.close();
