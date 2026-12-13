import type { APIRoute } from 'astro';
import { rutaInterna } from '../../lib/formato';
import { guardarVerificador } from '../../lib/sesion';

export const POST: APIRoute = async ({ request, locals, cookies, redirect }) => {
  const datos = await request.formData();
  const volver = rutaInterna(String(datos.get('volver') ?? ''), '/');
  const r = await locals.api.pedir<{ url: string; verificador: string }>('POST', '/sesion/github', { volver });
  if (!r.ok) return redirect('/entrar?error=github', 303);
  guardarVerificador(cookies, r.datos.verificador);
  return redirect(r.datos.url, 303);
};
