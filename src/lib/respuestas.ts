export function json(datos: unknown, estado = 200): Response {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function esUuid(v: unknown): v is string {
  return typeof v === 'string' && UUID.test(v);
}

export type Aviso = { clave: 'ok' | 'error'; mensaje: string };
const COOKIE_AVISO = 'workshop-aviso';

/**
 * Vuelve a la página del formulario con un mensaje. El mensaje viaja en una
 * cookie de un minuto y no en la dirección: así nadie puede armar un enlace
 * que muestre un texto suyo dentro del sitio. El destino siempre queda en
 * este mismo sitio.
 */
export function volverCon(destino: string, clave: Aviso['clave'], mensaje: string): Response {
  const u = new URL(destino, 'http://x');
  const ruta = '/' + u.pathname.replace(/^\/+/, '');
  const valor = encodeURIComponent(JSON.stringify({ clave, mensaje: mensaje.slice(0, 300) }));
  const segura = import.meta.env.PROD ? '; Secure' : '';
  return new Response(null, {
    status: 303,
    headers: {
      location: ruta + u.search + u.hash,
      'set-cookie': `${COOKIE_AVISO}=${valor}; Path=/; Max-Age=60; HttpOnly; SameSite=Lax${segura}`,
    },
  });
}

/** Lee el mensaje que dejó volverCon y lo borra para que se muestre una sola vez. */
export function tomarAviso(cookies: { get(n: string): { value: string } | undefined; delete(n: string, o?: { path?: string }): void }): Aviso | null {
  const crudo = cookies.get(COOKIE_AVISO)?.value;
  if (!crudo) return null;
  cookies.delete(COOKIE_AVISO, { path: '/' });
  try {
    const a = JSON.parse(decodeURIComponent(crudo)) as Partial<Aviso>;
    if ((a.clave === 'ok' || a.clave === 'error') && typeof a.mensaje === 'string') return { clave: a.clave, mensaje: a.mensaje.slice(0, 300) };
  } catch {
    /* una cookie rota no muestra nada */
  }
  return null;
}
