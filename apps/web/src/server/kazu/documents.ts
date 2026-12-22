import { KAZU_MAX_DRAFTS } from '@kazuist/contracts';
import type {
  KazuDocument,
  KazuDocumentCreateInput,
  KazuDocumentMeta,
  KazuDocumentUpdateInput,
} from '@kazuist/contracts';
import { and, desc, eq, sql } from 'drizzle-orm';
import { schema, type Db } from '@/server/auth/db.ts';

/**
 * Store of the /kazu documents (ADR-0042). Every statement is scoped to the owner, so another user's id answers like
 * a missing one. Nothing here logs or throws a title or a body.
 */
const T = schema.kazuDocuments;
const metaColumns = {
  id: T.id,
  kind: T.kind,
  title: T.title,
  version: T.version,
  createdAt: T.createdAt,
  updatedAt: T.updatedAt,
};
type MetaRow = Pick<typeof T.$inferSelect, keyof typeof metaColumns>;

const toMeta = (r: MetaRow): KazuDocumentMeta => ({
  ...r,
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});
const owned = (userId: string, id: string) => and(eq(T.id, id), eq(T.userId, userId));

/**
 * What PostgreSQL text and jsonb cannot hold, both possible in text pasted from a PDF: U+0000 is dropped, a surrogate
 * without its pair becomes U+FFFD. Refusing them instead would stop every later save of the draft because of a
 * character the writer cannot see. JSON.stringify writes exactly these as escapes; the first alternative skips
 * escaped backslashes, so the characters `\u0000` typed as text stay.
 */
export const storableJson = (value: unknown): string =>
  JSON.stringify(value).replace(/\\\\|\\u0000|\\ud[89a-f][0-9a-f]{2}/g, (m) =>
    m === '\\\\' ? m : m === '\\u0000' ? '' : '\ufffd',
  );
const storableText = (value: string) => JSON.parse(storableJson(value)) as string;

export interface StoredBody {
  title: string;
  /** storableJson(body), made by the caller because the size limit is on this text. */
  json: string;
}
const content = (b: StoredBody) => ({ title: storableText(b.title), body: sql`${b.json}::jsonb` });

export async function listDocuments(db: Db, userId: string): Promise<KazuDocumentMeta[]> {
  const rows = await db
    .select(metaColumns)
    .from(T)
    .where(eq(T.userId, userId))
    .orderBy(desc(T.updatedAt), desc(T.id));
  return rows.map(toMeta);
}

export async function getDocument(db: Db, userId: string, id: string): Promise<KazuDocument | null> {
  const [r] = await db
    .select({ ...metaColumns, body: T.body })
    .from(T)
    .where(owned(userId, id));
  // The body was checked against the schema of its kind when it was written.
  return r ? ({ ...toMeta(r), body: r.body } as KazuDocument) : null;
}

/**
 * Every document for the data export, one at a time and with the body left as JSON text: twenty full bodies parsed at
 * once took more memory than the web container has.
 */
export async function* documentsAsText(db: Db, userId: string) {
  for (const { id } of await listDocuments(db, userId)) {
    const [r] = await db
      .select({ ...metaColumns, body: sql<string>`${T.body}::text` })
      .from(T)
      .where(owned(userId, id));
    if (!r) continue;
    const { body, ...row } = r;
    yield { meta: toMeta(row), body };
  }
}

/** Null when the account is full: KAZU_MAX_DRAFTS drafts, or one road map (partial unique index). */
export async function createDocument(
  db: Db,
  userId: string,
  kind: KazuDocumentCreateInput['kind'],
  body: StoredBody,
  now: Date,
): Promise<KazuDocumentMeta | null> {
  return db.transaction(async (tx) => {
    if (kind === 'taslak') {
      // Creates of one user run one after the other, so two at once cannot both take the last place.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`kazu:${userId}`}, 0))`);
      if ((await tx.$count(T, and(eq(T.userId, userId), eq(T.kind, kind)))) >= KAZU_MAX_DRAFTS) return null;
    }
    const [r] = await tx
      .insert(T)
      .values({ userId, kind, ...content(body), createdAt: now, updatedAt: now })
      .onConflictDoNothing()
      .returning(metaColumns);
    return r ? toMeta(r) : null;
  });
}

/**
 * One conditional UPDATE: of two updates based on the same version the second waits for the row, finds the version
 * changed and writes nothing; it gets the version it lost to. Null when the user has no such document, 'wrong_kind'
 * when the document is of the other kind.
 */
export async function updateDocument(
  db: Db,
  userId: string,
  id: string,
  input: Pick<KazuDocumentUpdateInput, 'kind' | 'baseVersion'>,
  body: StoredBody,
  now: Date,
): Promise<KazuDocumentMeta | { currentVersion: number } | 'wrong_kind' | null> {
  const [r] = await db
    .update(T)
    .set({ ...content(body), version: sql`${T.version} + 1`, updatedAt: now })
    .where(and(owned(userId, id), eq(T.kind, input.kind), eq(T.version, input.baseVersion)))
    .returning(metaColumns);
  if (r) return toMeta(r);
  const [current] = await db.select({ kind: T.kind, version: T.version }).from(T).where(owned(userId, id));
  if (!current) return null;
  return current.kind === input.kind ? { currentVersion: current.version } : 'wrong_kind';
}

export async function deleteDocument(db: Db, userId: string, id: string): Promise<boolean> {
  return (await db.delete(T).where(owned(userId, id)).returning({ id: T.id })).length > 0;
}
