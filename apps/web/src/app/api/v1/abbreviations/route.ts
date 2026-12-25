import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { kisaltmalarPost } from '@/app/yazma/_sunucu/uclar.ts';

export const dynamic = 'force-dynamic';

export const POST = modulUcu('yazma', kisaltmalarPost());
