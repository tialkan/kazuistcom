/**
 * Next.js instrumentation (node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/
 * instrumentation.md): register() runs once per server instance. The Node.js
 * runtime registers the /api/health probes over the shared pg and Valkey clients; no connection is opened
 * here, the first probe connects. Without accounts (ADR-0049) there is nothing to probe and the gate is installed instead.
 *
 * The port is open a moment before register() is done. A request in that moment meets the second layer of the gate, which
 * can answer 405 or 204 where the gate says 404. No visitor sees it: Traefik sends nothing to a container before its
 * health check has passed.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { hesapAcik, uretimMi } = await import('./app/(kabuk)/_kabuk/yayin.ts');
  if (uretimMi()) {
    const [{ hataKaydiniKur }, { yukseltmeyiKapat }] = await Promise.all([
      import('./server/hata-kaydi.ts'),
      import('./server/yukseltme.ts'),
    ]);
    hataKaydiniKur();
    yukseltmeyiKapat();
  }
  if (!hesapAcik()) {
    const { hesapKapisiniKur } = await import('./server/hesap-kapisi.ts');
    hesapKapisiniKur();
    return;
  }
  const [{ setHealthDeps }, { createHealthDeps }] = await Promise.all([
    import('./server/health.ts'),
    import('./server/deps.ts'),
  ]);
  setHealthDeps(createHealthDeps(process.env));
}
