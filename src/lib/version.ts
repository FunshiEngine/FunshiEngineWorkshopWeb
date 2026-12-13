/**
 * Versiones y rangos del motor, para mostrarlos. La API valida los paquetes
 * con las mismas reglas que el Funshi Hub; acá solo se leen y se ordenan.
 */

export interface VersionMod {
  mayor: number;
  menor: number;
  parche: number;
}

export interface RangoMotor {
  minimo: VersionMod;
  maximo: VersionMod | null;
}

export function leerVersion(texto: string): VersionMod | null {
  const partes = texto.split('.');
  if (partes.length !== 3) return null;
  const n: number[] = [];
  for (const p of partes) {
    if (!/^[0-9]+$/.test(p)) return null;
    const v = Number(p);
    // Kotlin usa Int: más de 2^31 - 1 no entra.
    if (!Number.isSafeInteger(v) || v > 2147483647) return null;
    n.push(v);
  }
  return { mayor: n[0]!, menor: n[1]!, parche: n[2]! };
}

export function compararVersiones(a: VersionMod, b: VersionMod): number {
  return a.mayor - b.mayor || a.menor - b.menor || a.parche - b.parche;
}

export function textoVersion(v: VersionMod): string {
  return `${v.mayor}.${v.menor}.${v.parche}`;
}

export function leerRangoMotor(texto: string): RangoMotor | null {
  const tokens = texto.split(/\s+/).filter((t) => t.length > 0);
  if (tokens.length === 0 || tokens.length > 2) return null;
  const t0 = tokens[0]!;
  const minimo = t0.startsWith('>=') && t0.length > 2 ? leerVersion(t0.slice(2)) : null;
  if (!minimo) return null;
  let maximo: VersionMod | null = null;
  if (tokens.length === 2) {
    const t1 = tokens[1]!;
    maximo = t1.startsWith('<') && t1.length > 1 ? leerVersion(t1.slice(1)) : null;
    if (!maximo) return null;
  }
  return { minimo, maximo };
}

export function rangoLegible(r: RangoMotor): string {
  return `desde ${textoVersion(r.minimo)}` + (r.maximo ? ` hasta antes de ${textoVersion(r.maximo)}` : '');
}
