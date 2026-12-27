import { expect, it } from 'vitest';
import { DEFAULT_BYOK_MODEL, OPENROUTER_BYOK_MODELS } from '@kazuist/ai-gateway/browser';
import b from '@kazuist/i18n/tr/byok.json' with { type: 'json' };

it('says in one way how long the key is kept: the open tab, as byok/settings.ts does it', () => {
  const s = 'Anahtar yalnız açık sekmede durur ve sekmeyi kapatınca silinir';
  for (const m of [b.sayfa.meta, b.sayfa.hesapAciklama, b.form.saklama, b.fiyatlar.metin, b.ozet.yalnizByok])
    expect(m).toContain(s);
  expect(JSON.stringify(b)).not.toMatch(/yalnız (?:bu )?tarayıcı/i);
});

it('tells the price of the model that is chosen by default, with the day it was read', () => {
  const ad = OPENROUTER_BYOK_MODELS.find((m) => m.id === DEFAULT_BYOK_MODEL)?.name ?? '?';
  expect(b.maliyet.model).toContain(ad);
  expect(b.maliyet.tarih).toMatch(/\d{1,2} \p{L}+ 20\d\d/u);
});
