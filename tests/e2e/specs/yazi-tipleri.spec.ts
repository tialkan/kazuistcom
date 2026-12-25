import { expect, test } from '@playwright/test';

/**
 * The two upright faces come in two files each, split by character range (packages/ui/src/fonts.css,
 * docs/tasarim/yazi-ayir.py). A character that is in neither range, or is missing from the file its range names, is
 * drawn with a font of the device without any error; only the browser can tell which font drew it.
 */
const TURKCE =
  'abcçdefgğhıijklmnoöprsştuüvyzqwxâîû ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZQWXÂÎÛ 0123456789 .,:;!?()[]{}/%&+-=*"\'@#§©«»·–‘’“”…';
const SEYREK =
  '¡¢£¤¥¦¨ª¬®¯°±²³´µ¶¸¹º¼½¾¿ÀÁÃÄÅÆÈÉÊËÌÍÏÐÑÒÓÔÕ×ØÙÚÝÞßàáãäåæèéêëìíïðñòóôõ÷øùúýþÿŒœ‚„•′″‹›€₺№™←↑→↓↗−';
const AILELER = [
  { ad: 'KzSans', degisken: '--kz-font-body' },
  { ad: 'Source Serif 4', degisken: '--kz-font-heading' },
];

for (const { ad, degisken } of AILELER)
  for (const agirlik of [400, 600])
    test(`${ad} ${agirlik} draws Turkish letters and rare characters itself`, async ({ page }) => {
      await page.goto('/fiyatlar');
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const cizen = async (metin: string) => {
        await page.evaluate(
          async ([m, d, w]) => {
            document.getElementById('yazi-sinama')?.remove();
            const e = document.body.appendChild(document.createElement('p'));
            e.id = 'yazi-sinama';
            e.style.fontFamily = `var(${d})`;
            e.style.fontWeight = w ?? '';
            e.textContent = m ?? '';
            e.getBoundingClientRect();
            await document.fonts.ready;
          },
          [metin, degisken, String(agirlik)],
        );
        const { root } = await cdp.send('DOM.getDocument');
        const { nodeId } = await cdp.send('DOM.querySelector', {
          nodeId: root.nodeId,
          selector: '#yazi-sinama',
        });
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
        return fonts.filter((f) => f.glyphCount);
      };
      // One by one, so a failure names the character.
      const kacan: string[] = [];
      for (const k of `${TURKCE}${SEYREK}`.replace(/\s/g, '')) {
        const fonts = await cizen(k);
        if (!fonts.length || fonts.some((f) => !f.isCustomFont)) kacan.push(`${k} ${fonts[0]?.familyName}`);
      }
      expect(kacan).toEqual([]);
      // The method sees a fallback: no web font here has this character.
      expect((await cizen('Ж')).some((f) => !f.isCustomFont)).toBe(true);
    });

test('a page in Turkish downloads only the small files', async ({ page }) => {
  const inen: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/fonts/')) inen.push(new URL(r.url()).pathname);
  });
  await page.goto('/kazu', { waitUntil: 'networkidle' });
  expect([...new Set(inen)].sort()).toEqual(['/fonts/KzSans.woff2', '/fonts/SourceSerif4.woff2']);
});
