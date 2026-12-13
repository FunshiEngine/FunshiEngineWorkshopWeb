/** Acciones de moderación. La API y la base vuelven a comprobar que quien llama modera. */
import type { APIRoute } from 'astro';
import { volverCon } from '../../../lib/respuestas';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!['moderador', 'admin'].includes(locals.yo?.rol ?? '')) return new Response('No encontrado', { status: 404 });
  const datos = await request.formData().catch(() => null);
  const pestana = String(datos?.get('pestana') ?? '');
  const volver = `/moderacion${['reportes', 'registro'].includes(pestana) ? `?ver=${pestana}` : ''}`;
  const r = await locals.api.pedir('POST', '/moderacion', {
    accion: String(datos?.get('accion') ?? ''),
    id: datos?.get('id'),
    nota: String(datos?.get('nota') ?? ''),
    confirmo: datos?.get('confirmo') === 'si',
  });
  if (!r.ok) return volverCon(volver, 'error', r.mensaje);
  return volverCon(volver, 'ok', 'Listo.');
};
