import { describe, expect, it } from 'vitest';
import { rutaInterna, tamano } from '../src/lib/formato';

describe('rutaInterna', () => {
  it('deja pasar rutas del sitio', () => {
    expect(rutaInterna('/publicar?x=1')).toBe('/publicar?x=1');
  });
  it('bloquea redirecciones a otros sitios', () => {
    for (const v of ['https://malo.test', '//malo.test', '/\\malo.test', 'javascript:alert(1)', '', null]) {
      expect(rutaInterna(v), String(v)).toBe('/');
    }
  });
});

describe('tamano', () => {
  it('muestra KB y MB', () => {
    expect(tamano(2048)).toBe('2 KB');
    expect(tamano(5 * 1024 * 1024)).toBe('5 MB');
    expect(tamano(null)).toBe('');
  });
});
