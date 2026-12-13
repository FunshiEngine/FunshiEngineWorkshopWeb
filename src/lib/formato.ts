/** Textos y formatos compartidos por las páginas. */

export const TIPOS = {
  mod: { singular: 'Mod', plural: 'Mods' },
  assets: { singular: 'Assets', plural: 'Assets' },
  plantilla: { singular: 'Plantilla', plural: 'Plantillas' },
} as const;
export type Tipo = keyof typeof TIPOS;
export function esTipo(t: string | null | undefined): t is Tipo {
  return t === 'mod' || t === 'assets' || t === 'plantilla';
}

export const ESTADOS_VERSION: Record<string, { texto: string; clase: string }> = {
  subiendo: { texto: 'Esperando el archivo', clase: 'estado-aviso' },
  en_revision: { texto: 'En revisión', clase: 'estado-aviso' },
  aprobada: { texto: 'Aprobada', clase: 'estado-ok' },
  rechazada: { texto: 'Rechazada', clase: 'estado-peligro' },
  retirada: { texto: 'Retirada', clase: '' },
};

export const ESTADOS_PUBLICACION: Record<string, { texto: string; clase: string }> = {
  borrador: { texto: 'Sin publicar', clase: 'estado-aviso' },
  publicada: { texto: 'Publicada', clase: 'estado-ok' },
  oculta: { texto: 'Oculta por moderación', clase: 'estado-peligro' },
  retirada: { texto: 'Retirada', clase: '' },
};

/** Licencias que se ofrecen en el formulario. "propia" pide el texto completo. */
export const LICENCIAS: { clave: string; nombre: string }[] = [
  { clave: 'MIT', nombre: 'MIT' },
  { clave: 'Apache-2.0', nombre: 'Apache 2.0' },
  { clave: 'BSD-3-Clause', nombre: 'BSD de 3 cláusulas' },
  { clave: 'MPL-2.0', nombre: 'Mozilla Public License 2.0' },
  { clave: 'LGPL-3.0-or-later', nombre: 'LGPL 3.0 o posterior' },
  { clave: 'GPL-3.0-or-later', nombre: 'GPL 3.0 o posterior' },
  { clave: 'CC0-1.0', nombre: 'CC0 (dominio público)' },
  { clave: 'CC-BY-4.0', nombre: 'Creative Commons Atribución 4.0' },
  { clave: 'CC-BY-SA-4.0', nombre: 'Creative Commons Atribución-CompartirIgual 4.0' },
  { clave: 'CC-BY-NC-4.0', nombre: 'Creative Commons Atribución-NoComercial 4.0' },
  { clave: 'propia', nombre: 'Licencia propia del creador' },
];
export function nombreLicencia(clave: string): string {
  return LICENCIAS.find((l) => l.clave === clave)?.nombre ?? clave;
}

const fechaCorta = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' });
export function fecha(iso: string | null | undefined): string {
  return iso ? fechaCorta.format(new Date(iso)) : '';
}

const numero = new Intl.NumberFormat('es-AR');
export function cantidad(n: number): string {
  return numero.format(n);
}

export function tamano(bytes: number | null | undefined): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${numero.format(Math.ceil(bytes / 1024))} KB`;
  return `${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 }).format(bytes / (1024 * 1024))} MB`;
}


/** Solo rutas internas: evita que ?volver= mande a otro sitio. */
export function rutaInterna(valor: string | null | undefined, porDefecto = '/'): string {
  if (!valor || !valor.startsWith('/') || valor.startsWith('//') || valor.includes('\\')) return porDefecto;
  try {
    const u = new URL(valor, 'http://x');
    return u.host === 'x' ? u.pathname + u.search : porDefecto;
  } catch {
    return porDefecto;
  }
}



export const MOTIVOS_REPORTE: Record<string, string> = {
  malware: 'Tiene malware o hace algo dañino',
  licencia: 'Usa material ajeno sin permiso',
  contenido: 'Contenido inapropiado',
  estafa: 'Engaño o estafa',
  otro: 'Otro motivo',
};

/** Deja solo letras, números, espacios y guiones (la API limpia igual). */
export function limpiarBusqueda(q: string): string {
  return q
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} -]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}
