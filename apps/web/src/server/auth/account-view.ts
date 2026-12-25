import { privacyNoticeKinds } from '@kazuist/contracts';
import { and, asc, eq, isNotNull } from 'drizzle-orm';
import { hukukiMetinSurumu } from '@/app/(kabuk)/_hukuki/yukle';
import { listConsents } from './account.ts';
import type { AuthContext } from './context.ts';
import { schema } from './db.ts';
import { adminAllowed, type Principal } from './guard.ts';
import { hasAnyRole } from './roles.ts';
import { hasPasskeySession, hasSecondStep, hasTotpEnabled } from './step-up.ts';

/** Read models for the server rendered account pages (/hesap/**). Writes always go through the API. */

/** Versions of the legal texts the account screens show; they are written to consents.version. */
export interface TextVersions {
  /** Terms of use: accepted with a box, together with the statement of being 18 or older. */
  kosullar: string;
  /** Privacy notice: shown, never accepted (ADR-0044). */
  aydinlatma: string;
}

function textVersion(slug: string): string {
  const version = hukukiMetinSurumu(slug);
  if (!version) throw new Error(`legal text ${slug} not found`);
  return version;
}

/** Current versions from content/hukuki; a missing text is a deployment error and throws. */
export const currentTextVersions = (): TextVersions => ({
  kosullar: textVersion('kosullar'),
  aydinlatma: textVersion('aydinlatma'),
});

/** A text the reader has not dealt with yet. */
export interface PendingText {
  version: string;
  /**
   * An older version was accepted (terms) or given (notice) before, so the text changed. False for accounts opened by
   * e-mail code, Google or Apple, which meet the text for the first time, and after a withdrawal.
   */
  changed: boolean;
}

/**
 * What the reminder on /hesap shows (ADR-0044). Terms: until the latest row is a grant of the current version. Notice:
 * until any row of the current version says it was given; `granted` means nothing on those kinds. A missing
 * `yas_beyani` alone asks nothing: older accounts state it the next time they accept the terms.
 */
export async function pendingTexts(
  ctx: AuthContext,
  userId: string,
  current: TextVersions = currentTextVersions(),
): Promise<{ terms: PendingText | null; notice: PendingText | null }> {
  const rows = await listConsents(ctx, userId);
  const terms = rows.filter((c) => c.kind === 'kullanim_kosullari').at(-1);
  const notices = rows.filter((c) => (privacyNoticeKinds as readonly string[]).includes(c.kind));
  return {
    terms:
      terms?.granted && terms.version === current.kosullar
        ? null
        : { version: current.kosullar, changed: terms?.granted ?? false },
    notice: notices.some((c) => c.version === current.aydinlatma)
      ? null
      : { version: current.aydinlatma, changed: notices.length > 0 },
  };
}

export interface SecurityStatus {
  /** A credential account exists, so enabling TOTP asks for the password. */
  hasPassword: boolean;
  totpEnabled: boolean;
  /** editor or yonetici: the admin step up section is shown. */
  staff: boolean;
  passkeySession: boolean;
  secondStep: boolean;
}

export async function securityStatus(ctx: AuthContext, p: Principal): Promise<SecurityStatus> {
  const [credential] = await ctx.db
    .select({ id: schema.accounts.id })
    .from(schema.accounts)
    .where(
      and(
        eq(schema.accounts.userId, p.userId),
        eq(schema.accounts.providerId, 'credential'),
        isNotNull(schema.accounts.password),
      ),
    )
    .limit(1);
  const staff = hasAnyRole(p.roles, ['editor', 'yonetici']);
  return {
    hasPassword: !!credential,
    totpEnabled: await hasTotpEnabled(ctx.db, p.userId),
    staff,
    passkeySession: staff ? await hasPasskeySession(ctx.db, p.sessionId, p.userId) : false,
    secondStep: staff ? await hasSecondStep(ctx.db, p.sessionId, p.userId, ctx.now()) : false,
  };
}

/** Passkeys of the caller for /hesap/guvenlik; never the public key or counter. */
export async function listOwnPasskeys(ctx: AuthContext, userId: string) {
  const rows = await ctx.db
    .select({ id: schema.passkeys.id, name: schema.passkeys.name, createdAt: schema.passkeys.createdAt })
    .from(schema.passkeys)
    .where(eq(schema.passkeys.userId, userId))
    .orderBy(asc(schema.passkeys.createdAt));
  return rows.map((r) => ({
    id: r.id,
    name: r.name ?? null,
    createdAt: (r.createdAt ?? new Date(0)).toISOString(),
  }));
}

export interface MarketingConsent {
  /** Version of content/hukuki/tr/acik-riza.md the box shows; a new grant or withdrawal records it. */
  version: string;
  /** The latest acik_riza_pazarlama row is a grant (any version: a withdrawal is always a new row). */
  granted: boolean;
}

/** Version of the open consent texts the campaign box shows (sign up form and /hesap/bildirimler). */
export const marketingTextVersion = () => textVersion('acik-riza');

/** Commercial message consent for /hesap/bildirimler (plan 10.8, 6563; separate from notification types). */
export async function marketingConsent(ctx: AuthContext, userId: string): Promise<MarketingConsent> {
  const version = marketingTextVersion();
  const rows = (await listConsents(ctx, userId)).filter((c) => c.kind === 'acik_riza_pazarlama');
  return { version, granted: rows.at(-1)?.granted ?? false };
}

/** True when the caller may open admin screens now (staff role, passkey session, TOTP step this session). */
export async function staffReady(
  ctx: AuthContext,
  p: Principal,
): Promise<{ staff: boolean; ready: boolean }> {
  const staff = hasAnyRole(p.roles, ['editor', 'yonetici']);
  return { staff, ready: staff && (await adminAllowed(ctx, p, ['editor', 'yonetici'])) };
}
