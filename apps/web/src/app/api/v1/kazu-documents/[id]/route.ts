import { kazuDocumentDelete, kazuDocumentGet, kazuDocumentPut } from '@/server/kazu/handlers.ts';

export const dynamic = 'force-dynamic';

export const GET = kazuDocumentGet;
export const PUT = kazuDocumentPut;
export const DELETE = kazuDocumentDelete;
