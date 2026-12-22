import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BlokGoster } from '../HukukiGovde.tsx';
import { ayristir } from '../md.ts';

const TABLO = '| A | B |\n|---|---|\n| x | y |\n';

describe('legal text body', () => {
  it('numbers the table regions by table, not by block position', () => {
    const md = `## Başlık\n\nParagraf.\n\n${TABLO}\nAra metin.\n\n${TABLO}`;
    const m = renderToStaticMarkup(<BlokGoster bloklar={ayristir(md)} tablo="Tablo" />);
    expect(m.match(/aria-label="[^"]*"/g)).toEqual(['aria-label="Tablo 1"', 'aria-label="Tablo 2"']);
  });
});
