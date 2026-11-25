// Último modo elegido en la bienvenida. Es una preferencia de vista para recordar el punto de entrada,
// NO una autorización: los permisos siempre se verifican en el backend (RLS y funciones).
import { Platform } from 'react-native';

export type ModoTuki = 'cliente' | 'repartidor' | 'comercio' | 'admin';

const CLAVE = 'tuki.modo';
const MODOS: readonly ModoTuki[] = ['cliente', 'repartidor', 'comercio', 'admin'];

/** Pantalla de entrada para cada modo. La autorización la verifica cada pantalla contra el servidor. */
export const ENTRADA_MODO: Record<ModoTuki, string> = { cliente: '/', repartidor: '/repartidor', comercio: '/comercio', admin: '/admin' };

function almacen(): Storage | null {
  if (Platform.OS !== 'web') return null; // en nativo no hay persistencia todavía (ver FEATURE_MATRIX)
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

export function leerModoGuardado(): ModoTuki | null {
  try {
    const v = almacen()?.getItem(CLAVE);
    return v && (MODOS as readonly string[]).includes(v) ? (v as ModoTuki) : null;
  } catch {
    return null;
  }
}

export function guardarModo(modo: ModoTuki): void {
  try {
    almacen()?.setItem(CLAVE, modo);
  } catch {
    // almacenamiento bloqueado (modo privado o datos del sitio deshabilitados): la app sigue funcionando
  }
}
