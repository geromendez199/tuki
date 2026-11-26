// Arma la vista de un local con solo los productos que hacen falta (carrito, plato, pedido para repetir).
// El catálogo llega sin cartas; estos productos se piden por id y se acoplan al local que corresponde.
import type { Local, MenuItem } from './types';

/** Precio de una línea: el del talle elegido, o el general del producto. */
export function precioDeLinea(item: Pick<MenuItem, 'precio' | 'preciosTalle'>, talle?: string | null): number {
  if (talle && item.preciosTalle && talle in item.preciosTalle) return item.preciosTalle[talle];
  return item.precio;
}

export function conMenu(local: Local, productos: MenuItem[]): Local {
  return { ...local, menu: productos.filter((p) => p.localId === local.id) };
}

/** Locales con la carta parcial que indique cada producto (para búsquedas y pedidos anteriores). */
export function localesConProductos(locales: Local[], productos: MenuItem[]): Local[] {
  const porLocal = new Map<string, MenuItem[]>();
  for (const p of productos) {
    if (!p.localId) continue;
    porLocal.set(p.localId, [...(porLocal.get(p.localId) ?? []), p]);
  }
  return locales.map((l) => ({ ...l, menu: porLocal.get(l.id) ?? [] }));
}
