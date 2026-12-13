import type { APIRoute } from 'astro';
import { esUuid, volverCon } from '../../../lib/respuestas';

export const POST: APIRoute = async ({ request, locals }) => {
  const datos = await request.formData().catch(() => null);
  const id = datos?.get('id');
  const publicacion = datos?.get('publicacion');
  if (!locals.yo || !esUuid(id) || !esUuid(publicacion)) return new Response('No encontrado', { status: 404 });
  const volver = `/publicar/${publicacion}#capturas`;
  const r = await locals.api.pedir('DELETE', `/capturas/${id}`);
  if (!r.ok) return volverCon(volver, 'error', r.mensaje);
  return volverCon(volver, 'ok', 'Captura quitada.');
};
