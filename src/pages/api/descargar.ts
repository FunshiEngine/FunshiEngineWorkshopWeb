/** Registra la descarga (y la suma a la biblioteca) y manda a una URL firmada de pocos minutos. */
import type { APIRoute } from 'astro';
import { esUuid } from '../../lib/respuestas';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const datos = await request.formData().catch(() => null);
  const version = datos?.get('version');
  if (!esUuid(version)) return new Response('No encontrado', { status: 404 });
  if (!locals.yo) return redirect('/entrar', 303);
  const r = await locals.api.pedir<{ url: string }>('POST', '/descargas', { version });
  if (!r.ok) return new Response(r.mensaje, { status: r.estado === 429 ? 429 : 404 });
  return redirect(r.datos.url, 303);
};
