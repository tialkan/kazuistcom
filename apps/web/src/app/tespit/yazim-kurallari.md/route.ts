import { modulGorunur } from '../../(kabuk)/_kabuk/yayin.ts';
import { kuralSeti } from '../_veri/kurallar.ts';

/** Per request: a layout does not guard a route handler, so whether the module is shown is asked here. */
export const dynamic = 'force-dynamic';

/** The whole prompt as a Markdown download. The file name is plain ASCII. */
export function GET() {
  if (!modulGorunur('tespit')) return new Response(null, { status: 404 });
  return new Response(kuralSeti.istem, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="kazuist-yazim-kurallari.md"',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
