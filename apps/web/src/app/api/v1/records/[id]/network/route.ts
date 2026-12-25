import { modulUcu } from '@/app/(kabuk)/_kabuk/modul-ucu.ts';
import { recordNetworkGet } from '@/app/atif-agi/_sunucu/api';

export const dynamic = 'force-dynamic';

export const GET = modulUcu('atif-agi', recordNetworkGet);
