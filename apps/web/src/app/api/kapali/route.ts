import { apiError } from '@/server/auth/http';

export const dynamic = 'force-dynamic';

/** What every closed endpoint answers in the release without accounts (server/hesap-kapisi.ts). Nothing opens it. */
const yok = () => apiError('not_found');

export {
  yok as GET,
  yok as HEAD,
  yok as POST,
  yok as PUT,
  yok as PATCH,
  yok as DELETE,
  yok as OPTIONS,
};
