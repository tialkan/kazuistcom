import { apiError } from '@/server/auth/http.ts';
import { modulGorunur, type Modul } from './yayin.ts';

type Uc<A extends unknown[]> = (...a: A) => Response | Promise<Response>;

/**
 * Puts an API handler behind the module flag of the pages (yayin.ts, ADR-0047): while every module it serves is
 * hidden it answers 404, before the session, the rate limit and the database. The flag is read per request.
 *
 * Not for reading, downloading or deleting what an account already holds: those handlers stay as they are, so hiding
 * a module never takes a right away. uclar.test.ts lists both kinds.
 */
export const modulUcu =
  <A extends unknown[]>(moduller: Modul | readonly Modul[], uc: Uc<A>): Uc<A> =>
  (...a) =>
    [moduller].flat().some((m) => modulGorunur(m)) ? uc(...a) : apiError('not_found');
