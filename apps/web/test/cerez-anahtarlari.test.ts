import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/*
 * The storage table of the cookie policy (content/hukuki/tr/cerezler.md, section 2) against the storage keys in the
 * code. Every browser storage key is named `kazu.<name>.v<n>` or `kazuist.<name>.v<n>`; a key named otherwise is not
 * seen here.
 */
const KOK = fileURLToPath(new URL('../../..', import.meta.url));

/** Keys of features that production hides; the policy leaves them out (content/hukuki/README.md, "Kapalı özellikler"). */
const KAPALI = new Set([
  'kazuist.pratik.v1',
  'kazuist.pratik.deneme.v1',
  // hesap.ts `yedekAnahtari`: written only when a document is also stored in the account.
  'kazu.${t}.yedek.v1',
]);

/** Written in the policy before its code reached main. Remove once pull request 145 is merged. */
const BEKLEYEN = new Set(['kazu.yz.kural.v1']);

const ANAHTAR = /['"`](kazu(?:ist)?\.[\w.${}-]+\.v\d+)['"`]/g;

function kaynaklar(dizin: string): string[] {
  return readdirSync(dizin, { withFileTypes: true }).flatMap((e) => {
    if (['node_modules', 'test', '__tests__', '_kanit'].includes(e.name)) return [];
    const yol = join(dizin, e.name);
    if (e.isDirectory()) return kaynaklar(yol);
    return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [yol] : [];
  });
}

const paketler = readdirSync(join(KOK, 'packages'), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? [join(KOK, 'packages', e.name)] : [],
);
const kod = new Set(
  [join(KOK, 'apps/web/src'), ...paketler]
    .flatMap(kaynaklar)
    .flatMap((f) => [...readFileSync(f, 'utf8').matchAll(ANAHTAR)].map((m) => m[1] ?? '')),
);
const metin = readFileSync(join(KOK, 'content/hukuki/tr/cerezler.md'), 'utf8');
const tablo = new Set([...metin.matchAll(/^\| (kazu(?:ist)?\.\S+\.v\d+) \|/gm)].map((m) => m[1] ?? ''));

describe('storage table of the cookie policy', () => {
  it('has a row for every storage key of the code', () => {
    // A key listed here needs a row in content/hukuki/tr/cerezler.md (what it holds, where, how long).
    expect([...kod].filter((k) => !KAPALI.has(k) && !tablo.has(k))).toEqual([]);
  });
  it('has no row for a key the code does not use, or for a hidden feature', () => {
    expect([...tablo].filter((k) => KAPALI.has(k) || (!kod.has(k) && !BEKLEYEN.has(k)))).toEqual([]);
  });
});
