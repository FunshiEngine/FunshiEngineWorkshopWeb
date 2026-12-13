// Recorrido de punta a punta: la web en http://localhost:4321 contra la API
// local (en FunshiEngineWorkshopAPI: bash desarrollo/iniciar.sh y npm run dev).
// Usa el correo de prueba y la base de ese entorno. Crea cuentas de prueba, publica,
// modera, descarga y reporta, y guarda el HTML de cada pantalla en
// desarrollo/datos/pantallas/ para revisarlas.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { strToU8, zipSync } from 'fflate';

const SITIO = process.env.SITIO ?? 'http://localhost:4321';
const CORREO = 'http://localhost:8025';
const PANTALLAS = new URL('./datos/pantallas/', import.meta.url);
mkdirSync(PANTALLAS, { recursive: true });
const sufijo = Date.now().toString(36).slice(-5);

/** Mensaje que una acción deja en la dirección a la que vuelve. */
function aviso(r) {
  const c = r.headers.getSetCookie().find((x) => x.startsWith('workshop-aviso='));
  if (!c) return '';
  return JSON.parse(decodeURIComponent(c.split(';')[0].slice('workshop-aviso='.length))).mensaje;
}

function salioBien(r) {
  const c = r.headers.getSetCookie().find((x) => x.startsWith('workshop-aviso='));
  return !!c && JSON.parse(decodeURIComponent(c.split(';')[0].slice('workshop-aviso='.length))).clave === 'ok';
}

function afirmar(cond, que) {
  if (!cond) throw new Error(`FALLA: ${que}`);
  console.log(`  ok  ${que}`);
}

class Navegante {
  constructor(nombre) {
    this.nombre = nombre;
    this.cookies = new Map();
  }
  guardarCookies(r) {
    for (const c of r.headers.getSetCookie()) {
      const [par] = c.split(';');
      const i = par.indexOf('=');
      const k = par.slice(0, i);
      const v = par.slice(i + 1);
      if (/max-age=0/i.test(c) || v === '') this.cookies.delete(k);
      else this.cookies.set(k, v);
    }
  }
  async pedir(ruta, { metodo = 'GET', cuerpo, tipo, seguir = false } = {}) {
    const url = ruta.startsWith('http') ? ruta : SITIO + ruta;
    const headers = { cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ') };
    if (metodo !== 'GET') headers.origin = SITIO;
    if (tipo) headers['content-type'] = tipo;
    let r = await fetch(url, { method: metodo, body: cuerpo, headers, redirect: 'manual' });
    this.guardarCookies(r);
    while (seguir && r.status >= 300 && r.status < 400) {
      const destino = new URL(r.headers.get('location'), url).toString();
      r = await this.pedir(destino);
    }
    return r;
  }
  form(ruta, datos) {
    return this.pedir(ruta, { metodo: 'POST', cuerpo: new URLSearchParams(datos), tipo: 'application/x-www-form-urlencoded' });
  }
  async pantalla(ruta, archivo) {
    const r = await this.pedir(ruta);
    const html = await r.text();
    writeFileSync(new URL(archivo, PANTALLAS), html);
    return { r, html };
  }
}

async function enlaceDelCorreo(email) {
  for (let i = 0; i < 30; i++) {
    const lista = await (await fetch(`${CORREO}/api/v1/search?query=${encodeURIComponent('to:' + email)}`)).json();
    const m = lista.messages?.[0];
    if (m) {
      const msg = await (await fetch(`${CORREO}/api/v1/message/${m.ID}`)).json();
      const enlace = msg.Text.match(/https?:\/\/\S+verify\S+/)?.[0];
      if (enlace) return enlace.replace(/&amp;/g, '&');
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('No llegó el correo a ' + email);
}

async function entrar(nav, email, usuario) {
  const r1 = await nav.form('/entrar?volver=%2Fcuenta', { email });
  const html = await r1.text();
  afirmar(html.includes('Te mandamos un enlace'), `${nav.nombre}: pide el enlace`);
  const enlace = await enlaceDelCorreo(email);
  const r2 = await fetch(enlace, { redirect: 'manual' });
  const vuelta = r2.headers.get('location');
  afirmar(vuelta?.startsWith(SITIO + '/auth/confirmar'), `${nav.nombre}: el enlace vuelve al sitio`);
  const r3 = await nav.pedir(vuelta);
  afirmar(r3.headers.get('location')?.startsWith('/cuenta/bienvenida'), `${nav.nombre}: cuenta nueva elige nombre`);
  const r4 = await nav.form('/cuenta/bienvenida?volver=%2Fcuenta', { usuario, nombre: usuario[0].toUpperCase() + usuario.slice(1), reglas: 'si' });
  afirmar(r4.status === 303 && r4.headers.get('location') === '/cuenta', `${nav.nombre}: eligió el nombre ${usuario}`);
}

async function crearPublicacion(nav, datos) {
  const r = await nav.form('/publicar', datos);
  const destino = r.headers.get('location') ?? '';
  afirmar(r.status === 303 && destino.startsWith('/publicar/'), `${nav.nombre}: crea "${datos.titulo}"`);
  return destino.split('/').pop();
}

async function subirVersion(nav, publicacion, version, archivo, nombre, extra = {}) {
  const r1 = await nav.pedir('/api/versiones', {
    metodo: 'POST',
    tipo: 'application/json',
    cuerpo: JSON.stringify({ publicacion, version, licencia: 'MIT', notas: '', archivo_nombre: nombre, tamano: archivo.length, ...extra }),
  });
  const c1 = await r1.json();
  if (!r1.ok) return { error: c1.mensaje };
  const put = await fetch(c1.url_subida, { method: 'PUT', body: archivo, headers: { origin: SITIO } });
  afirmar(put.ok, `${nav.nombre}: sube ${nombre} directo al almacenamiento`);
  const r2 = await nav.pedir(`/api/versiones/${c1.id}/finalizar`, { metodo: 'POST' });
  const c2 = await r2.json();
  return r2.ok ? { id: c1.id, ...c2 } : { id: c1.id, error: c2.mensaje };
}

async function captura(nav, publicacion, color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color[0]}"/><stop offset="1" stop-color="${color[1]}"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#g)"/>
    <circle cx="1200" cy="260" r="120" fill="#ffffff" opacity="0.25"/>
    <path d="M0 700 L300 520 L560 640 L860 460 L1200 620 L1600 480 L1600 900 L0 900 Z" fill="#000" opacity="0.28"/></svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const fd = new FormData();
  fd.set('publicacion', publicacion);
  fd.set('imagen', new Blob([png], { type: 'image/png' }), 'captura.png');
  const r = await nav.pedir('/api/capturas', { metodo: 'POST', cuerpo: fd });
  afirmar(salioBien(r), `${nav.nombre}: agrega una captura`);
}

function psql(sql) {
  return execFileSync('psql', ['-h', '127.0.0.1', '-p', '54322', '-U', 'postgres', '-Atc', sql], {
    env: { ...process.env, PGPASSWORD: 'postgres' },
  }).toString().trim();
}

// ---------------------------------------------------------------------------
const ana = new Navegante('Ana');
const beto = new Navegante('Beto');
const carla = new Navegante('Carla');
const anonimo = new Navegante('Sin sesión');

console.log('Cuentas');
await entrar(ana, `ana-${sufijo}@ejemplo.test`, `ana${sufijo}`);
await entrar(beto, `beto-${sufijo}@ejemplo.test`, `beto${sufijo}`);
await entrar(carla, `carla-${sufijo}@ejemplo.test`, `carla${sufijo}`);
psql(`update public.perfiles set rol = 'moderador' where usuario = 'carla${sufijo}'`);

console.log('Rutas protegidas');
afirmar((await anonimo.pedir('/publicar')).headers.get('location')?.startsWith('/entrar'), 'publicar pide sesión');
afirmar((await beto.pedir('/moderacion')).status === 404, 'moderación no existe para quien no modera');
afirmar((await anonimo.pedir('/entrar?volver=https%3A%2F%2Fmalo.test', {})).status === 200, 'volver a otro sitio no redirige');
const cruzado = await fetch(SITIO + '/publicar', { method: 'POST', headers: { origin: 'https://malo.test', 'content-type': 'application/x-www-form-urlencoded', cookie: [...ana.cookies].map(([k, v]) => `${k}=${v}`).join('; ') }, body: 'tipo=assets&titulo=Trampa' });
afirmar(cruzado.status === 403, 'un formulario desde otro sitio se rechaza');

console.log('Assets sin código: se publican al momento');
const texturas = await crearPublicacion(ana, { tipo: 'assets', titulo: `Texturas de bosque ${sufijo}`.trim(), resumen: 'Musgo, corteza y hojas secas en 2K, listas para PBR.', descripcion: 'Doce materiales de bosque templado.\n\nCada uno trae color, normal y rugosidad.', etiquetas: 'texturas, bosque, pbr' });
await captura(ana, texturas, ['#2f5d3a', '#9cc58a'], 'Texturas de bosque');
await captura(ana, texturas, ['#3d2f22', '#a88a5f'], 'Corteza');
const zipAssets = zipSync({ 'musgo/color.png': strToU8('png'), 'LEEME.txt': strToU8('Texturas') });
const vAssets = await subirVersion(ana, texturas, '1.0.0', zipAssets, 'texturas.zip', { rango_motor: '>=0.5.0' });
afirmar(vAssets.estado === 'aprobada', 'la versión de assets queda publicada');
afirmar(vAssets.sha256 === createHash('sha256').update(zipAssets).digest('hex'), 'la huella coincide con el archivo');
const slugTexturas = psql(`select slug from public.publicaciones where id = '${texturas}'`);
const ficha = await anonimo.pedir(`/p/${slugTexturas}`);
afirmar(ficha.status === 200, 'la ficha es pública');

console.log('Paquetes que no pasan la revisión');
const malo = await subirVersion(ana, texturas, '1.0.1', strToU8('no soy un zip'), 'falso.zip');
afirmar(malo.error?.includes('no es un archivo .zip'), 'un archivo que no es zip se rechaza y se borra');
const escape = await subirVersion(ana, texturas, '1.0.2', zipSync({ '../fuera.txt': strToU8('x') }), 'escape.zip');
afirmar(Boolean(escape.error), 'un zip con rutas que salen de la carpeta se rechaza');
afirmar(psql(`select count(*) from public.versiones where publicacion = '${texturas}' and estado <> 'subiendo'`) === '1', 'las versiones rechazadas no quedan');
const ajena = await subirVersion(beto, texturas, '9.0.0', zipAssets, 'x.zip');
afirmar(ajena.error === 'Esa publicación no es tuya.', 'nadie sube versiones a lo ajeno');
const declarada = await ana.pedir('/api/versiones', {
  metodo: 'POST',
  tipo: 'application/json',
  cuerpo: JSON.stringify({ publicacion: texturas, version: '1.0.3', licencia: 'MIT', archivo_nombre: 'chico.zip', tamano: 10 }),
});
const { url_subida: urlSubida } = await declarada.json();
const grande = await fetch(urlSubida, { method: 'PUT', body: new Uint8Array(5000) });
afirmar(grande.status === 403, 'no se puede subir un archivo más grande que el declarado');
const imagenFalsa = new FormData();
imagenFalsa.set('publicacion', texturas);
imagenFalsa.set('imagen', new Blob(['<svg xmlns="http://www.w3.org/2000/svg"/>'], { type: 'image/png' }), 'x.png');
afirmar(aviso(await ana.pedir('/api/capturas', { metodo: 'POST', cuerpo: imagenFalsa })).includes('PNG, JPG o WebP'), 'una captura que no es imagen se rechaza');

console.log('Mods: pasan por moderación');
const clima = await crearPublicacion(ana, { tipo: 'mod', titulo: `Clima dinámico ${sufijo}`.trim(), resumen: 'Lluvia, niebla y tormentas que cambian con la hora del día.', descripcion: 'Agrega un sistema de clima al mundo.', etiquetas: 'clima, ambiente' });
await captura(ana, clima, ['#1d3557', '#7fa7c9'], 'Clima dinámico');
const manifiesto = JSON.stringify({ esquemaVersion: 1, id: `Ana.Clima${sufijo}`, nombre: 'Clima dinámico', version: '1.0.0', tipo: 'nativo', puntoEntrada: 'clima.so', versionMotor: '>=0.5.0 <0.7.0' });
const elf = new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0]);
const pe = new Uint8Array([0x4d, 0x5a, 0x90, 0]);
const fmod = zipSync({ 'ManifiestoMod.json': strToU8(manifiesto), 'clima.so': elf, 'clima.dll': pe });
const versionMala = await subirVersion(ana, clima, '1.1.0', fmod, 'clima.fmod');
afirmar(versionMala.error?.includes('el manifiesto dice versión 1.0.0'), 'la versión declarada tiene que coincidir con el manifiesto');
const vMod = await subirVersion(ana, clima, '1.0.0', fmod, 'clima.fmod');
afirmar(vMod.estado === 'en_revision', 'el mod queda en revisión');
afirmar(psql(`select rango_motor || ' ' || array_to_string(plataformas, ',') from public.versiones where id = '${vMod.id}'`) === '>=0.5.0 <0.7.0 linux,windows', 'toma el motor y los sistemas del paquete');
afirmar((await anonimo.pedir(`/p/${psql(`select slug from public.publicaciones where id = '${clima}'`)}`)).status === 404, 'el mod sin aprobar no se ve');
await ana.pantalla(`/publicar/${clima}`, 'editar-mod.html');
await carla.pantalla('/moderacion', 'moderacion.html');
const autoaprobar = await ana.form('/api/moderacion', { accion: 'aprobar', id: vMod.id, nota: '' });
afirmar(autoaprobar.status === 404, 'quien publica no modera');
const sinNota = await carla.form('/api/moderacion', { accion: 'rechazar', id: vMod.id, nota: '' });
afirmar(aviso(sinNota).includes('Explicá el motivo'), 'rechazar pide un motivo');
const aprobar = await carla.form('/api/moderacion', { accion: 'aprobar', id: vMod.id, nota: 'Revisado el binario' });
afirmar(salioBien(aprobar), 'moderación aprueba el mod');
afirmar(psql(`select estado from public.publicaciones where id = '${clima}'`) === 'publicada', 'el mod queda publicado');

console.log('Descargas');
const sinSesion = await anonimo.form('/api/descargar', { version: vAssets.id });
afirmar(sinSesion.headers.get('location') === '/entrar', 'descargar pide sesión');
const desc = await beto.form('/api/descargar', { version: vAssets.id });
const firmada = desc.headers.get('location');
afirmar(firmada?.includes('X-Amz-Signature'), 'la descarga redirige a una URL firmada');
const bajado = new Uint8Array(await (await fetch(firmada)).arrayBuffer());
afirmar(createHash('sha256').update(bajado).digest('hex') === vAssets.sha256, 'el archivo bajado es el mismo que se subió');
await beto.form('/api/descargar', { version: vAssets.id });
afirmar(psql(`select descargas from public.publicaciones where id = '${texturas}'`) === '1', 'cuenta una descarga por cuenta');
const crudo = await fetch(`http://localhost:8333/workshop-archivos/${psql(`select archivo_ruta from public.versiones where id = '${vAssets.id}'`)}`);
afirmar(crudo.status === 403, 'los archivos no se pueden bajar sin firma');
await beto.form('/api/descargar', { version: vMod.id });
await beto.pantalla('/biblioteca', 'biblioteca.html');

console.log('Reportes y moderación');
const rep = await beto.form('/api/reportes', { publicacion: clima, motivo: 'malware', detalle: 'El antivirus marcó clima.dll', volver: '/p/x' });
afirmar(salioBien(rep), 'Beto reporta el mod');
const repetido = await beto.form('/api/reportes', { publicacion: clima, motivo: 'otro', volver: '/p/x' });
afirmar(aviso(repetido).includes('Ya reportaste'), 'no se puede reportar dos veces lo mismo');
await carla.pantalla('/moderacion?ver=reportes', 'moderacion-reportes.html');

console.log('Acciones que no se deshacen');
{
  const borrador = await crearPublicacion(beto, { tipo: 'plantilla', titulo: `Borrador para borrar ${Date.now().toString(36)}`, resumen: '', descripcion: '', etiquetas: '' });
  let r = await beto.form(`/publicar/${borrador}`, { accion: 'borrar' });
  afirmar(r.status === 200 && (await r.text()).includes('Marcá la casilla'), 'borrar un borrador pide confirmación');
  r = await beto.form(`/publicar/${borrador}`, { accion: 'borrar', confirmo: 'si' });
  afirmar(r.status === 303 && r.headers.get('location') === '/cuenta', 'con la casilla marcada, el borrador se borra');
  r = await beto.form('/api/moderacion', { accion: 'ocultar', id: texturas, nota: 'x' });
  afirmar(r.status === 404, 'quien no modera no puede ocultar');
  const falso = await ana.pedir(`/publicar/${texturas}?error=${encodeURIComponent('Escribinos a otro correo')}`);
  afirmar(!(await falso.text()).includes('Escribinos a otro correo'), 'un enlace no puede meter un mensaje propio en la página');
  r = await carla.form('/api/moderacion', { accion: 'ocultar', id: texturas, nota: 'x' });
  afirmar(aviso(r).includes('Marcá la casilla'), 'moderación tiene que confirmar antes de ocultar');
}

console.log('Pantallas');
await anonimo.pantalla('/', 'inicio.html');
await anonimo.pantalla(`/p/${slugTexturas}`, 'ficha.html');
await anonimo.pantalla('/entrar', 'entrar.html');
await ana.pantalla('/publicar', 'publicar.html');
await ana.pantalla(`/publicar/${texturas}`, 'editar.html');
await ana.pantalla('/cuenta', 'cuenta.html');
await anonimo.pantalla(`/u/ana${sufijo}`, 'perfil.html');
const cabeceras = (await anonimo.pedir('/')).headers;
afirmar(cabeceras.get('content-security-policy')?.includes("frame-ancestors 'none'"), 'manda la política de seguridad de contenido');

console.log('\nRecorrido completo sin fallas.');
