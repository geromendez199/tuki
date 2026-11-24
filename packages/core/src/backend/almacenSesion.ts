// Sesión en web: localStorage del navegador (el mismo mecanismo que usa supabase-js por defecto),
// envuelto para no romper en navegación privada o con datos bloqueados.
// En Android e iOS se usa almacenSesion.native.ts (cifrado con SecureStore).
type Almacen = {
  getItem: (k: string) => Promise<string | null>;
  setItem: (k: string, v: string) => Promise<void>;
  removeItem: (k: string) => Promise<void>;
};

const memoria = new Map<string, string>();

function local(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export const almacenSesion: Almacen = {
  async getItem(k) {
    try {
      return local()?.getItem(k) ?? memoria.get(k) ?? null;
    } catch {
      return memoria.get(k) ?? null;
    }
  },
  async setItem(k, v) {
    memoria.set(k, v);
    try {
      local()?.setItem(k, v);
    } catch {
      // Sin almacenamiento persistente: la sesión dura mientras la pestaña esté abierta.
    }
  },
  async removeItem(k) {
    memoria.delete(k);
    try {
      local()?.removeItem(k);
    } catch {
      // nada que limpiar
    }
  },
};
