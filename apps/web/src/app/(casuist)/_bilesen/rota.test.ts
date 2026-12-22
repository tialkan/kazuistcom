import { describe, expect, it } from 'vitest';
import TrSayfa, { generateMetadata, generateStaticParams } from '../tr/[sayfa]/page.tsx';

/** The page is rendered on demand (the root layout reads the request), so `dynamicParams` alone is no guard. */
describe('/tr/[sayfa]', () => {
  it.each(['yok-boyle-bir-sayfa', 'toString'])('answers %s with a 404', async (sayfa) => {
    const params = Promise.resolve({ sayfa });
    await expect(TrSayfa({ params })).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
    await expect(generateMetadata({ params })).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
  });

  it('still renders every protected page (Ek H)', async () => {
    for (const p of generateStaticParams()) {
      const params = Promise.resolve(p);
      await expect(TrSayfa({ params })).resolves.toBeTruthy();
      expect((await generateMetadata({ params })).title).toBeTruthy();
    }
  });
});
