import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Belge } from '../_cekirdek/hesap.ts';
import { ESKI_ANAHTAR, yerelDeposu } from '../_editor/depo.ts';
import type { SekmeKilidi } from '../_editor/sekme.ts';
import { taslakKaydi } from '../_editor/taslak-kaydi.ts';
import { yedekOlustur } from '../_editor/yedek.ts';
import { acilis } from './acilis.ts';
import type { Taslak } from './taslak.ts';

/** A record cut in the middle: JSON.parse refuses it, so the reader finds nothing. */
const YARIM = '{"tur":"tez","baslik":"Yarım kalan","govde":{"type":"doc","content":[{"type":"para';
const AYRILAN = 'kazu.taslak.ayrilan.v1';

const kutu = () => {
  const m = new Map<string, string>();
  return {
    /** Entries that refuse to be written, as when the storage is full. */
    dolu: new Set<string>(),
    getItem: (a: string) => m.get(a) ?? null,
    setItem(a: string, v: string) {
      if (this.dolu.has(a)) throw new Error('QuotaExceededError');
      m.set(a, v);
    },
    removeItem: (a: string) => void m.delete(a),
  };
};
let k: ReturnType<typeof kutu>;
let onay: ReturnType<typeof vi.fn<(m: string) => boolean>>;
beforeEach(() => {
  k = kutu();
  onay = vi.fn(() => true);
  vi.stubGlobal('localStorage', k);
  vi.stubGlobal('window', { localStorage: k, confirm: onay });
});
afterEach(() => vi.unstubAllGlobals());

function masa() {
  const yerel = taslakKaydi(async () => yerelDeposu(k), k);
  const kilit = { dene: async () => true, devral: async () => 'tamam', birak: vi.fn() };
  const acilan: Taslak[] = [];
  const mesaj = vi.fn<(m: string) => void>();
  const a = acilis({
    yerel,
    kilit: kilit as unknown as SekmeKilidi,
    ac: (t) => acilan.push(t),
    kapat: () => {},
    mesaj,
  });
  return { a, yerel, kilit, acilan, mesaj };
}
const basliklar = (t: Taslak | undefined) =>
  ((t?.govde as { content: { type: string; content?: { text: string }[] }[] }).content ?? [])
    .filter((x) => x.type === 'heading')
    .map((x) => x.content?.[0]?.text);

const govde = { type: 'doc', content: [{ type: 'paragraph' }] };
const belge = { id: 'b1', version: 1, title: 'Hesaptaki', body: { tur: 'tez', govde } } as unknown as Belge;
const yollar = {
  'a new start': (a: ReturnType<typeof masa>['a']) => a.baslat('tez', ''),
  'the account copy': (a: ReturnType<typeof masa>['a']) => a.hesaptanAc(belge),
  'a backup file': (a: ReturnType<typeof masa>['a']) =>
    a.yedektenAc(
      new File([yedekOlustur({ taslak: { tur: 'tez', baslik: 'Yedek', govde }, yolculuk: null })], 'y.json'),
    ),
};

describe('a stored draft that cannot be read', () => {
  for (const [ad, ac] of Object.entries(yollar)) {
    it(`is kept apart before ${ad} takes its place, and the student is told`, async () => {
      k.setItem(ESKI_ANAHTAR, YARIM);
      const m = masa();
      await ac(m.a);
      expect(onay).toHaveBeenCalledTimes(1);
      expect(onay.mock.calls[0]?.[0]).toContain('açılamayan');
      expect(m.acilan).toHaveLength(1);
      expect((await m.yerel.ayrilanlar()).map((x) => [x.neden, x.veri])).toEqual([['okunamadi', YARIM]]);
    });
    it(`stays where it is when it cannot be kept apart before ${ad}`, async () => {
      k.setItem(ESKI_ANAHTAR, YARIM);
      k.dolu.add(AYRILAN);
      const m = masa();
      await ac(m.a);
      expect(m.acilan).toHaveLength(0);
      expect(m.mesaj).toHaveBeenCalledTimes(1);
      expect(k.getItem(ESKI_ANAHTAR)).toBe(YARIM);
    });
    it(`stays when the student says no to ${ad}`, async () => {
      k.setItem(ESKI_ANAHTAR, YARIM);
      onay.mockReturnValue(false);
      const m = masa();
      await ac(m.a);
      expect(m.acilan).toHaveLength(0);
      expect(m.kilit.birak).toHaveBeenCalled();
      expect(k.getItem(ESKI_ANAHTAR)).toBe(YARIM);
    });
  }
  it('is not asked about where there is no record', async () => {
    const m = masa();
    await m.a.baslat('tez', '');
    expect(onay).not.toHaveBeenCalled();
    expect(basliklar(m.acilan[0])).toContain('Birinci bölüm');
  });
});
