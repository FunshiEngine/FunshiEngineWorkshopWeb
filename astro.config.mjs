// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

/**
 * Origen de una URL de entorno, o null si no está definida.
 * @param {string} nombre
 */
function origen(nombre) {
  const valor = process.env[nombre];
  if (!valor) return null;
  try {
    return new URL(valor).origin;
  } catch {
    throw new Error(`${nombre} no es una URL válida`);
  }
}

// Las capturas salen del bucket público y los archivos se suben directo al
// almacenamiento con la URL firmada que da la API.
const medios = origen('MEDIOS_URL');
const almacen = origen('ALMACEN_URL_PUBLICA');
// Entrar con GitHub pasa por el servicio de cuentas antes de ir a GitHub.
const auth = origen('AUTH_URL');

/**
 * Web del Workshop de FunshiEngine.
 *
 * Se sirve con un servidor Node propio (no GitHub Pages): guarda la sesión en
 * cookies HttpOnly y le pide todo a la API del Workshop (API_URL). El
 * adaptador se puede cambiar cuando se elija dónde se aloja.
 */
export default defineConfig({
  site: process.env.SITIO_URL ?? 'http://localhost:4321',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  security: {
    // Astro rechaza formularios que llegan desde otro origen.
    checkOrigin: true,
    // Astro agrega los hashes de sus propios scripts y estilos.
    csp: {
      directives: [
        "default-src 'self'",
        medios ? `img-src 'self' data: ${medios}` : "img-src 'self' data:",
        almacen ? `connect-src 'self' ${almacen}` : "connect-src 'self'",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        auth ? `form-action 'self' https://github.com ${auth}` : "form-action 'self' https://github.com",
        "frame-ancestors 'none'",
      ],
    },
  },
  devToolbar: {
    enabled: false,
  },
  server: {
    host: process.env.HOST ?? 'localhost',
  },
});
