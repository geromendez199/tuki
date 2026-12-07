// Documentos de identidad. Sin dependencias de servidor.
// Hoy la cuenta se abre con DNI argentino (7 u 8 dígitos). El DNI español (8 dígitos + letra) y el NIE (X/Y/Z + 7 dígitos + letra)
// se reconocen y validan acá, pero la base todavía guarda sólo DNI argentino: ver la migración propuesta en docs/ESTADO.md.

export type TipoDocumento = 'dni_ar' | 'dni_es' | 'nie';
export type DocumentoClasificado = { tipo: TipoDocumento; valor: string };

const LETRAS = 'TRWAGMYFPDXBNJZSQVHLCKE';

/** Mayúsculas, sin espacios, puntos, guiones ni barras. */
export function normalizarDocumento(texto: string): string {
  return texto.toUpperCase().replace(/[\s.\-/]/g, '');
}

/** Letra de control del DNI español y del NIE. El NIE reemplaza X, Y, Z por 0, 1, 2. */
export function letraControl(numero: string): string {
  return LETRAS[Number(numero) % 23];
}

/** Clasifica un documento ya normalizado. Devuelve null si el formato o la letra de control no coinciden. */
export function clasificarDocumento(normalizado: string): DocumentoClasificado | null {
  if (/^[0-9]{7,8}$/.test(normalizado)) return { tipo: 'dni_ar', valor: normalizado };
  const dniEs = /^([0-9]{8})([A-Z])$/.exec(normalizado);
  if (dniEs && letraControl(dniEs[1]) === dniEs[2]) return { tipo: 'dni_es', valor: normalizado };
  const nie = /^([XYZ])([0-9]{7})([A-Z])$/.exec(normalizado);
  if (nie) {
    const base = { X: '0', Y: '1', Z: '2' }[nie[1] as 'X' | 'Y' | 'Z'] + nie[2];
    if (letraControl(base) === nie[3]) return { tipo: 'nie', valor: normalizado };
  }
  return null;
}

/** Sólo el DNI argentino se acepta en la cuenta hoy. Devuelve los dígitos o null. */
export function dniArgentinoValido(texto: unknown): string | null {
  if (typeof texto !== 'string') return null;
  const n = normalizarDocumento(texto);
  const c = clasificarDocumento(n);
  return c?.tipo === 'dni_ar' ? c.valor : null;
}
