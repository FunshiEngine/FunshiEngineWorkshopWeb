/** Sube una captura. La API la reprocesa a WebP sin metadatos antes de guardarla. */
import type { APIRoute } from 'astro';
import { esUuid, volverCon } from '../../../lib/respuestas';

const MAX_BYTES = 10 * 1024 * 1024;

export const POST: APIRoute = async ({ request, locals }) => {
  const datos = await request.formData().catch(() => null);
  const publicacion = datos?.get('publicacion');
  if (!locals.yo || !esUuid(publicacion)) return new Response('No encontrado', { status: 404 });
  const volver = `/publicar/${publicacion}#capturas`;
  const imagen = datos?.get('imagen');
  if (!(imagen instanceof File) || imagen.size === 0) return volverCon(volver, 'error', 'Elegí una imagen.');
  if (imagen.size > MAX_BYTES) return volverCon(volver, 'error', 'La imagen pesa más de 10 MB.');
  const envio = new FormData();
  envio.set('publicacion', publicacion);
  envio.set('imagen', imagen);
  const r = await locals.api.pedir('POST', '/capturas', envio);
  if (!r.ok) return volverCon(volver, 'error', r.mensaje);
  return volverCon(volver, 'ok', 'Captura agregada.');
};
