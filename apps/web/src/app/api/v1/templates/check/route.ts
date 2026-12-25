import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { denetimPost } from '@/app/yazma/_sunucu/uclar.ts';

export const dynamic = 'force-dynamic';

export const POST = modulUcu('yazma', denetimPost());
