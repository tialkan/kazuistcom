import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { vector } from '@electric-sql/pglite-pgvector';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrationsFolder } from '../src/migrate.ts';

/** Migration 0009 (v1.7, ADR-0042) on a populated v1.6 database: only kazu_documents is new. */
let pg: PGlite;
let folder: string;
let userId: string;
const rows = async <T>(q: string, v: unknown[] = []) => (await pg.query<T>(q, v)).rows;
const code = (q: string, v: unknown[] = []) =>
  pg.query(q, v).then(
    () => 'ok',
    (e: unknown) => (e as { code: string }).code,
  );
const columns = () =>
  rows<{ c: string }>(
    `select table_schema || '.' || table_name || '.' || column_name || ' ' || data_type as c
     from information_schema.columns where table_schema in ('public', 'kampus') order by 1`,
  );
let before: { c: string }[];

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), 'kazuist-v17-'));
  cpSync(migrationsFolder, folder, { recursive: true });
  const path = join(folder, 'meta', '_journal.json');
  const journal = JSON.parse(readFileSync(path, 'utf8')) as { entries: { tag: string }[] };
  journal.entries = journal.entries.filter((e) => e.tag < '0009');
  writeFileSync(path, JSON.stringify(journal));
  pg = await PGlite.create({ extensions: { vector, pg_trgm } });
  await migrate(drizzle(pg), { migrationsFolder: folder });
  const [u] = await rows<{ id: string }>(
    `insert into users (email) values ('a@example.invalid') returning id`,
  );
  userId = u?.id as string;
  await pg.query(`insert into writing_projects (user_id, title, kind) values ($1, 'Tez', 'tez')`, [userId]);
  before = await columns();
  await migrate(drizzle(pg), { migrationsFolder });
  await migrate(drizzle(pg), { migrationsFolder });
}, 60_000);

afterAll(async () => {
  await pg.close();
  rmSync(folder, { recursive: true, force: true });
});

const insert = (kind: string, user = userId) =>
  code(`insert into kazu_documents (user_id, kind, title, body) values ($1, $2, '', '{}')`, [user, kind]);

describe('migration 0009 on a populated v1.6 database', () => {
  it('only adds: every earlier column and row is still there', async () => {
    const after = await columns();
    expect(after.filter((x) => !x.c.startsWith('public.kazu_documents.'))).toEqual(before);
    expect(after.length).toBe(before.length + 8);
    expect(await rows('select title from writing_projects')).toEqual([{ title: 'Tez' }]);
  });

  it('starts at version 1, allows many drafts, one road map per user and no other kind', async () => {
    expect(await insert('taslak')).toBe('ok');
    expect(await insert('taslak')).toBe('ok');
    expect(await insert('yolculuk')).toBe('ok');
    expect(await insert('yolculuk')).toBe('23505');
    expect(await insert('roman')).toBe('23514');
    expect(await rows('select distinct version from kazu_documents')).toEqual([{ version: 1 }]);
    const [b] = await rows<{ id: string }>(
      `insert into users (email) values ('b@example.invalid') returning id`,
    );
    expect(await insert('yolculuk', b?.id)).toBe('ok');
  });

  it('goes with the users row', async () => {
    await pg.query('delete from users where id = $1', [userId]);
    expect(await rows('select 1 from kazu_documents where user_id = $1', [userId])).toEqual([]);
    expect(await rows('select 1 from kazu_documents')).toHaveLength(1);
  });
});
