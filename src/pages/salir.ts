import type { APIRoute } from 'astro';
import { borrarSesion } from '../lib/api';

export const POST: APIRoute = async ({ locals, cookies, redirect }) => {
  if (locals.api.token) await locals.api.pedir('POST', '/sesion/salir');
  borrarSesion(cookies);
  return redirect('/', 303);
};
