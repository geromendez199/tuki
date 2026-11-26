// Direcciones guardadas: validación y emparejamiento. Pura. El servidor valida de nuevo y limita a 10 por persona.
export interface DireccionGuardada {
  id: string;
  etiqueta: string;
  barrio: string;
  direccion: string;
  referencia: string | null;
  predeterminada: boolean;
}
export interface BorradorDireccion { etiqueta: string; barrio: string; direccion: string; referencia: string }

export const MAX_DIRECCIONES = 10;
export const ETIQUETAS_SUGERIDAS = ['Casa', 'Trabajo'];

export type ErroresDireccion = Partial<Record<keyof BorradorDireccion, string>>;
export function validarDireccion(b: BorradorDireccion): ErroresDireccion {
  const e: ErroresDireccion = {};
  const et = b.etiqueta.trim();
  if (et.length < 1 || et.length > 30) e.etiqueta = 'Ponele un nombre corto, hasta 30 letras.';
  if (!b.barrio.trim()) e.barrio = 'Elegí el barrio.';
  if (b.direccion.trim().length < 5) e.direccion = 'Escribí la calle y la altura.';
  if (b.direccion.trim().length > 120) e.direccion = 'Máximo 120 caracteres.';
  if (b.referencia.trim().length > 120) e.referencia = 'Máximo 120 caracteres.';
  return e;
}

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** Misma calle y barrio, sin importar mayúsculas, tildes ni espacios. */
export function mismaDireccion(a: { direccion: string; barrio: string }, b: { direccion: string; barrio: string }): boolean {
  return normalizar(a.direccion) === normalizar(b.direccion) && normalizar(a.barrio) === normalizar(b.barrio);
}
export function guardadaIgual(guardadas: DireccionGuardada[], direccion: string, barrio: string): DireccionGuardada | null {
  return guardadas.find((g) => mismaDireccion(g, { direccion, barrio })) ?? null;
}
export const predeterminada = (guardadas: DireccionGuardada[]) => guardadas.find((g) => g.predeterminada) ?? null;
/** Lo que se vuelca al carrito al elegir una guardada. */
export function paraCarrito(d: DireccionGuardada) {
  return { barrio: d.barrio, direccion: d.direccion, referencia: d.referencia ?? '' };
}
export const cubreBarrio = (barriosEnvio: readonly string[], barrio: string) => barriosEnvio.includes(barrio);
export const textoDireccion = (d: Pick<DireccionGuardada, 'direccion' | 'barrio'>) => `${d.direccion}, ${d.barrio}`;

/** El local debe estar habilitado y tener cobertura configurada. */
export const tieneEnvioPropio = (local: { envioPropio?: boolean; barriosEnvio: readonly string[] }) =>
  local.envioPropio === true && local.barriosEnvio.length > 0;
