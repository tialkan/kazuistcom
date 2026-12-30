/**
 * What is still open in the sentences of one university: conditions a sentence drops, and source sentences about an
 * average or a dismissal that no cell accounts for.
 *   node eval/kurum/acik.ts <id> [ozetler.json] [directory of the texts not stored here] [envanter.json]
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { birlestir } from './birlestir.ts';
import { denetle } from './dogrula.ts';
import {
  baglantiHatalari,
  dilHatalari,
  envanterDosyasi,
  kesikHatalari,
  nedenHatalari,
  okumaHatalari,
  type Envanter,
} from './envanter.ts';
import { taramaHatalari, type OzetDosyasi } from './kosullar.ts';

const yol = (s: string) => fileURLToPath(new URL(s, import.meta.url));
const [id = '', dosya, yerel, envanter] = process.argv.slice(2);
const d = JSON.parse(readFileSync(dosya ?? yol(`./ozetler/${id}.json`), 'utf8')) as OzetDosyasi;
const { universiteler, acik } = birlestir([id], () => d);
const metin = (k: string) => {
  for (const p of [yol(`./kaynak/${k}.txt`), join(yerel ?? '', `${k}.txt`)])
    if (existsSync(p)) return readFileSync(p, 'utf8');
  return null;
};
const u = universiteler[0];
const hatalar = [...acik];
if (u) {
  hatalar.push(...taramaHatalari(u, d.tarama, metin));
  hatalar.push(...denetle(u, metin).hatalar);
  const e = envanter ? (JSON.parse(readFileSync(envanter, 'utf8')) as Envanter) : envanterDosyasi(id);
  const kaynaklar = u.kaynaklar.map((k) => k.id);
  hatalar.push(...okumaHatalari(kaynaklar, e, metin), ...baglantiHatalari(u, e, metin));
  hatalar.push(...kesikHatalari(u, d.kesik ?? [], metin), ...dilHatalari(u), ...nedenHatalari(u));
}
for (const h of hatalar) console.log(h);
console.log(`${hatalar.length} open.`);
process.exit(hatalar.length ? 1 : 0);
