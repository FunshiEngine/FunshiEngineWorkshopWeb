import type { APIRoute } from 'astro';
import { guardarSesion, pedir, type Sesion, type Yo } from '../../lib/api';
import { rutaInterna } from '../../lib/formato';
import { tomarVerificador } from '../../lib/sesion';

/** Vuelta del correo o de GitHub: la API cambia el código por una sesión. */
export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const volver = rutaInterna(url.searchParams.get('volver'), '/');
  const codigo = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const tipo = url.searchParams.get('type');
  const verificador = tomarVerificador(cookies);

  let r: Awaited<ReturnType<typeof pedir<Sesion>>> | null = null;
  if (codigo && verificador) r = await pedir<Sesion>('POST', '/sesion/codigo', { codigo, verificador });
  else if (tokenHash && tipo) r = await pedir<Sesion>('POST', '/sesion/codigo', { token_hash: tokenHash, tipo });
  if (!r?.ok) {
    const desdeGithub = url.searchParams.has('error_description') || url.searchParams.has('provider');
    return redirect(`/entrar?error=${desdeGithub ? 'github' : 'enlace'}&volver=${encodeURIComponent(volver)}`, 303);
  }
  guardarSesion(cookies, r.datos);

  // Cuentas nuevas eligen nombre de usuario antes de seguir.
  const yo = await pedir<Yo>('GET', '/yo', undefined, r.datos.acceso);
  if (yo.ok && !yo.datos.usuario) return redirect(`/cuenta/bienvenida?volver=${encodeURIComponent(volver)}`, 303);
  return redirect(volver, 303);
};
