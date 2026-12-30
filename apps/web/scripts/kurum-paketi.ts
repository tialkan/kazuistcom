/**
 * Writes the two pieces of the university rules (src/app/kazu/_cekirdek/kurum-paketi.ts) from content/kurum. The scripts
 * of package.json run it before `next`, `tsc` and `vitest`; its output is in no repository.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { enstituler, KURALLAR, LISTE } from '../../../content/kurum/index.ts';
import { ikiyeAyir } from '../src/app/kazu/_cekirdek/kurum-paketi.ts';

const klasor = new URL('../dist/kurum/', import.meta.url);
const { paket, sozler } = ikiyeAyir(LISTE, KURALLAR, enstituler);
mkdirSync(klasor, { recursive: true });
writeFileSync(new URL('cumleler.json', klasor), JSON.stringify(paket));
writeFileSync(new URL('sozler.json', klasor), JSON.stringify(sozler));
