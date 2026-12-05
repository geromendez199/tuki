// Validación del formulario de cuenta (antes de ir al servidor, que vuelve a validar todo).
export function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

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

// ---------------------------------------------------------------- perfil
/** "DD/MM/AAAA" → "AAAA-MM-DD". Vacío → null. Fecha inexistente o fuera de rango (13 a 120 años) → 'invalida'. */
export function fechaNacimiento(texto: string, hoy = new Date()): string | null | 'invalida' {
  const t = texto.trim();
  if (!t) return null;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (!m) return 'invalida';
  const [d, mes, a] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(Date.UTC(a, mes - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== mes - 1 || f.getUTCDate() !== d) return 'invalida';
  const edad = hoy.getUTCFullYear() - a - (hoy.getUTCMonth() < mes - 1 || (hoy.getUTCMonth() === mes - 1 && hoy.getUTCDate() < d) ? 1 : 0);
  if (edad < 13 || edad > 120) return 'invalida';
  return `${a}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** "AAAA-MM-DD" → "DD/MM/AAAA". */
export function textoFecha(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** Mientras se escribe: solo dígitos y barras en su lugar (DD/MM/AAAA). */
export function mascaraFecha(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
}

/** Iniciales para el avatar sin foto: "Gero Méndez" → "GM". */
export function iniciales(nombre?: string | null, apellido?: string | null): string {
  return `${(nombre ?? '').trim().charAt(0)}${(apellido ?? '').trim().charAt(0)}`.toUpperCase();
}
