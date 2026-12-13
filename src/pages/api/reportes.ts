import type { APIRoute } from 'astro';
import { rutaInterna } from '../../lib/formato';
import { esUuid, volverCon } from '../../lib/respuestas';

export const POST: APIRoute = async ({ request, locals }) => {
  const datos = await request.formData().catch(() => null);
  const volver = rutaInterna(String(datos?.get('volver') ?? ''), '/') + '#reportar';
  if (!locals.yo) return volverCon('/entrar', 'error', 'Iniciá sesión para reportar.');
  const version = datos?.get('version');
  const r = await locals.api.pedir('POST', '/reportes', {
    publicacion: datos?.get('publicacion'),
    version: esUuid(version) ? version : null,
    motivo: String(datos?.get('motivo') ?? ''),
    detalle: String(datos?.get('detalle') ?? ''),
  });
  if (!r.ok) return volverCon(volver, 'error', r.mensaje);
  return volverCon(volver, 'ok', 'Gracias. Moderación va a revisar el reporte.');
};
