import { apiError } from '@/server/auth/http.ts';
import { hesapAcik, modulGorunur, type Modul } from './yayin.ts';

type Uc<A extends unknown[]> = (...a: A) => Response | Promise<Response>;

/**
 * Puts an API handler behind the module flag of the pages (yayin.ts, ADR-0047): while every module it serves is
 * hidden, or there are no accounts and so no database (ADR-0049), it answers 404, before the session, the rate limit and the database. The flag is read per request.
 *
 * Not for reading, downloading or deleting what an account already holds: those handlers stay as they are, so hiding
 * a module never takes a right away. uclar.test.ts lists both kinds.
 */
export const modulUcu =
  <A extends unknown[]>(moduller: Modul | readonly Modul[], uc: Uc<A>): Uc<A> =>
  (...a) =>
    hesapAcik() && [moduller].flat().some((m) => modulGorunur(m)) ? uc(...a) : apiError('not_found');
