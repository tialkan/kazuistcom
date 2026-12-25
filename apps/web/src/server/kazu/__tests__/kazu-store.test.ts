import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { vector } from '@electric-sql/pglite-pgvector';
import { KAZU_MAX_DRAFTS } from '@kazuist/contracts';
import { migrationsFolder } from '@kazuist/db';
import { drizzle as drizzleNode } from 'drizzle-orm/node-postgres';
import { migrate as migrateNode } from 'drizzle-orm/node-postgres/migrator';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { schema, type Db } from '@/server/auth/db.ts';
import { createDocument, getDocument, listDocuments, storableJson, updateDocument } from '../documents.ts';

/**
 * Races of the /kazu store (ADR-0042). PGlite is one connection, so its statements never overlap; with
 * KAZUIST_IT_DATABASE_URL set the same cases run on that PostgreSQL server through a pool, where they do. The server
 * database must be disposable: migrations are applied to it.
 */
interface Backend {
  name: string;
  open(): Promise<{ db: Db; close(): Promise<void> }>;
}
const backends: Backend[] = [
  {
    name: 'pglite',
    async open() {
      const p = await PGlite.create({ extensions: { vector, pg_trgm } });
      const raw = drizzle(p, { schema });
      await migrate(raw, { migrationsFolder });
      return { db: raw as unknown as Db, close: () => p.close() };
    },
  },
];
const serverUrl = process.env.KAZUIST_IT_DATABASE_URL;
if (serverUrl)
  backends.push({
    name: 'postgres',
    async open() {
      const pool = new pg.Pool({ connectionString: serverUrl, max: 8 });
      const raw = drizzleNode(pool, { schema });
      await migrateNode(raw, { migrationsFolder });
      return { db: raw as unknown as Db, close: () => pool.end() };
    },
  });

describe.each(backends)('kazu document store on $name', (backend) => {
  let db: Db;
  let close: () => Promise<void>;
  const now = new Date('2026-12-23T10:00:00Z');
  const stored = (title: string) => ({ title, json: storableJson({ n: title }) });

  beforeAll(async () => {
    ({ db, close } = await backend.open());
  }, 120_000);
  afterAll(async () => {
    await close();
  });

  async function user(): Promise<string> {
    const [row] = await db
      .insert(schema.users)
      .values({ email: `kazu-${randomUUID()}@example.invalid` })
      .returning({ id: schema.users.id });
    return row?.id as string;
  }

  it('writes one of many updates based on the same version, round after round', async () => {
    const u = await user();
    const d = await createDocument(db, u, 'taslak', stored('ilk'), now);
    const id = (d as { id: string }).id;
    for (let version = 1; version <= 5; version++) {
      const names = Array.from({ length: 8 }, (_, i) => `v${version}-${i}`);
      const r = await Promise.all(
        names.map((n) => updateDocument(db, u, id, { kind: 'taslak', baseVersion: version }, stored(n), now)),
      );
      const won = r.flatMap((x, i) => (x && typeof x === 'object' && 'version' in x ? [names[i]] : []));
      expect(won).toHaveLength(1);
      expect(r.filter((x) => x && typeof x === 'object' && 'currentVersion' in x)).toEqual(
        Array.from({ length: 7 }, () => ({ currentVersion: version + 1 })),
      );
      expect(await getDocument(db, u, id)).toMatchObject({
        version: version + 1,
        title: won[0],
        body: { n: won[0] },
      });
    }
  });

  it('never goes over the draft limit or one road map when creates arrive together', async () => {
    const u = await user();
    const r = await Promise.all([
      ...Array.from({ length: KAZU_MAX_DRAFTS + 6 }, (_, i) =>
        createDocument(db, u, 'taslak', stored(`t${i}`), now),
      ),
      ...Array.from({ length: 4 }, () => createDocument(db, u, 'yolculuk', stored('y'), now)),
    ]);
    expect(r.filter((x) => x === null)).toHaveLength(6 + 3);
    const kinds = (await listDocuments(db, u)).map((d) => d.kind);
    expect(kinds.filter((k) => k === 'taslak')).toHaveLength(KAZU_MAX_DRAFTS);
    expect(kinds.filter((k) => k === 'yolculuk')).toHaveLength(1);
  });
});
