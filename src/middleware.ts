import { defineMiddleware } from 'astro:middleware';
import { apiDe, type Yo } from './lib/api';

/** Rutas que piden sesión iniciada. */
const CON_SESION = ['/cuenta', '/publicar', '/biblioteca', '/moderacion'];

export const onRequest = defineMiddleware(async (ctx, next) => {
  const api = apiDe(ctx.cookies);
  ctx.locals.api = api;
  ctx.locals.yo = null;

  // La API valida el token con el servidor de Auth; no se confía en la cookie sola.
  if (api.tieneSesion) {
    const r = await api.pedir<Yo>('GET', '/yo');
    if (r.ok) ctx.locals.yo = r.datos;
  }
  const yo = ctx.locals.yo;

  const ruta = ctx.url.pathname;
  const pideSesion = CON_SESION.some((r) => ruta === r || ruta.startsWith(r + '/'));
  if (pideSesion && !yo) {
    return ctx.redirect(`/entrar?volver=${encodeURIComponent(ruta + ctx.url.search)}`);
  }
  // Quien todavía no eligió nombre de usuario lo elige antes de publicar.
  if (yo && !yo.usuario && ruta.startsWith('/publicar')) {
    return ctx.redirect('/cuenta/bienvenida?volver=' + encodeURIComponent(ruta));
  }
  if (ruta.startsWith('/moderacion') && !['moderador', 'admin'].includes(yo?.rol ?? '')) {
    return new Response('No encontrado', { status: 404 });
  }

  const respuesta = await next();
  const h = respuesta.headers;
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  if (import.meta.env.PROD) h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  // Las páginas con sesión no se guardan en cachés compartidas.
  if (yo) h.set('Cache-Control', 'private, no-store');
  return respuesta;
});
