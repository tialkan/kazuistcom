import { apiError } from '@/server/auth/http';

export const dynamic = 'force-dynamic';

/** What every closed endpoint answers in the release without accounts (server/hesap-kapisi.ts). Nothing opens it. */
export const GET = () => apiError('not_found');
