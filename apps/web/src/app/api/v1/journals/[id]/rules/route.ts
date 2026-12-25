import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { dergiKurallariGet } from '@/app/yazma/_sunucu/uclar.ts';

export const dynamic = 'force-dynamic';

export const GET = modulUcu('yazma', dergiKurallariGet());
