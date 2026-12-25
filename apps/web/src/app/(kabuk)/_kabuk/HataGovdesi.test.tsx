import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import t from '@kazuist/i18n/tr/hata.json';
import { HataGovdesi } from './HataGovdesi.tsx';

describe('error body (app/error.tsx, app/global-error.tsx)', () => {
  it('shows the Turkish text, the digest and the actions, never the error message', () => {
    const hata = Object.assign(new Error('connect ECONNREFUSED 10.0.0.5:5432'), { digest: '4096771' });
    const html = renderToStaticMarkup(<HataGovdesi error={hata} retry={() => {}} />);
    expect(html).toContain(t.baslik);
    expect(html).toContain(t.yeniden);
    expect(html).toContain('href="/"');
    expect(html).toContain('4096771');
    expect(html).toContain('role="alert"');
    expect(html).not.toContain('ECONNREFUSED');
  });

  it('works for a thrown value that is not an Error', () => {
    const html = renderToStaticMarkup(<HataGovdesi error="x" retry={() => {}} />);
    expect(html).toContain(t.aciklama);
    expect(html).not.toContain(t.kod);
  });
});
