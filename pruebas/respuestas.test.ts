import { describe, expect, it } from 'vitest';
import { tomarAviso, volverCon } from '../src/lib/respuestas';

function frasco(valor?: string) {
  let guardado = valor;
  return {
    get: (n: string) => (n === 'workshop-aviso' && guardado !== undefined ? { value: guardado } : undefined),
    delete: () => {
      guardado = undefined;
    },
    get vacio() {
      return guardado === undefined;
    },
  };
}

function cookieDe(r: Response): string {
  const linea = r.headers.get('set-cookie') ?? '';
  return linea.split(';')[0].split('=').slice(1).join('=');
}

describe('volverCon', () => {
  it('vuelve al mismo sitio con el mensaje en una cookie y no en la dirección', () => {
    const r = volverCon('/publicar/abc?pestana=versiones', 'error', 'Falta el archivo.');
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/publicar/abc?pestana=versiones');
    expect(r.headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Lax/);
    expect(r.headers.get('location')).not.toContain('Falta');
  });

  it('no deja salir hacia otro sitio', () => {
    for (const destino of ['//otro.com/x', '///otro.com', '/\\otro.com', 'https://otro.com/x']) {
      const lugar = volverCon(destino, 'ok', 'Listo.').headers.get('location') ?? '';
      expect(lugar.startsWith('/')).toBe(true);
      expect(lugar.startsWith('//')).toBe(false);
    }
  });
});

describe('tomarAviso', () => {
  it('lee el mensaje una sola vez', () => {
    const f = frasco(cookieDe(volverCon('/cuenta', 'ok', 'Captura agregada.')));
    expect(tomarAviso(f)).toEqual({ clave: 'ok', mensaje: 'Captura agregada.' });
    expect(f.vacio).toBe(true);
    expect(tomarAviso(f)).toBeNull();
  });

  it('ignora una cookie rota o con otra forma', () => {
    expect(tomarAviso(frasco('%%%'))).toBeNull();
    expect(tomarAviso(frasco(encodeURIComponent('{"clave":"aviso","mensaje":"x"}')))).toBeNull();
    expect(tomarAviso(frasco(encodeURIComponent('{"clave":"ok","mensaje":5}')))).toBeNull();
  });
});
