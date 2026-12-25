import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { ayarlarGet, ayarlarPut } from '@/app/yazma/_sunucu/uclar.ts';

export const dynamic = 'force-dynamic';

export const GET = ayarlarGet();
export const PUT = modulUcu(['yazma', 'kalemcik'], ayarlarPut());
