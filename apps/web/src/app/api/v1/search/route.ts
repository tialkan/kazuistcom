import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { searchGet } from '@/app/ara/_sunucu/arama';

export const dynamic = 'force-dynamic';

export const GET = modulUcu('ara', searchGet);
