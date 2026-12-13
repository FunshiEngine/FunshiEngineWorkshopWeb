/** Después de subir: la API revisa el archivo y lo publica o lo manda a revisión. */
import type { APIRoute } from 'astro';
import { esUuid, json } from '../../../../lib/respuestas';

export const POST: APIRoute = async ({ params, locals }) => {
  if (!locals.yo) return json({ error: 'sin_sesion', mensaje: 'Iniciá sesión.' }, 401);
  if (!esUuid(params.id)) return json({ error: 'no_encontrado', mensaje: 'Versión desconocida.' }, 404);
  const r = await locals.api.pedir('POST', `/versiones/${params.id}/finalizar`);
  return json(r.datos, r.estado);
};
