/**
 * Cliente de la API del Workshop. Solo corre en el servidor de la web: el
 * navegador nunca ve los tokens, que viajan en cookies HttpOnly.
 */
import type { AstroCookies } from 'astro';
import { entorno } from './entorno';

export const COOKIE_ACCESO = 'ws-acceso';
export const COOKIE_RENOVAR = 'ws-renovar';
export const COOKIE_VERIFICADOR = 'ws-verificador';

/** La sesión de renovar dura lo que Supabase deje; la cookie, un mes como máximo. */
const DURACION_RENOVAR = 30 * 24 * 60 * 60;

export interface Respuesta<T> {
  ok: boolean;
  estado: number;
  datos: T;
  /** Mensaje para mostrar cuando algo falló. */
  mensaje: string;
}

export interface Sesion {
  acceso: string;
  renovar: string;
  expira_en: number;
}

export interface Yo {
  id: string;
  email: string | null;
  usuario: string | null;
  nombre: string;
  nombre_visible: string;
  bio: string;
  rol: 'usuario' | 'moderador' | 'admin';
  suspendido: boolean;
}

type Cuerpo = Record<string, unknown> | FormData | undefined;

export async function pedir<T = unknown>(metodo: string, ruta: string, cuerpo?: Cuerpo, token?: string | null): Promise<Respuesta<T>> {
  const cabeceras: Record<string, string> = { accept: 'application/json' };
  if (token) cabeceras.authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (cuerpo instanceof FormData) body = cuerpo;
  else if (cuerpo) {
    body = JSON.stringify(cuerpo);
    cabeceras['content-type'] = 'application/json';
  }
  let r: Response;
  try {
    r = await fetch(entorno.apiUrl + ruta, { method: metodo, headers: cabeceras, body, redirect: 'error' });
  } catch (e) {
    console.error('API', metodo, ruta, e);
    return { ok: false, estado: 503, datos: null as T, mensaje: 'El Workshop no está disponible en este momento. Probá en un rato.' };
  }
  const datos = r.status === 204 ? null : await r.json().catch(() => null);
  const mensaje = r.ok ? '' : ((datos as { mensaje?: string } | null)?.mensaje ?? 'Algo falló. Probá de nuevo.');
  return { ok: r.ok, estado: r.status, datos: datos as T, mensaje };
}

export function guardarSesion(cookies: AstroCookies, s: Sesion) {
  const base = { httpOnly: true, sameSite: 'lax' as const, secure: import.meta.env.PROD, path: '/' };
  cookies.set(COOKIE_ACCESO, s.acceso, { ...base, maxAge: Math.max(60, s.expira_en - 30) });
  cookies.set(COOKIE_RENOVAR, s.renovar, { ...base, maxAge: DURACION_RENOVAR });
}

export function borrarSesion(cookies: AstroCookies) {
  cookies.delete(COOKIE_ACCESO, { path: '/' });
  cookies.delete(COOKIE_RENOVAR, { path: '/' });
}

/**
 * La API con la sesión de quien navega. Si el token de acceso venció, lo
 * renueva una vez y repite el pedido.
 */
export function apiDe(cookies: AstroCookies) {
  let acceso = cookies.get(COOKIE_ACCESO)?.value ?? null;

  async function renovar(): Promise<boolean> {
    const renovarToken = cookies.get(COOKIE_RENOVAR)?.value;
    if (!renovarToken) return false;
    const r = await pedir<Sesion>('POST', '/sesion/renovar', { renovar: renovarToken });
    if (!r.ok) {
      if (r.estado === 401 || r.estado === 400) borrarSesion(cookies);
      return false;
    }
    guardarSesion(cookies, r.datos);
    acceso = r.datos.acceso;
    return true;
  }

  return {
    get tieneSesion() {
      return Boolean(acceso || cookies.get(COOKIE_RENOVAR));
    },
    get token() {
      return acceso;
    },
    async pedir<T = unknown>(metodo: string, ruta: string, cuerpo?: Cuerpo): Promise<Respuesta<T>> {
      if (!acceso && cookies.get(COOKIE_RENOVAR)) await renovar();
      const r = await pedir<T>(metodo, ruta, cuerpo, acceso);
      if (r.estado === 401 && acceso && (await renovar())) return pedir<T>(metodo, ruta, cuerpo, acceso);
      if (r.estado === 401 && acceso) {
        acceso = null;
        cookies.delete(COOKIE_ACCESO, { path: '/' });
      }
      return r;
    },
    renovar,
  };
}
export type Api = ReturnType<typeof apiDe>;
