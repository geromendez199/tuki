// Validación del formulario de cuenta (antes de ir al servidor, que vuelve a validar todo).
import { emailValido } from './alta';

export interface DatosCuenta {
  nombre: string;
  apellido: string;
  telefono: string;
  email: string;
  clave: string;
  acepta: boolean;
}

/** Celular argentino: 10 dígitos (característica + número), con o sin 0, 15, +54 o 9. */
export function celularValido(t: string): boolean {
  let d = t.replace(/\D/g, '');
  if (d.startsWith('549') && d.length === 13) d = d.slice(3);
  else if (d.startsWith('54') && d.length === 12) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  if (d.length === 12) {
    for (const i of [4, 3, 2]) {
      if (d.slice(i, i + 2) === '15') {
        d = d.slice(0, i) + d.slice(i + 2);
        break;
      }
    }
  }
  return d.length === 10;
}

export type ErroresCuenta = Partial<Record<keyof DatosCuenta, string>>;

export function formularioCuenta(d: DatosCuenta, modo: 'crear' | 'entrar' | 'enlace'): ErroresCuenta {
  const e: ErroresCuenta = {};
  if (!emailValido(d.email.trim())) e.email = 'Revisá el email.';
  if (modo === 'enlace') return e;
  if (modo === 'entrar') {
    if (!d.clave) e.clave = 'Escribí tu contraseña.';
    return e;
  }
  if (d.nombre.trim().length < 2) e.nombre = 'Escribí tu nombre.';
  if (d.apellido.trim().length < 2) e.apellido = 'Escribí tu apellido.';
  if (!celularValido(d.telefono)) e.telefono = 'Característica y número, por ej. 3492 123456.';
  if (d.clave.length < 8) e.clave = 'Elegí una contraseña de 8 caracteres o más.';
  if (!d.acepta) e.acepta = 'Para crear la cuenta tenés que aceptar los términos y la privacidad.';
  return e;
}
