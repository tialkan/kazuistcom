import tr from '@kazuist/i18n/tr/hesap.json' with { type: 'json' };
import { passkeyClient } from '@better-auth/passkey/client';
import { createAuthClient } from 'better-auth/client';
import { rememberHeader } from '@/server/auth/remember-header';

/**
 * Better Auth browser client, used only for the WebAuthn ceremonies (navigator.credentials). Every other
 * account call is a plain same origin fetch (istek.ts). Created lazily in the browser so server rendering
 * never builds it.
 */
function yeniIstemci() {
  return createAuthClient({
    baseURL: window.location.origin,
    basePath: '/api/auth',
    plugins: [passkeyClient()],
  });
}

/** The choice for the sign in paths whose body has no field for it (server/auth/remember-me.ts). */
export const hatirlaBasligi = (hatirla: boolean): Record<string, string> => ({
  [rememberHeader]: hatirla ? '1' : '0',
});

let istemci: ReturnType<typeof yeniIstemci> | undefined;
const al = () => (istemci ??= yeniIstemci());

export const passkeyDestekleniyor = () =>
  typeof window !== 'undefined' && typeof window.PublicKeyCredential === 'function';

/** Sign in with a passkey: null when a session was opened, else the text to show. `hatirla` is "Beni hatırla". */
export async function passkeyIleGiris(hatirla: boolean): Promise<string | null> {
  const r = await al().signIn.passkey({ fetchOptions: { headers: hatirlaBasligi(hatirla) } });
  if (!r?.error) return null;
  const e = r.error as { code?: string; message?: string };
  return e.code === 'hesap_kapali' && e.message ? e.message : tr.form.passkeyHata;
}

/** Register a passkey for the signed in user: null on success, else the text to show. */
export async function passkeyEkle(ad?: string): Promise<string | null> {
  const r = await al().passkey.addPasskey(ad ? { name: ad } : undefined);
  if (!r?.error) return null;
  // Better Auth's own messages are English; only the staff factor rule carries our text (server/auth/step-up.ts).
  const e = r.error as { code?: string; message?: string };
  return e.code === 'personel_onayi' && e.message ? e.message : tr.sayfa.guvenlik.passkey.hata;
}
