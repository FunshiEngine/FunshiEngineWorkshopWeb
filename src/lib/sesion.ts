/**
 * El verificador PKCE del inicio de sesión: la API lo arma, la web lo guarda
 * diez minutos en una cookie HttpOnly y lo manda de vuelta con el código. Así
 * el enlace del correo solo sirve en el navegador que lo pidió.
 */
import type { AstroCookies } from 'astro';
import { COOKIE_VERIFICADOR } from './api';

const OPCIONES = { httpOnly: true, sameSite: 'lax' as const, path: '/auth' };

export function guardarVerificador(cookies: AstroCookies, verificador: string) {
  cookies.set(COOKIE_VERIFICADOR, verificador, { ...OPCIONES, secure: import.meta.env.PROD, maxAge: 10 * 60 });
}

export function tomarVerificador(cookies: AstroCookies): string | null {
  const v = cookies.get(COOKIE_VERIFICADOR)?.value ?? null;
  if (v) cookies.delete(COOKIE_VERIFICADOR, { path: '/auth' });
  return v;
}
