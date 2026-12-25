import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { libraryGet, libraryPost } from '@/app/kaydettiklerim/_sunucu/kutuphane';

export const dynamic = 'force-dynamic';

export const GET = libraryGet;
export const POST = modulUcu('kaydettiklerim', libraryPost);
