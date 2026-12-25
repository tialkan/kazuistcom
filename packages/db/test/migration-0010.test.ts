import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { vector } from '@electric-sql/pglite-pgvector';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { acknowledgementKinds, consentKinds } from '@kazuist/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrationsFolder } from '../src/migrate.ts';

/** Migration 0010 (v1.8, ADR-0044) on a v1.7 database that already holds consent rows. */
let pg: PGlite;
let folder: string;
let userId: string;
let before: { row: unknown }[];
let columnsBefore: unknown[];
const rows = async <T>(q: string, v: unknown[] = []) => (await pg.query<T>(q, v)).rows;
const consentRows = () =>
  rows<{ row: unknown }>(`select to_jsonb(c) as row from consents c where user_hash = 'h:eski' order by id`);
const columns = () =>
  rows(
    `select table_schema, table_name, column_name, udt_name, is_nullable, column_default
     from information_schema.columns where table_schema in ('public', 'kampus') order by 1, 2, 3`,
  );
/** The insert of the previous release (apps/web server/auth recordConsent), column for column. */
const insert = (kind: string, granted = true, hash = 'h:yeni') =>
  pg.query(
    `insert into consents (user_id, user_hash, kind, version, granted, context)
     values ($1, $2, $3, '2026-12-23.1', $4, '{"channel":"web","userAgent":null}')`,
    [userId, hash, kind, granted],
  );

beforeAll(async () => {
  folder = mkdtempSync(join(tmpdir(), 'kazuist-v18-'));
  cpSync(migrationsFolder, folder, { recursive: true });
  const path = join(folder, 'meta', '_journal.json');
  const journal = JSON.parse(readFileSync(path, 'utf8')) as { entries: { tag: string }[] };
  journal.entries = journal.entries.filter((e) => e.tag < '0010');
  writeFileSync(path, JSON.stringify(journal));
  pg = await PGlite.create({ extensions: { vector, pg_trgm } });
  await migrate(drizzle(pg), { migrationsFolder: folder });
  const [u] = await rows<{ id: string }>(
    `insert into users (email) values ('a@example.invalid') returning id`,
  );
  userId = u?.id as string;
  await insert('kullanim_kosullari', true, 'h:eski');
  await insert('aydinlatma', true, 'h:eski');
  await insert('acik_riza_pazarlama', true, 'h:eski');
  await insert('acik_riza_pazarlama', false, 'h:eski');
  before = await consentRows();
  columnsBefore = await columns();
  await migrate(drizzle(pg), { migrationsFolder });
  await migrate(drizzle(pg), { migrationsFolder });
}, 60_000);

afterAll(async () => {
  await pg.close();
  rmSync(folder, { recursive: true, force: true });
});

describe('migration 0010 on a populated v1.7 database', () => {
  it('changes no column and no earlier consent row', async () => {
    expect(before).toHaveLength(4);
    expect(await consentRows()).toEqual(before);
    expect(await columns()).toEqual(columnsBefore);
  });

  it('appends the three kinds after the earlier ones, in the order of the contract', async () => {
    const values = await rows<{ v: string }>(
      `select e.enumlabel as v from pg_enum e join pg_type t on t.oid = e.enumtypid
       where t.typname = 'consent_kind' order by e.enumsortorder`,
    );
    expect(values.map((r) => r.v)).toEqual([...consentKinds]);
    expect(consentKinds.slice(-3)).toEqual([...acknowledgementKinds]);
  });

  it('takes the rows of the previous release and of the new one side by side', async () => {
    for (const kind of ['kullanim_kosullari', 'aydinlatma', 'acik_riza_pazarlama', ...acknowledgementKinds])
      await insert(kind);
    expect(await rows(`select 1 from consents where user_hash = 'h:yeni'`)).toHaveLength(6);
  });

  it('keeps the new rows append only and by hash after the account is gone', async () => {
    await expect(
      pg.query(`update consents set granted = false where kind = 'aydinlatma_okundu'`),
    ).rejects.toThrow(/append only/);
    await expect(pg.query(`delete from consents where kind = 'yas_beyani'`)).rejects.toThrow(/append only/);
    await pg.query('delete from users where id = $1', [userId]);
    expect(await rows(`select user_id from consents where kind = 'yas_beyani'`)).toEqual([{ user_id: null }]);
  });
});
