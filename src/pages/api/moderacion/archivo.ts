/** Descarga para revisar una versión. No cuenta como descarga ni la suma a la biblioteca. */
import type { APIRoute } from 'astro';
import { esUuid } from '../../../lib/respuestas';

export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (!['moderador', 'admin'].includes(locals.yo?.rol ?? '')) return new Response('No encontrado', { status: 404 });
  const datos = await request.formData().catch(() => null);
  const version = datos?.get('version');
  if (!esUuid(version)) return new Response('No encontrado', { status: 404 });
  const r = await locals.api.pedir<{ url: string }>('POST', `/moderacion/archivo/${version}`);
  if (!r.ok) return new Response('No encontrado', { status: 404 });
  return redirect(r.datos.url, 303);
};
