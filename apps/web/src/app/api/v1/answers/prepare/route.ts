import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { preparePost } from '@/app/ara/_sunucu/ozet';

export const dynamic = 'force-dynamic';

export const POST = modulUcu('ara', preparePost);
