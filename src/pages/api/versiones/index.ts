/**
 * Crea una versión y devuelve la URL firmada para que el navegador suba el
 * archivo directo al almacenamiento. Pasa el pedido a la API tal cual.
 */
import type { APIRoute } from 'astro';
import { json } from '../../../lib/respuestas';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.yo) return json({ error: 'sin_sesion', mensaje: 'Iniciá sesión para publicar.' }, 401);
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return json({ error: 'formato', mensaje: 'Formato no admitido.' }, 415);
  }
  const cuerpo = await request.json().catch(() => null);
  if (!cuerpo || typeof cuerpo !== 'object') return json({ error: 'formato', mensaje: 'Datos ilegibles.' }, 400);
  const r = await locals.api.pedir('POST', '/versiones', cuerpo as Record<string, unknown>);
  return json(r.datos, r.estado);
};
