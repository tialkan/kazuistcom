/**
 * Campaign consent (`acik_riza_pazarlama` and the `kampanya` preference) is off at launch. The consent sentence says it
 * is recorded in İYS, and nothing writes there yet (apps/worker-node/src/main.ts, `iysUnavailable`), so nobody is asked.
 * Open it (KAZUIST_KAMPANYA_IZNI=1) only when the İYS connection works and consent is taken from a verified address.
 *
 * Off in every environment, local ones too, unless the variable is exactly 1. While it is off, giving consent is
 * refused by the pages and by the server; withdrawing it always works.
 */
export const kampanyaIzniAcik = (env: Record<string, string | undefined> = process.env): boolean =>
  env.KAZUIST_KAMPANYA_IZNI === '1';
