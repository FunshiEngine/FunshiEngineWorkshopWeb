/**
 * Variables de entorno de la web. Se leen al usarse (no al importar) para que
 * un valor que falta dé un error claro en la petición que lo necesita.
 */
function leer(nombre: string): string {
  const valor = process.env[nombre] ?? (import.meta.env as Record<string, string | undefined>)[nombre];
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre}; mirá .env.ejemplo`);
  return valor;
}

export const entorno = {
  /** Dirección de la API del Workshop, terminada en /api/v1. */
  get apiUrl() {
    return leer('API_URL').replace(/\/+$/, '');
  },
};
