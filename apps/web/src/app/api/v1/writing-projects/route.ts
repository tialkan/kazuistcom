import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { projelerGet, projelerPost } from '@/app/yazma/_sunucu/uclar.ts';

export const dynamic = 'force-dynamic';

export const GET = projelerGet();
export const POST = modulUcu(['yazma', 'kalemcik'], projelerPost());
