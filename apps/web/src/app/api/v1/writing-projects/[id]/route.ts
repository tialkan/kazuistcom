import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { projeDelete, projeGet, projePatch } from '@/app/yazma/_sunucu/uclar.ts';

export const dynamic = 'force-dynamic';

export const GET = projeGet();
export const PATCH = modulUcu(['yazma', 'kalemcik'], projePatch());
export const DELETE = projeDelete();
