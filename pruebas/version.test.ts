import { describe, expect, it } from 'vitest';
import { compararVersiones, leerRangoMotor, leerVersion, rangoLegible, textoVersion } from '../src/lib/version';

describe('versiones', () => {
  it('lee y ordena versiones de tres números', () => {
    expect(leerVersion('1.2.3')).toEqual({ mayor: 1, menor: 2, parche: 3 });
    expect(leerVersion('1.2')).toBeNull();
    expect(leerVersion('1.2.x')).toBeNull();
    const orden = ['0.9.0', '1.10.0', '1.2.0'].map((v) => leerVersion(v)!).sort(compararVersiones).map(textoVersion);
    expect(orden).toEqual(['0.9.0', '1.2.0', '1.10.0']);
  });

  it('muestra el rango del motor como el Hub', () => {
    expect(rangoLegible(leerRangoMotor('>=0.5.0')!)).toBe('desde 0.5.0');
    expect(rangoLegible(leerRangoMotor('>=0.5.0 <0.6.0')!)).toBe('desde 0.5.0 hasta antes de 0.6.0');
    expect(leerRangoMotor('0.5.0')).toBeNull();
  });
});
